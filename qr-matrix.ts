/**
 * Pure zero-dependency ISO/IEC 18004 QR Code matrix encoder (Byte mode, Error Correction Level M, Versions 1..10).
 * Produces an exact N x N boolean grid (true = dark module) suitable for watertight 3D STL extrusion.
 */

// Version 1..10 capacities for EC Level M: [totalCodewords, ecCodewordsPerBlock, numBlocksGroup1, dataCodewordsGroup1, numBlocksGroup2, dataCodewordsGroup2]
const VERSION_M_SPECS: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [0, 0, 0, 0, 0, 0], // placeholder index 0
  [26, 10, 1, 16, 0, 0], // V1 (21x21): 16 data bytes -> up to 14 UTF-8 bytes
  [44, 16, 1, 28, 0, 0], // V2 (25x25): 28 data bytes -> up to 26 UTF-8 bytes
  [70, 26, 1, 44, 0, 0], // V3 (29x29): 44 data bytes -> up to 42 UTF-8 bytes
  [100, 18, 2, 32, 0, 0], // V4 (33x33): 64 data bytes -> up to 62 UTF-8 bytes
  [134, 24, 2, 43, 0, 0], // V5 (37x37): 86 data bytes -> up to 84 UTF-8 bytes
  [172, 16, 4, 27, 0, 0], // V6 (41x41): 108 data bytes -> up to 106 UTF-8 bytes
  [196, 18, 4, 31, 0, 0], // V7 (45x45): 124 data bytes -> up to 122 UTF-8 bytes
  [242, 22, 2, 38, 2, 39], // V8 (49x49): 154 data bytes -> up to 152 UTF-8 bytes
  [292, 22, 3, 36, 2, 37], // V9 (53x53): 182 data bytes -> up to 180 UTF-8 bytes
  [346, 26, 4, 43, 1, 44], // V10 (57x57): 216 data bytes -> up to 213 UTF-8 bytes
];

const ALIGNMENT_CENTERS: ReadonlyArray<readonly number[]> = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
];

// GF(256) exp/log tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecLen: number): Uint8Array {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i += 1) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j += 1) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

export interface QrMatrixResult {
  version: number;
  size: number;
  modules: boolean[][]; // [row][col], true = dark raised/printed module
}

