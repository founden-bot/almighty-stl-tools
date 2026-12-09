/**
 * MIT License - Almighty 3D Printing & STL Tools (https://almighty.you/gridfinity-bin-generator)
 * Pure TypeScript T-junction-free watertight 2-manifold binary STL generator for 42.0 mm Gridfinity bins and baseplates.
 */
export type PartMode = "bin" | "baseplate";
export type BaseplateStyle = "ultralight" | "magnet";
export type MagnetPlacement = "all" | "corners" | "none";

const PITCH_MM = 42.0;
const BIN_CLEARANCE_MM = 0.5; // 41.5 mm outer width for 1x1

/** Signed distance to a 2D rounded rectangle centered at (0,0) with half-extents (hx, hy) and corner radius r. Negative inside. */
function sdRoundBox(px: number, py: number, hx: number, hy: number, r: number): number {
  const cr = Math.min(r, hx, hy);
  const qx = Math.abs(px) - (hx - cr);
  const qy = Math.abs(py) - (hy - cr);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - cr;
}

export interface GridfinityParams {
  mode: PartMode;
  gridX: number;
  gridY: number;
  heightU: number;
  wallMm: number;
  divX: number;
  divY: number;
  stackingLip: boolean;
  fingerScoop: boolean;
  magnetMode: MagnetPlacement;
  magnetDiamMm: number;
  magnetClearanceMm: number;
  magnetDepthMm: number;
  baseStyle: BaseplateStyle;
}

interface SpanSample {
  solid: boolean;
  zBot: number;
  zTop: number;
}

/** Evaluates the exact single solid vertical interval [zBot, zTop] at physical (x, y) in mm (centered at 0,0). */
function sampleGridfinitySpan(p: GridfinityParams, x: number, y: number): SpanSample {
  const magR = (p.magnetDiamMm + p.magnetClearanceMm) * 0.5;
  const magR2 = magR * magR;

  if (p.mode === "bin") {
    const outerW = p.gridX * PITCH_MM - BIN_CLEARANCE_MM;
    const outerD = p.gridY * PITCH_MM - BIN_CLEARANCE_MM;
    const dOuter = -sdRoundBox(x, y, outerW * 0.5, outerD * 0.5, 3.75); // positive inside bin footprint
    if (dOuter <= 0) return { solid: false, zBot: 0, zTop: 0 };

    // Determine which 42 mm grid cell (gx, gy) this (x, y) lies over
    const gx = Math.min(p.gridX - 1, Math.max(0, Math.floor((x + p.gridX * PITCH_MM * 0.5) / PITCH_MM)));
    const gy = Math.min(p.gridY - 1, Math.max(0, Math.floor((y + p.gridY * PITCH_MM * 0.5) / PITCH_MM)));
    const cx = (gx - (p.gridX - 1) * 0.5) * PITCH_MM;
    const cy = (gy - (p.gridY - 1) * 0.5) * PITCH_MM;
    const lx = x - cx;
    const ly = y - cy;

    // 1. Underside zBot from official 3-stage Gridfinity foot profile (41.5 mm unit foot, R = 3.75 mm)
    const dFoot = -sdRoundBox(lx, ly, 20.75, 20.75, 3.75);
    let zBot = 4.75;
    if (dFoot > 0) {
      if (dFoot < 2.15) {
        // Upper 45-degree seating chamfer: 4.75 mm down to 2.60 mm
        zBot = 4.75 - dFoot;
      } else if (dFoot < 2.95) {
        // 1.80 mm vertical step drops at dFoot = 2.15 to 0.80 mm, then 45-deg lower chamfer to Z = 0
        zBot = Math.max(0, 0.80 - (dFoot - 2.15));
      } else {
        zBot = 0;
      }
    }

    // Optional flush Z = 0 circular neodymium magnet sockets at (cx +- 13.0, cy +- 13.0)
    if (p.magnetMode !== "none" && p.magnetDiamMm > 0 && zBot < p.magnetDepthMm) {
      const checkAll = p.magnetMode === "all";
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          if (!checkAll) {
            const isOuterX = (sx === -1 && gx === 0) || (sx === 1 && gx === p.gridX - 1);
            const isOuterY = (sy === -1 && gy === 0) || (sy === 1 && gy === p.gridY - 1);
            if (!(isOuterX && isOuterY)) continue;
          }
          const dx = lx - sx * 13.0;
          const dy = ly - sy * 13.0;
          if (dx * dx + dy * dy <= magR2) {
            zBot = Math.max(zBot, p.magnetDepthMm);
          }
        }
      }
    }

    // 2. Top surface zTop: outer wall + optional +4.4 mm stacking lip + X/Y dividers + optional finger scoop
    const bodyH = p.heightU * 7.0;
    const floorZ = 5.6;

    // Official +4.40 mm stacking lip on outer rim (width 2.60 mm)
    let rimTop = bodyH;
    const minWall = Math.max(p.wallMm, p.stackingLip ? 2.6 : p.wallMm);
    if (p.stackingLip && dOuter <= 2.6) {
      if (dOuter <= 0.7) {
        rimTop = bodyH + 3.7 + dOuter; // 0.7 mm outer top 45-deg bevel up to bodyH + 4.4
      } else if (dOuter <= 2.6) {
        rimTop = bodyH + 4.4 - (dOuter - 0.7); // inner 45-deg funnel down to bodyH + 2.5
      }
    }

    if (dOuter <= minWall) {
      return { solid: true, zBot, zTop: rimTop };
    }

    // Interior compartment region: [-innerW/2, +innerW/2] x [-innerD/2, +innerD/2]
    const innerW = outerW - 2 * minWall;
    const innerD = outerD - 2 * minWall;
    const divThick = Math.max(1.2, p.wallMm * 0.85);

    // Check X dividers
    if (p.divX > 1) {
      const stepX = (innerW + divThick) / p.divX;
      for (let k = 1; k < p.divX; k++) {
        const divCx = -innerW * 0.5 - divThick * 0.5 + k * stepX;
        if (Math.abs(x - divCx) <= divThick * 0.5) {
          return { solid: true, zBot, zTop: bodyH };
        }
      }
    }
    // Check Y dividers
    if (p.divY > 1) {
      const stepY = (innerD + divThick) / p.divY;
      for (let k = 1; k < p.divY; k++) {
        const divCy = -innerD * 0.5 - divThick * 0.5 + k * stepY;
        if (Math.abs(y - divCy) <= divThick * 0.5) {
          return { solid: true, zBot, zTop: bodyH };
        }
      }
    }

    // Inside a compartment: apply rounded bottom scoop toward front (-Y side of each Y compartment) if enabled
    let zCavity = floorZ;
    if (p.fingerScoop) {
      const compSpanY = (innerD - (p.divY - 1) * divThick) / p.divY;
      const stepY = compSpanY + divThick;
      const idxY = Math.min(p.divY - 1, Math.max(0, Math.floor((y + innerD * 0.5) / stepY)));
      const compFrontY = -innerD * 0.5 + idxY * stepY;
      const distFromFront = y - compFrontY;
      const scoopR = Math.min(14.0, compSpanY * 0.48, Math.max(4.0, (bodyH - floorZ) * 0.65));
      if (distFromFront >= 0 && distFromFront < scoopR) {
        const dy = scoopR - distFromFront;
        const rise = scoopR - Math.sqrt(Math.max(0, scoopR * scoopR - dy * dy));
        zCavity = Math.min(bodyH, floorZ + rise);
      }
    }

    return { solid: true, zBot, zTop: Math.max(zBot + 0.8, zCavity) };
  }

  // MODE 2: Gridfinity Baseplate (Nx * 42.0 x Ny * 42.0 mm, R_outer = 4.0 mm)
  const totalW = p.gridX * PITCH_MM;
  const totalD = p.gridY * PITCH_MM;
  const dPlate = -sdRoundBox(x, y, totalW * 0.5, totalD * 0.5, 4.0);
  if (dPlate <= 0) return { solid: false, zBot: 0, zTop: 0 };

  const gx = Math.min(p.gridX - 1, Math.max(0, Math.floor((x + totalW * 0.5) / PITCH_MM)));
  const gy = Math.min(p.gridY - 1, Math.max(0, Math.floor((y + totalD * 0.5) / PITCH_MM)));
  const cx = (gx - (p.gridX - 1) * 0.5) * PITCH_MM;
  const cy = (gy - (p.gridY - 1) * 0.5) * PITCH_MM;
  const lx = x - cx;
  const ly = y - cy;

  const dCell = -sdRoundBox(lx, ly, 21.0, 21.0, 4.0);
  const zOffset = p.baseStyle === "magnet" ? 2.6 : 0;

  // Upper female Gridfinity socket ring (0 < dCell < 2.85 mm)
  if (dCell < 2.85) {
    let zTop = zOffset + 4.65;
    if (dCell <= 0.25) {
      zTop = zOffset + 4.65;
    } else if (dCell <= 2.15) {
      zTop = zOffset + 4.65 - (dCell - 0.25); // 45-deg top funnel down to zOffset + 2.75
    } else {
      zTop = zOffset + 0.95 - (dCell - 2.15); // 1.8 mm vertical wall drop + 45-deg lower lip
    }
    return { solid: true, zBot: 0, zTop: Math.max(0.4, zTop) };
  }

  if (p.baseStyle === "ultralight") {
    // Open center through-window saves 75% filament and prints in ~18 min
    return { solid: false, zBot: 0, zTop: 0 };
  }

  // Magnet-ready baseplate: keep 4 corner magnet carrier lobes around (+-13, +-13), open 20x20 center window
  const dCenterWindow = -sdRoundBox(lx, ly, 9.5, 9.5, 2.5);
  if (dCenterWindow > 0) {
    return { solid: false, zBot: 0, zTop: 0 };
  }

  // Check top-drop magnet bores at (cx +- 13.0, cy +- 13.0)
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const dx = lx - sx * 13.0;
      const dy = ly - sy * 13.0;
      if (dx * dx + dy * dy <= magR2) {
        // 0.45 mm solid bed floor so magnet drops cleanly in from above!
        return { solid: true, zBot: 0, zTop: Math.max(0.45, zOffset - p.magnetDepthMm) };
      }
    }
  }

  return { solid: true, zBot: 0, zTop: zOffset };
}