export function encodeQrMatrix(text: string): QrMatrixResult {
  const bytes = new TextEncoder().encode(text || "https://almighty.you");
  let version = 0;
  for (let v = 1; v <= 10; v += 1) {
    const [, , b1, d1, b2, d2] = VERSION_M_SPECS[v];
    const totalDataCodewords = b1 * d1 + b2 * d2;
    const headerBits = 4 + (v <= 9 ? 8 : 16);
    const maxBytes = Math.floor((totalDataCodewords * 8 - headerBits) / 8);
    if (bytes.length <= maxBytes) {
      version = v;
      break;
    }
  }
  if (version === 0) {
    throw new Error("Text is too long for a 3D-printable QR code (keep under 210 characters so modules stay wide enough for a 0.4 mm nozzle).");
  }

  const [, ecPerBlock, b1, d1, b2, d2] = VERSION_M_SPECS[version];
  const totalDataCodewords = b1 * d1 + b2 * d2;

  // Build bit stream: Byte mode (0100), count (8 or 16 bits), payload, terminator, pad bytes 0xEC / 0x11
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >>> i) & 1);
    }
  };

  pushBits(0b0100, 4);
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i += 1) pushBits(bytes[i], 8);

  const capacityBits = totalDataCodewords * 8;
  const term = Math.min(4, capacityBits - bits.length);
  pushBits(0, term);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataWords = new Uint8Array(totalDataCodewords);
  for (let i = 0; i < bits.length / 8; i += 1) {
    let b = 0;
    for (let j = 0; j < 8; j += 1) b = (b << 1) | bits[i * 8 + j];
    dataWords[i] = b;
  }
  const pads = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < totalDataCodewords; i += 1, p += 1) {
    dataWords[i] = pads[p & 1];
  }

  // Split into blocks & compute Reed-Solomon EC blocks
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (let i = 0; i < b1; i += 1) {
    const blk = dataWords.slice(offset, offset + d1);
    offset += d1;
    dataBlocks.push(blk);
    ecBlocks.push(rsRemainder(blk, ecPerBlock));
  }
  for (let i = 0; i < b2; i += 1) {
    const blk = dataWords.slice(offset, offset + d2);
    offset += d2;
    dataBlocks.push(blk);
    ecBlocks.push(rsRemainder(blk, ecPerBlock));
  }

  // Interleave data codewords + EC codewords
  const finalBytes: number[] = [];
  const maxDataLen = Math.max(d1, d2);
  for (let col = 0; col < maxDataLen; col += 1) {
    for (const blk of dataBlocks) {
      if (col < blk.length) finalBytes.push(blk[col]);
    }
  }
  for (let col = 0; col < ecPerBlock; col += 1) {
    for (const blk of ecBlocks) {
      finalBytes.push(blk[col]);
    }
  }

  // Build matrix
  const size = version * 4 + 17;
  const grid: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const isFunc: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    grid[r][c] = dark;
    isFunc[r][c] = true;
  };

  // Finder patterns + white separators
  const placeFinder = (topR: number, leftC: number) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = topR + dr;
        const c = leftC + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onRing = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (onRing || inCore));
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const centers = ALIGNMENT_CENTERS[version];
  for (const cr of centers) {
    for (const cc of centers) {
      const overlapsFinder =
        (cr <= 8 && cc <= 8) ||
        (cr <= 8 && cc >= size - 9) ||
        (cr >= size - 9 && cc <= 8);
      if (overlapsFinder) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(cr + dr, cc + dc, dist !== 1);
        }
      }
    }
  }

  // Dark module & reserve format info areas
  setFunc(size - 8, 8, true);
  for (let i = 0; i < 9; i += 1) {
    if (!isFunc[8][i]) setFunc(8, i, false);
    if (!isFunc[i][8]) setFunc(i, 8, false);
  }
  for (let i = 0; i < 8; i += 1) {
    if (!isFunc[8][size - 1 - i]) setFunc(8, size - 1 - i, false);
    if (!isFunc[size - 1 - i][8]) setFunc(size - 1 - i, 8, false);
  }

  // Version info (V >= 7)
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const vBits = (version << 12) | rem;
    for (let i = 0; i < 18; i += 1) {
      const dark = ((vBits >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunc(b, a, dark);
      setFunc(a, b, dark);
    }
  }

  // Place data bits upward/downward zig-zag
  let bitIdx = 0;
  const totalBits = finalBytes.length * 8;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step += 1) {
      const r = upward ? size - 1 - step : step;
      for (let j = 0; j < 2; j += 1) {
        const c = right - j;
        if (!isFunc[r][c]) {
          let dark = false;
          if (bitIdx < totalBits) {
            dark = ((finalBytes[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) !== 0;
            bitIdx += 1;
          }
          grid[r][c] = dark;
        }
      }
    }
    upward = !upward;
  }

  // Draw format bits for EC Level M (format indicator 00) + mask (0..7)
  const writeFormatBits = (target: boolean[][], mask: number) => {
    const data = (0b00 << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits15 = ((data << 10) | rem) ^ 0x5412;
    const getBit = (i: number) => ((bits15 >>> i) & 1) !== 0;

    for (let i = 0; i <= 5; i += 1) target[8][i] = getBit(i);
    target[8][7] = getBit(6);
    target[8][8] = getBit(7);
    target[7][8] = getBit(8);
    for (let i = 9; i < 15; i += 1) target[14 - i][8] = getBit(i);

    for (let i = 0; i < 8; i += 1) target[8][size - 1 - i] = getBit(i);
    for (let i = 8; i < 15; i += 1) target[size - 15 + i][8] = getBit(i);
    target[size - 8][8] = true;
  };

  const maskFn = (mask: number, r: number, c: number): boolean => {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  const scorePenalty = (m: boolean[][]): number => {
    let penalty = 0;
    for (let r = 0; r < size; r += 1) {
      let runLen = 1;
      for (let c = 1; c < size; c += 1) {
        if (m[r][c] === m[r][c - 1]) {
          runLen += 1;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runLen = 1;
        }
      }
    }
    for (let c = 0; c < size; c += 1) {
      let runLen = 1;
      for (let r = 1; r < size; r += 1) {
        if (m[r][c] === m[r - 1][c]) {
          runLen += 1;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runLen = 1;
        }
      }
    }
    for (let r = 0; r < size - 1; r += 1) {
      for (let c = 0; c < size - 1; c += 1) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) penalty += 3;
      }
    }
    return penalty;
  };

  let bestGrid = grid;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = grid.map((row, r) =>
      row.map((val, c) => (isFunc[r][c] ? val : maskFn(mask, r, c) ? !val : val)),
    );
    writeFormatBits(candidate, mask);
    const sc = scorePenalty(candidate);
    if (sc < bestScore) {
      bestScore = sc;
      bestGrid = candidate;
    }
  }

  return { version, size, modules: bestGrid };
}