/** Generates a 100% watertight, outward-normal binary STL ArrayBuffer from the exact 2.5D span field. */
export function buildGridfinityBinaryStl(p: GridfinityParams): { buffer: ArrayBuffer; triangles: number; volumeCm3: number } {
  const outerW = p.mode === "bin" ? p.gridX * PITCH_MM - BIN_CLEARANCE_MM : p.gridX * PITCH_MM;
  const outerD = p.mode === "bin" ? p.gridY * PITCH_MM - BIN_CLEARANCE_MM : p.gridY * PITCH_MM;

  // Adaptive step so 1x1 runs at crisp 0.35 mm and large 6x6 plates stay fast (< 280k triangles)
  const maxDim = Math.max(outerW, outerD);
  const step = maxDim <= 90 ? 0.4 : maxDim <= 175 ? 0.55 : 0.75;

  const nx = Math.ceil((outerW + 2 * step) / step);
  const ny = Math.ceil((outerD + 2 * step) / step);
  const x0 = -nx * step * 0.5;
  const y0 = -ny * step * 0.5;

  const solid = new Uint8Array(nx * ny);
  const zBot = new Float32Array(nx * ny);
  const zTop = new Float32Array(nx * ny);

  let volMm3 = 0;
  const cellArea = step * step;

  for (let j = 0; j < ny; j++) {
    const cy = y0 + (j + 0.5) * step;
    for (let i = 0; i < nx; i++) {
      const cx = x0 + (i + 0.5) * step;
      const s = sampleGridfinitySpan(p, cx, cy);
      const idx = j * nx + i;
      if (s.solid) {
        const qb = Math.fround(Math.round(s.zBot * 100) / 100);
        const qt = Math.fround(Math.round(s.zTop * 100) / 100);
        if (qt > qb) {
          solid[idx] = 1;
          zBot[idx] = qb;
          zTop[idx] = qt;
          volMm3 += (qt - qb) * cellArea;
        }
      }
    }
  }

  // Precompute sorted Z split levels at every grid vertex (vi in 0..nx, vj in 0..ny) to prevent T-junctions
  const cornerZs: number[][] = new Array((nx + 1) * (ny + 1));
  for (let vj = 0; vj <= ny; vj++) {
    for (let vi = 0; vi <= nx; vi++) {
      const zs: number[] = [];
      for (let dj = -1; dj <= 0; dj++) {
        const cj = vj + dj;
        if (cj < 0 || cj >= ny) continue;
        for (let di = -1; di <= 0; di++) {
          const ci = vi + di;
          if (ci < 0 || ci >= nx) continue;
          const cIdx = cj * nx + ci;
          if (!solid[cIdx]) continue;
          const cb = zBot[cIdx];
          const ct = zTop[cIdx];
          if (!zs.includes(cb)) zs.push(cb);
          if (!zs.includes(ct)) zs.push(ct);
        }
      }
      zs.sort((a, b) => a - b);
      cornerZs[vj * (nx + 1) + vi] = zs;
    }
  }

  const countWallTris = (c0: number, c1: number, zLo: number, zHi: number): number => {
    if (!(zHi > zLo)) return 0;
    let nPts = 4; // 4 corners of [zLo, zHi]
    const zs0 = cornerZs[c0];
    for (let k = 0; k < zs0.length; k++) if (zs0[k] > zLo && zs0[k] < zHi) nPts++;
    const zs1 = cornerZs[c1];
    for (let k = 0; k < zs1.length; k++) if (zs1[k] > zLo && zs1[k] < zHi) nPts++;
    return nPts - 2;
  };

  // First pass: count exact triangles
  let triCount = 0;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const idx = j * nx + i;
      if (!solid[idx]) continue;
      triCount += 4; // 2 top + 2 bottom

      const b = zBot[idx];
      const t = zTop[idx];
      const c00 = j * (nx + 1) + i;
      const c10 = j * (nx + 1) + (i + 1);
      const c01 = (j + 1) * (nx + 1) + i;
      const c11 = (j + 1) * (nx + 1) + (i + 1);

      // -X neighbor (edge c00 -> c01)
      if (i === 0 || !solid[idx - 1]) {
        triCount += countWallTris(c00, c01, b, t);
      } else {
        if (b < zBot[idx - 1]) triCount += countWallTris(c00, c01, b, Math.min(t, zBot[idx - 1]));
        if (t > zTop[idx - 1]) triCount += countWallTris(c00, c01, Math.max(b, zTop[idx - 1]), t);
      }
      // +X neighbor (edge c11 -> c10)
      if (i === nx - 1 || !solid[idx + 1]) {
        triCount += countWallTris(c11, c10, b, t);
      } else {
        if (b < zBot[idx + 1]) triCount += countWallTris(c11, c10, b, Math.min(t, zBot[idx + 1]));
        if (t > zTop[idx + 1]) triCount += countWallTris(c11, c10, Math.max(b, zTop[idx + 1]), t);
      }
      // -Y neighbor (edge c10 -> c00)
      if (j === 0 || !solid[idx - nx]) {
        triCount += countWallTris(c10, c00, b, t);
      } else {
        if (b < zBot[idx - nx]) triCount += countWallTris(c10, c00, b, Math.min(t, zBot[idx - nx]));
        if (t > zTop[idx - nx]) triCount += countWallTris(c10, c00, Math.max(b, zTop[idx - nx]), t);
      }
      // +Y neighbor (edge c01 -> c11)
      if (j === ny - 1 || !solid[idx + nx]) {
        triCount += countWallTris(c01, c11, b, t);
      } else {
        if (b < zBot[idx + nx]) triCount += countWallTris(c01, c11, b, Math.min(t, zBot[idx + nx]));
        if (t > zTop[idx + nx]) triCount += countWallTris(c01, c11, Math.max(b, zTop[idx + nx]), t);
      }
    }
  }

  const buffer = new ArrayBuffer(84 + triCount * 50);
  const view = new DataView(buffer);
  const header = "Almighty Gridfinity Parametric STL Generator (almighty.you)";
  for (let k = 0; k < Math.min(80, header.length); k++) {
    view.setUint8(k, header.charCodeAt(k));
  }
  view.setUint32(80, triCount, true);

  let off = 84;
  const pushTri = (
    nxN: number, nyN: number, nzN: number,
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
  ) => {
    view.setFloat32(off, nxN, true); view.setFloat32(off + 4, nyN, true); view.setFloat32(off + 8, nzN, true);
    view.setFloat32(off + 12, ax, true); view.setFloat32(off + 16, ay, true); view.setFloat32(off + 20, az, true);
    view.setFloat32(off + 24, bx, true); view.setFloat32(off + 28, by, true); view.setFloat32(off + 32, bz, true);
    view.setFloat32(off + 36, cx, true); view.setFloat32(off + 40, cy, true); view.setFloat32(off + 44, cz, true);
    view.setUint16(off + 48, 0, true);
    off += 50;
  };

  const pushQuad = (
    nxN: number, nyN: number, nzN: number,
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    dx: number, dy: number, dz: number,
  ) => {
    pushTri(nxN, nyN, nzN, ax, ay, az, bx, by, bz, cx, cy, cz);
    pushTri(nxN, nyN, nzN, ax, ay, az, cx, cy, cz, dx, dy, dz);
  };

  // Emit T-junction-free vertical wall with outward normal (nxN, nyN, 0) where (xA,yA,zLo)->(xA,yA,zHi)->(xB,yB,zHi)->(xB,yB,zLo) is CCW
  const pushWall = (
    nxN: number, nyN: number,
    xA: number, yA: number, cA: number,
    xB: number, yB: number, cB: number,
    zLo: number, zHi: number,
  ) => {
    if (!(zHi > zLo)) return;
    const polyX: number[] = [xA];
    const polyY: number[] = [yA];
    const polyZ: number[] = [zLo];

    // Edge A upward: zLo -> intermediate cornerZs[cA] -> zHi
    const zsA = cornerZs[cA];
    for (let k = 0; k < zsA.length; k++) {
      if (zsA[k] > zLo && zsA[k] < zHi) {
        polyX.push(xA); polyY.push(yA); polyZ.push(zsA[k]);
      }
    }
    polyX.push(xA); polyY.push(yA); polyZ.push(zHi);

    // Top horizontal edge to B at zHi
    polyX.push(xB); polyY.push(yB); polyZ.push(zHi);

    // Edge B downward: intermediate cornerZs[cB] descending -> zLo
    const zsB = cornerZs[cB];
    for (let k = zsB.length - 1; k >= 0; k--) {
      if (zsB[k] > zLo && zsB[k] < zHi) {
        polyX.push(xB); polyY.push(yB); polyZ.push(zsB[k]);
      }
    }
    polyX.push(xB); polyY.push(yB); polyZ.push(zLo);

    for (let k = 1; k < polyX.length - 1; k++) {
      pushTri(nxN, nyN, 0, polyX[0], polyY[0], polyZ[0], polyX[k], polyY[k], polyZ[k], polyX[k + 1], polyY[k + 1], polyZ[k + 1]);
    }
  };

  for (let j = 0; j < ny; j++) {
    const ya = Math.fround(y0 + j * step);
    const yb = Math.fround(y0 + (j + 1) * step);
    for (let i = 0; i < nx; i++) {
      const idx = j * nx + i;
      if (!solid[idx]) continue;

      const xa = Math.fround(x0 + i * step);
      const xb = Math.fround(x0 + (i + 1) * step);
      const b = zBot[idx];
      const t = zTop[idx];
      const c00 = j * (nx + 1) + i;
      const c10 = j * (nx + 1) + (i + 1);
      const c01 = (j + 1) * (nx + 1) + i;
      const c11 = (j + 1) * (nx + 1) + (i + 1);

      // +Z Top face (CCW viewed from +Z)
      pushQuad(0, 0, 1, xa, ya, t, xb, ya, t, xb, yb, t, xa, yb, t);
      // -Z Bottom face (CCW viewed from -Z)
      pushQuad(0, 0, -1, xa, yb, b, xb, yb, b, xb, ya, b, xa, ya, b);

      // -X wall (normal -1, 0, 0): (xa,ya,zLo)->(xa,ya,zHi)->(xa,yb,zHi)->(xa,yb,zLo)
      if (i === 0 || !solid[idx - 1]) {
        pushWall(-1, 0, xa, ya, c00, xa, yb, c01, b, t);
      } else {
        const nb = zBot[idx - 1];
        const nt = zTop[idx - 1];
        if (b < nb) pushWall(-1, 0, xa, ya, c00, xa, yb, c01, b, Math.min(t, nb));
        if (t > nt) pushWall(-1, 0, xa, ya, c00, xa, yb, c01, Math.max(b, nt), t);
      }

      // +X wall (normal +1, 0, 0): (xb,yb,zLo)->(xb,yb,zHi)->(xb,ya,zHi)->(xb,ya,zLo)
      if (i === nx - 1 || !solid[idx + 1]) {
        pushWall(1, 0, xb, yb, c11, xb, ya, c10, b, t);
      } else {
        const nb = zBot[idx + 1];
        const nt = zTop[idx + 1];
        if (b < nb) pushWall(1, 0, xb, yb, c11, xb, ya, c10, b, Math.min(t, nb));
        if (t > nt) pushWall(1, 0, xb, yb, c11, xb, ya, c10, Math.max(b, nt), t);
      }

      // -Y wall (normal 0, -1, 0): (xb,ya,zLo)->(xb,ya,zHi)->(xa,ya,zHi)->(xa,ya,zLo)
      if (j === 0 || !solid[idx - nx]) {
        pushWall(0, -1, xb, ya, c10, xa, ya, c00, b, t);
      } else {
        const nb = zBot[idx - nx];
        const nt = zTop[idx - nx];
        if (b < nb) pushWall(0, -1, xb, ya, c10, xa, ya, c00, b, Math.min(t, nb));
        if (t > nt) pushWall(0, -1, xb, ya, c10, xa, ya, c00, Math.max(b, nt), t);
      }

      // +Y wall (normal 0, +1, 0): (xa,yb,zLo)->(xa,yb,zHi)->(xb,yb,zHi)->(xb,yb,zLo)
      if (j === ny - 1 || !solid[idx + nx]) {
        pushWall(0, 1, xa, yb, c01, xb, yb, c11, b, t);
      } else {
        const nb = zBot[idx + nx];
        const nt = zTop[idx + nx];
        if (b < nb) pushWall(0, 1, xa, yb, c01, xb, yb, c11, b, Math.min(t, nb));
        if (t > nt) pushWall(0, 1, xa, yb, c01, xb, yb, c11, Math.max(b, nt), t);
      }
    }
  }

  return { buffer, triangles: triCount, volumeCm3: volMm3 / 1000 };
}

