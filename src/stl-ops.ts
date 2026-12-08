/**
 * Pure browser-local STL mesh operations: parse binary/ASCII STL into flat triangle vertex arrays,
 * measure bounding box & signed volume, scale/center onto the build plate (Z=0), split cleanly
 * along an X/Y/Z cutting plane with closed planar caps, and serialize back to binary STL.
 *
 * Zero server uploads, zero external dependencies beyond standard TypedArrays.
 */

export interface StlBounds {
  triangles: number;
  min: [number, number, number];
  max: [number, number, number];
  size: [number, number, number];
  volumeCm3: number;
}

export function isBinaryStlBuffer(buf: ArrayBuffer): boolean {
  if (buf.byteLength < 84) return false;
  const view = new DataView(buf);
  const count = view.getUint32(80, true);
  const expected = 84 + count * 50;
  if (expected === buf.byteLength) return true;
  // Some exporters pad trailing bytes; confirm header does not start with valid ASCII "solid ... facet"
  const head = new TextDecoder("ascii").decode(new Uint8Array(buf, 0, Math.min(256, buf.byteLength)));
  return !/^\s*solid[\s\r\n]/i.test(head) || !/facet\s+normal/i.test(head);
}

/** Parse binary or ASCII STL into a flat Float32Array of 9 floats per triangle (ax,ay,az,bx,by,bz,cx,cy,cz). */
export function parseStlTriangles(buf: ArrayBuffer): Float32Array {
  if (buf.byteLength < 15) {
    throw new Error("File is too short to be an STL mesh.");
  }
  if (isBinaryStlBuffer(buf)) {
    const view = new DataView(buf);
    const maxCount = Math.floor((buf.byteLength - 84) / 50);
    const count = Math.min(view.getUint32(80, true), maxCount);
    if (count === 0) throw new Error("STL contains 0 triangles.");
    const out = new Float32Array(count * 9);
    let offset = 84;
    for (let i = 0; i < count; i++) {
      // Skip 12-byte normal, read 3 vertices (9 float32s)
      const base = i * 9;
      out[base] = view.getFloat32(offset + 12, true);
      out[base + 1] = view.getFloat32(offset + 16, true);
      out[base + 2] = view.getFloat32(offset + 20, true);
      out[base + 3] = view.getFloat32(offset + 24, true);
      out[base + 4] = view.getFloat32(offset + 28, true);
      out[base + 5] = view.getFloat32(offset + 32, true);
      out[base + 6] = view.getFloat32(offset + 36, true);
      out[base + 7] = view.getFloat32(offset + 40, true);
      out[base + 8] = view.getFloat32(offset + 44, true);
      offset += 50;
    }
    return out;
  }

  // ASCII STL parser
  const text = new TextDecoder("utf-8").decode(new Uint8Array(buf));
  const verts: number[] = [];
  const re = /vertex\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    verts.push(Number(m[1]), Number(m[2]), Number(m[3]));
  }
  const triCount = Math.floor(verts.length / 9);
  if (triCount === 0) throw new Error("Could not find any triangles in this ASCII STL.");
  return new Float32Array(verts.slice(0, triCount * 9));
}

export function measureTriangles(verts: Float32Array): StlBounds {
  const triangles = Math.floor(verts.length / 9);
  if (triangles === 0) {
    return { triangles: 0, min: [0, 0, 0], max: [0, 0, 0], size: [0, 0, 0], volumeCm3: 0 };
  }
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  let vol6 = 0;

  for (let i = 0; i < triangles * 9; i += 9) {
    const ax = verts[i], ay = verts[i + 1], az = verts[i + 2];
    const bx = verts[i + 3], by = verts[i + 4], bz = verts[i + 5];
    const cx = verts[i + 6], cy = verts[i + 7], cz = verts[i + 8];

    if (ax < minX) minX = ax; if (ay < minY) minY = ay; if (az < minZ) minZ = az;
    if (ax > maxX) maxX = ax; if (ay > maxY) maxY = ay; if (az > maxZ) maxZ = az;
    if (bx < minX) minX = bx; if (by < minY) minY = by; if (bz < minZ) minZ = bz;
    if (bx > maxX) maxX = bx; if (by > maxY) maxY = by; if (bz > maxZ) maxZ = bz;
    if (cx < minX) minX = cx; if (cy < minY) minY = cy; if (cz < minZ) minZ = cz;
    if (cx > maxX) maxX = cx; if (cy > maxY) maxY = cy; if (cz > maxZ) maxZ = cz;

    vol6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }

  return {
    triangles,
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
    size: [maxX - minX, maxY - minY, maxZ - minZ],
    volumeCm3: Math.abs(vol6 / 6) / 1000,
  };
}

/** Scale triangles by (sx, sy, sz) and optionally center X/Y at 0 and sit minZ on Z=0. */
export function scaleAndCenterTriangles(
  verts: Float32Array,
  sx: number,
  sy: number,
  sz: number,
  centerXY = true,
  seatZ0 = true
): Float32Array {
  const b = measureTriangles(verts);
  const cx = centerXY ? (b.min[0] + b.max[0]) * 0.5 : 0;
  const cy = centerXY ? (b.min[1] + b.max[1]) * 0.5 : 0;
  const z0 = seatZ0 ? b.min[2] : 0;

  const out = new Float32Array(verts.length);
  for (let i = 0; i < verts.length; i += 3) {
    out[i] = (verts[i] - cx) * sx;
    out[i + 1] = (verts[i + 1] - cy) * sy;
    out[i + 2] = (verts[i + 2] - z0) * sz;
  }
  return out;
}

/** Write flat triangle vertices (9 floats/triangle) to a standard binary STL Uint8Array. */
export function writeBinaryStl(verts: Float32Array, header = "Generated locally by Almighty (almighty.you)"): Uint8Array {
  const triangles = Math.floor(verts.length / 9);
  const buf = new ArrayBuffer(84 + triangles * 50);
  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);

  const enc = new TextEncoder().encode(header);
  bytes.set(enc.subarray(0, 80), 0);
  view.setUint32(80, triangles, true);

  let offset = 84;
  for (let i = 0; i < triangles * 9; i += 9) {
    const ax = verts[i], ay = verts[i + 1], az = verts[i + 2];
    const bx = verts[i + 3], by = verts[i + 4], bz = verts[i + 5];
    const cx = verts[i + 6], cy = verts[i + 7], cz = verts[i + 8];

    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const acx = cx - ax, acy = cy - ay, acz = cz - az;
    let nx = aby * acz - abz * acy;
    let ny = abz * acx - abx * acz;
    let nz = abx * acy - aby * acx;
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-12) {
      nx /= len; ny /= len; nz /= len;
    } else {
      nx = 0; ny = 0; nz = 1;
    }

    view.setFloat32(offset, nx, true);
    view.setFloat32(offset + 4, ny, true);
    view.setFloat32(offset + 8, nz, true);
    view.setFloat32(offset + 12, ax, true);
    view.setFloat32(offset + 16, ay, true);
    view.setFloat32(offset + 20, az, true);
    view.setFloat32(offset + 24, bx, true);
    view.setFloat32(offset + 28, by, true);
    view.setFloat32(offset + 32, bz, true);
    view.setFloat32(offset + 36, cx, true);
    view.setFloat32(offset + 40, cy, true);
    view.setFloat32(offset + 44, cz, true);
    view.setUint16(offset + 48, 0, true);
    offset += 50;
  }
  return bytes;
}

export type CutAxis = "x" | "y" | "z";

type Vec3 = [number, number, number];
type Vec2 = [number, number];

function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function project2D(p: Vec3, axis: CutAxis): Vec2 {
  if (axis === "x") return [p[1], p[2]];
  if (axis === "y") return [p[2], p[0]];
  return [p[0], p[1]];
}

function unproject2D(u: number, v: number, axis: CutAxis, cutCoord: number): Vec3 {
  if (axis === "x") return [cutCoord, u, v];
  if (axis === "y") return [v, cutCoord, u];
  return [u, v, cutCoord];
}

function polygonSignedArea2D(pts: Vec2[]): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a * 0.5;
}

function pointInTriangle2D(p: Vec2, a: Vec2, b: Vec2, c: Vec2): boolean {
  const s1 = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const s2 = (c[0] - b[0]) * (p[1] - b[1]) - (c[1] - b[1]) * (p[0] - b[0]);
  const s3 = (a[0] - c[0]) * (p[1] - c[1]) - (a[1] - c[1]) * (p[0] - c[0]);
  return s1 >= -1e-7 && s2 >= -1e-7 && s3 >= -1e-7;
}

/** Simple ear-clipping triangulator for a 2D simple polygon (CCW order). Returns index triples. */
function earClip2D(loop: Vec2[]): [number, number, number][] {
  const n = loop.length;
  if (n < 3) return [];
  const idx = Array.from({ length: n }, (_, i) => i);
  const tris: [number, number, number][] = [];
  let guard = n * n;

  while (idx.length > 3 && guard-- > 0) {
    let clipped = false;
    for (let i = 0; i < idx.length; i++) {
      const iPrev = idx[(i - 1 + idx.length) % idx.length];
      const iCurr = idx[i];
      const iNext = idx[(i + 1) % idx.length];
      const a = loop[iPrev], b = loop[iCurr], c = loop[iNext];
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (cross <= 1e-8) continue;

      let containsOther = false;
      for (let j = 0; j < idx.length; j++) {
        const k = idx[j];
        if (k === iPrev || k === iCurr || k === iNext) continue;
        if (pointInTriangle2D(loop[k], a, b, c)) {
          containsOther = true;
          break;
        }
      }
      if (!containsOther) {
        tris.push([iPrev, iCurr, iNext]);
        idx.splice(i, 1);
        clipped = true;
        break;
      }
    }
    if (!clipped) break;
  }
  if (idx.length === 3) {
    tris.push([idx[0], idx[1], idx[2]]);
  }
  return tris;
}

/** Stitch directed intersection segments on the cut plane into closed 2D loops and cap both sides. */
function capCutPlane(
  segments: Array<[Vec2, Vec2]>,
  axis: CutAxis,
  cutCoord: number,
  outA: number[],
  outB: number[]
) {
  if (segments.length < 3) return;
  const Q = 1000;
  const key = (p: Vec2) => `${Math.round(p[0] * Q)},${Math.round(p[1] * Q)}`;

  const adj = new Map<string, Array<{ to: Vec2; used: boolean }>>();
  const ptMap = new Map<string, Vec2>();
  for (const [a, b] of segments) {
    const ka = key(a), kb = key(b);
    if (ka === kb) continue;
    ptMap.set(ka, a);
    ptMap.set(kb, b);
    const list = adj.get(ka) ?? [];
    list.push({ to: b, used: false });
    adj.set(ka, list);
  }

  for (const [startKey, edges] of adj.entries()) {
    for (const startEdge of edges) {
      if (startEdge.used) continue;
      startEdge.used = true;
      const loop: Vec2[] = [ptMap.get(startKey)!, startEdge.to];
      let currKey = key(startEdge.to);
      let steps = 0;
      const maxSteps = segments.length + 2;

      while (currKey !== startKey && steps++ < maxSteps) {
        const nextList = adj.get(currKey);
        const nextEdge = nextList?.find((e) => !e.used);
        if (!nextEdge) break;
        nextEdge.used = true;
        currKey = key(nextEdge.to);
        if (currKey !== startKey) loop.push(nextEdge.to);
      }

      if (currKey !== startKey || loop.length < 3) continue;
      const area = polygonSignedArea2D(loop);
      if (Math.abs(area) < 1e-6) continue;

      // Ensure CCW loop in 2D (normal points along +axis)
      const ccw = area > 0 ? loop : [...loop].reverse();
      const tris = earClip2D(ccw);
      for (const [i0, i1, i2] of tris) {
        const p0 = unproject2D(ccw[i0][0], ccw[i0][1], axis, cutCoord);
        const p1 = unproject2D(ccw[i1][0], ccw[i1][1], axis, cutCoord);
        const p2 = unproject2D(ccw[i2][0], ccw[i2][1], axis, cutCoord);
        // Part A (<= cutCoord): outward normal is +axis -> CCW (p0, p1, p2)
        outA.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
        // Part B (>= cutCoord): outward normal is -axis -> CW (p0, p2, p1)
        outB.push(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p1[0], p1[1], p1[2]);
      }
    }
  }
}

export interface SplitResult {
  partA: Float32Array;
  partB: Float32Array;
  boundsA: StlBounds;
  boundsB: StlBounds;
  cutSegments: number;
}

/**
 * Split an STL mesh cleanly into two printable halves along `axis = cutCoord`,
 * capping the flat cut face on both parts so each sits cleanly in a slicer.
 */
export function splitTrianglesByPlane(
  verts: Float32Array,
  axis: CutAxis,
  cutCoord: number,
  capCutFace = true
): SplitResult {
  const axisIdx = axis === "x" ? 0 : axis === "y" ? 1 : 2;
  const outA: number[] = [];
  const outB: number[] = [];
  const segments: Array<[Vec2, Vec2]> = [];
  const EPS = 1e-6;

  const pushTri = (target: number[], p0: Vec3, p1: Vec3, p2: Vec3) => {
    target.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
  };

  for (let i = 0; i < verts.length; i += 9) {
    const pts: [Vec3, Vec3, Vec3] = [
      [verts[i], verts[i + 1], verts[i + 2]],
      [verts[i + 3], verts[i + 4], verts[i + 5]],
      [verts[i + 6], verts[i + 7], verts[i + 8]],
    ];
    const d = [pts[0][axisIdx] - cutCoord, pts[1][axisIdx] - cutCoord, pts[2][axisIdx] - cutCoord];

    const allA = d[0] <= EPS && d[1] <= EPS && d[2] <= EPS;
    const allB = d[0] >= -EPS && d[1] >= -EPS && d[2] >= -EPS;

    if (allA && !allB) {
      pushTri(outA, pts[0], pts[1], pts[2]);
      continue;
    }
    if (allB && !allA) {
      pushTri(outB, pts[0], pts[1], pts[2]);
      continue;
    }
    if (allA && allB) {
      // Coplanar on cut plane: keep on A
      pushTri(outA, pts[0], pts[1], pts[2]);
      continue;
    }

    // Triangle straddles the plane: classify vertices into A (<= 0) and B (> 0)
    const sideA: number[] = [];
    const sideB: number[] = [];
    for (let k = 0; k < 3; k++) {
      if (d[k] <= 0) sideA.push(k);
      else sideB.push(k);
    }

    if (sideA.length === 1) {
      // 1 vertex in A, 2 in B: rotate indices so v0 is lone A vertex (preserving winding)
      const i0 = sideA[0];
      const i1 = (i0 + 1) % 3;
      const i2 = (i0 + 2) % 3;
      const p0 = pts[i0], p1 = pts[i1], p2 = pts[i2];
      const t01 = -d[i0] / (d[i1] - d[i0]);
      const t02 = -d[i0] / (d[i2] - d[i0]);
      const q01 = lerpVec3(p0, p1, t01);
      const q02 = lerpVec3(p0, p2, t02);

      pushTri(outA, p0, q01, q02);
      pushTri(outB, q01, p1, p2);
      pushTri(outB, q01, p2, q02);
      segments.push([project2D(q01, axis), project2D(q02, axis)]);
    } else if (sideB.length === 1) {
      // 1 vertex in B, 2 in A: rotate indices so v0 is lone B vertex (preserving winding)
      const i0 = sideB[0];
      const i1 = (i0 + 1) % 3;
      const i2 = (i0 + 2) % 3;
      const p0 = pts[i0], p1 = pts[i1], p2 = pts[i2];
      const t01 = -d[i0] / (d[i1] - d[i0]);
      const t02 = -d[i0] / (d[i2] - d[i0]);
      const q01 = lerpVec3(p0, p1, t01);
      const q02 = lerpVec3(p0, p2, t02);

      pushTri(outB, p0, q01, q02);
      pushTri(outA, q01, p1, p2);
      pushTri(outA, q01, p2, q02);
      segments.push([project2D(q02, axis), project2D(q01, axis)]);
    }
  }

  if (capCutFace && segments.length >= 3) {
    capCutPlane(segments, axis, cutCoord, outA, outB);
  }

  const partA = new Float32Array(outA);
  const partB = new Float32Array(outB);
  return {
    partA,
    partB,
    boundsA: measureTriangles(partA),
    boundsB: measureTriangles(partB),
    cutSegments: segments.length,
  };
}

export interface StlRepairReport {
  verts: Float32Array;
  bounds: StlBounds;
  inputTriangles: number;
  outputTriangles: number;
  degenerateRemoved: number;
  duplicatesRemoved: number;
  normalsFlipped: number;
  holesCapped: number;
  openEdgesBefore: number;
  openEdgesAfter: number;
  watertightAfter: boolean;
}

/**
 * Repair common STL defects locally in the browser:
 * 1) Drop NaN / zero-area degenerate triangles
 * 2) Weld vertices within 0.001 mm tolerance and drop duplicate faces
 * 3) Propagate consistent winding across connected components (BFS) and orient outward (+volume)
 * 4) Cap simple closed open-edge boundary loops with centroid fan triangles
 */
export function repairStlTriangles(verts: Float32Array, seatOnPlate = true): StlRepairReport {
  const Q = 1000;
  const vKey = (x: number, y: number, z: number) => `${Math.round(x * Q)},${Math.round(y * Q)},${Math.round(z * Q)}`;
  const uEdgeKey = (a: number, b: number) => (a < b ? `${a}|${b}` : `${b}|${a}`);

  const inputTriangles = Math.floor(verts.length / 9);
  const vertIndex = new Map<string, number>();
  const coords: Vec3[] = [];
  const getVid = (x: number, y: number, z: number) => {
    const k = vKey(x, y, z);
    const existing = vertIndex.get(k);
    if (existing !== undefined) return existing;
    const id = coords.length;
    vertIndex.set(k, id);
    coords.push([x, y, z]);
    return id;
  };

  let degenerateRemoved = 0;
  let duplicatesRemoved = 0;
  const seenFaces = new Set<string>();
  const faces: [number, number, number][] = [];

  for (let i = 0; i < inputTriangles * 9; i += 9) {
    const ax = verts[i], ay = verts[i + 1], az = verts[i + 2];
    const bx = verts[i + 3], by = verts[i + 4], bz = verts[i + 5];
    const cx = verts[i + 6], cy = verts[i + 7], cz = verts[i + 8];
    if (!Number.isFinite(ax + ay + az + bx + by + bz + cx + cy + cz)) {
      degenerateRemoved++;
      continue;
    }
    const ia = getVid(ax, ay, az);
    const ib = getVid(bx, by, bz);
    const ic = getVid(cx, cy, cz);
    if (ia === ib || ib === ic || ic === ia) {
      degenerateRemoved++;
      continue;
    }
    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const acx = cx - ax, acy = cy - ay, acz = cz - az;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    if (nx * nx + ny * ny + nz * nz < 1e-12) {
      degenerateRemoved++;
      continue;
    }
    const sorted = [ia, ib, ic].sort((p, q) => p - q);
    const fKey = `${sorted[0]}:${sorted[1]}:${sorted[2]}`;
    if (seenFaces.has(fKey)) {
      duplicatesRemoved++;
      continue;
    }
    seenFaces.add(fKey);
    faces.push([ia, ib, ic]);
  }

  // Count open edges before repair & build edge adjacency for winding fix
  const edgeFaces = new Map<string, Array<{ fi: number; dir: number }>>();
  for (let fi = 0; fi < faces.length; fi++) {
    const [a, b, c] = faces[fi];
    const pairs: [number, number][] = [[a, b], [b, c], [c, a]];
    for (const [u, v] of pairs) {
      const k = uEdgeKey(u, v);
      const dir = u < v ? 1 : -1;
      const list = edgeFaces.get(k);
      if (list) list.push({ fi, dir });
      else edgeFaces.set(k, [{ fi, dir }]);
    }
  }

  let openEdgesBefore = 0;
  for (const list of edgeFaces.values()) {
    if (list.length === 1) openEdgesBefore++;
  }

  // BFS consistent winding per connected manifold component
  const visited = new Uint8Array(faces.length);
  const flipped = new Uint8Array(faces.length);
  let normalsFlipped = 0;

  for (let start = 0; start < faces.length; start++) {
    if (visited[start]) continue;
    visited[start] = 1;
    const comp: number[] = [start];
    let head = 0;

    while (head < comp.length) {
      const fi = comp[head++];
      const [a, b, c] = faces[fi];
      const fFlip = flipped[fi];
      const pairs: [number, number][] = [[a, b], [b, c], [c, a]];
      for (const [u, v] of pairs) {
        const list = edgeFaces.get(uEdgeKey(u, v));
        if (!list || list.length !== 2) continue;
        const myDir = (u < v ? 1 : -1) * (fFlip ? -1 : 1);
        const other = list[0].fi === fi ? list[1] : list[0];
        if (!visited[other.fi]) {
          visited[other.fi] = 1;
          // Adjacent faces must traverse the shared edge in OPPOSITE directions
          if (other.dir === myDir) {
            flipped[other.fi] = 1;
          }
          comp.push(other.fi);
        }
      }
    }

    // Apply local flips and check component signed volume (if negative, invert entire component)
    let vol6 = 0;
    for (const fi of comp) {
      if (flipped[fi]) {
        const tmp = faces[fi][1];
        faces[fi][1] = faces[fi][2];
        faces[fi][2] = tmp;
        normalsFlipped++;
      }
      const pa = coords[faces[fi][0]], pb = coords[faces[fi][1]], pc = coords[faces[fi][2]];
      vol6 += pa[0] * (pb[1] * pc[2] - pb[2] * pc[1]) + pa[1] * (pb[2] * pc[0] - pb[0] * pc[2]) + pa[2] * (pb[0] * pc[1] - pb[1] * pc[0]);
    }
    if (vol6 < 0) {
      for (const fi of comp) {
        const tmp = faces[fi][1];
        faces[fi][1] = faces[fi][2];
        faces[fi][2] = tmp;
        normalsFlipped = flipped[fi] ? normalsFlipped - 1 : normalsFlipped + 1;
      }
    }
  }

  // Rebuild directed boundary edges to detect and cap simple open holes
  const directed = new Map<string, number>();
  const undirectedCounts = new Map<string, number>();
  for (const [a, b, c] of faces) {
    const pairs: [number, number][] = [[a, b], [b, c], [c, a]];
    for (const [u, v] of pairs) {
      directed.set(`${u}>${v}`, (directed.get(`${u}>${v}`) ?? 0) + 1);
      const uk = uEdgeKey(u, v);
      undirectedCounts.set(uk, (undirectedCounts.get(uk) ?? 0) + 1);
    }
  }

  // Open boundary edge (u -> v) needs a cap triangle traversing (v -> u)
  const nextOut = new Map<number, number[]>();
  for (const [a, b, c] of faces) {
    const pairs: [number, number][] = [[a, b], [b, c], [c, a]];
    for (const [u, v] of pairs) {
      if (undirectedCounts.get(uEdgeKey(u, v)) === 1) {
        const list = nextOut.get(v) ?? [];
        list.push(u);
        nextOut.set(v, list);
      }
    }
  }

  const usedCapEdge = new Set<string>();
  let holesCapped = 0;
  for (const [startV, targets] of nextOut.entries()) {
    for (const firstNext of targets) {
      const ek0 = `${startV}>${firstNext}`;
      if (usedCapEdge.has(ek0)) continue;
      const loop: number[] = [startV];
      let curr = firstNext;
      usedCapEdge.add(ek0);
      let steps = 0;

      while (curr !== startV && steps++ < 400) {
        loop.push(curr);
        const candidates = nextOut.get(curr) ?? [];
        const nxt = candidates.find((w) => !usedCapEdge.has(`${curr}>${w}`));
        if (nxt === undefined) break;
        usedCapEdge.add(`${curr}>${nxt}`);
        curr = nxt;
      }

      if (curr === startV && loop.length >= 3 && loop.length <= 200) {
        if (loop.length === 3) {
          faces.push([loop[0], loop[1], loop[2]]);
        } else {
          let sx = 0, sy = 0, sz = 0;
          for (const vid of loop) {
            sx += coords[vid][0];
            sy += coords[vid][1];
            sz += coords[vid][2];
          }
          const cid = coords.length;
          coords.push([sx / loop.length, sy / loop.length, sz / loop.length]);
          for (let k = 0; k < loop.length; k++) {
            faces.push([loop[k], loop[(k + 1) % loop.length], cid]);
          }
        }
        holesCapped++;
      }
    }
  }

  // Final open-edge check
  const finalEdges = new Map<string, number>();
  for (const [a, b, c] of faces) {
    for (const [u, v] of [[a, b], [b, c], [c, a]] as [number, number][]) {
      const uk = uEdgeKey(u, v);
      finalEdges.set(uk, (finalEdges.get(uk) ?? 0) + 1);
    }
  }
  let openEdgesAfter = 0;
  let nonManifoldAfter = 0;
  for (const cnt of finalEdges.values()) {
    if (cnt === 1) openEdgesAfter++;
    else if (cnt > 2) nonManifoldAfter++;
  }

  let out: Float32Array = new Float32Array(faces.length * 9);
  for (let i = 0; i < faces.length; i++) {
    const pa = coords[faces[i][0]], pb = coords[faces[i][1]], pc = coords[faces[i][2]];
    const base = i * 9;
    out[base] = pa[0]; out[base + 1] = pa[1]; out[base + 2] = pa[2];
    out[base + 3] = pb[0]; out[base + 4] = pb[1]; out[base + 5] = pb[2];
    out[base + 6] = pc[0]; out[base + 7] = pc[1]; out[base + 8] = pc[2];
  }
  if (seatOnPlate && out.length > 0) {
    out = scaleAndCenterTriangles(out, 1, 1, 1, true, true);
  }

  return {
    verts: out,
    bounds: measureTriangles(out),
    inputTriangles,
    outputTriangles: faces.length,
    degenerateRemoved,
    duplicatesRemoved,
    normalsFlipped: Math.max(0, normalsFlipped),
    holesCapped,
    openEdgesBefore,
    openEdgesAfter,
    watertightAfter: faces.length > 0 && openEdgesAfter === 0 && nonManifoldAfter === 0,
  };
}

export interface LithophaneOptions {
  /** Sampled grid dimensions (columns x rows). */
  cols: number;
  rows: number;
  /** Physical width along X (or arc length when curved) in mm. */
  widthMm: number;
  /** Physical height along Z in mm. */
  heightMm: number;
  /** Minimum wall thickness in mm (brightest white pixels). */
  minThicknessMm: number;
  /** Maximum wall thickness in mm (darkest black pixels). */
  maxThicknessMm: number;
  /** Optional raised frame border around all 4 sides in mm (0 = frameless). */
  borderMm: number;
  /** Curve arc angle in degrees (0 = flat plate, 90-180 = standing curved lithophane). */
  curveDeg: number;
  /** True = classic lithophane (dark pixels are thicker so less light passes through). */
  positive: boolean;
}

/**
 * Generate a closed, watertight binary-STL-ready lithophane mesh from a grayscale luminance grid
 * (values 0..1, row-major top-to-bottom). Supports both flat plaques and self-standing curved arcs.
 */
export function buildLithophaneTriangles(luminance: Float32Array, opts: LithophaneOptions): Float32Array {
  const { cols, rows, widthMm, heightMm, minThicknessMm, maxThicknessMm, borderMm, curveDeg, positive } = opts;
  const gx = Math.max(2, cols);
  const gy = Math.max(2, rows);
  const minT = Math.max(0.4, minThicknessMm);
  const maxT = Math.max(minT + 0.2, maxThicknessMm);
  const borderX = borderMm > 0 ? borderMm / Math.max(1, widthMm) : 0;
  const borderY = borderMm > 0 ? borderMm / Math.max(1, heightMm) : 0;
  const arcRad = (Math.max(0, Math.min(240, curveDeg)) * Math.PI) / 180;
  const curved = arcRad > 0.02;
  const radius = curved ? widthMm / arcRad : 0;

  // Front and back grid vertices (gx x gy each)
  const frontX = new Float32Array(gx * gy);
  const frontY = new Float32Array(gx * gy);
  const frontZ = new Float32Array(gx * gy);
  const backX = new Float32Array(gx * gy);
  const backY = new Float32Array(gx * gy);
  const backZ = new Float32Array(gx * gy);

  for (let r = 0; r < gy; r++) {
    const v = r / (gy - 1); // 0 top .. 1 bottom
    const z = (1 - v) * heightMm;
    for (let c = 0; c < gx; c++) {
      const u = c / (gx - 1); // 0 left .. 1 right
      const idx = r * gx + c;
      const inBorder = borderMm > 0 && (u <= borderX || u >= 1 - borderX || v <= borderY || v >= 1 - borderY);
      const lum = Math.max(0, Math.min(1, luminance[idx] ?? 0.5));
      const t = inBorder ? maxT : minT + (positive ? 1 - lum : lum) * (maxT - minT);

      if (curved) {
        const theta = (u - 0.5) * arcRad;
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        // Back lies on inner radius, front protrudes outward by thickness t
        const rBack = radius;
        const rFront = radius + t;
        backX[idx] = rBack * sinT;
        backY[idx] = rBack * cosT - radius;
        backZ[idx] = z;
        frontX[idx] = rFront * sinT;
        frontY[idx] = rFront * cosT - radius;
        frontZ[idx] = z;
      } else {
        const x = (u - 0.5) * widthMm;
        backX[idx] = x;
        backY[idx] = 0;
        backZ[idx] = z;
        frontX[idx] = x;
        frontY[idx] = t;
        frontZ[idx] = z;
      }
    }
  }

  const cells = (gx - 1) * (gy - 1);
  const sideQuads = 2 * (gx - 1) + 2 * (gy - 1);
  const totalTris = cells * 4 + sideQuads * 2;
  const out = new Float32Array(totalTris * 9);
  let ptr = 0;

  const pushTri = (
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
  ) => {
    out[ptr++] = ax; out[ptr++] = ay; out[ptr++] = az;
    out[ptr++] = bx; out[ptr++] = by; out[ptr++] = bz;
    out[ptr++] = cx; out[ptr++] = cy; out[ptr++] = cz;
  };

  // Front (+Y outward) and Back (-Y outward) surfaces
  for (let r = 0; r < gy - 1; r++) {
    for (let c = 0; c < gx - 1; c++) {
      const i00 = r * gx + c;
      const i10 = i00 + 1;
      const i01 = i00 + gx;
      const i11 = i01 + 1;

      // Front face (normal points along +Y)
      pushTri(
        frontX[i00], frontY[i00], frontZ[i00],
        frontX[i10], frontY[i10], frontZ[i10],
        frontX[i11], frontY[i11], frontZ[i11],
      );
      pushTri(
        frontX[i00], frontY[i00], frontZ[i00],
        frontX[i11], frontY[i11], frontZ[i11],
        frontX[i01], frontY[i01], frontZ[i01],
      );

      // Back face (normal points along -Y)
      pushTri(
        backX[i00], backY[i00], backZ[i00],
        backX[i11], backY[i11], backZ[i11],
        backX[i10], backY[i10], backZ[i10],
      );
      pushTri(
        backX[i00], backY[i00], backZ[i00],
        backX[i01], backY[i01], backZ[i01],
        backX[i11], backY[i11], backZ[i11],
      );
    }
  }

  // Top edge (r = 0, normal +Z) & Bottom edge (r = gy - 1, normal -Z)
  for (let c = 0; c < gx - 1; c++) {
    const t0 = c, t1 = c + 1;
    pushTri(frontX[t0], frontY[t0], frontZ[t0], backX[t0], backY[t0], backZ[t0], backX[t1], backY[t1], backZ[t1]);
    pushTri(frontX[t0], frontY[t0], frontZ[t0], backX[t1], backY[t1], backZ[t1], frontX[t1], frontY[t1], frontZ[t1]);

    const b0 = (gy - 1) * gx + c, b1 = b0 + 1;
    pushTri(frontX[b0], frontY[b0], frontZ[b0], frontX[b1], frontY[b1], frontZ[b1], backX[b1], backY[b1], backZ[b1]);
    pushTri(frontX[b0], frontY[b0], frontZ[b0], backX[b1], backY[b1], backZ[b1], backX[b0], backY[b0], backZ[b0]);
  }

  // Left edge (c = 0, normal -X) & Right edge (c = gx - 1, normal +X)
  for (let r = 0; r < gy - 1; r++) {
    const l0 = r * gx, l1 = (r + 1) * gx;
    pushTri(frontX[l0], frontY[l0], frontZ[l0], frontX[l1], frontY[l1], frontZ[l1], backX[l1], backY[l1], backZ[l1]);
    pushTri(frontX[l0], frontY[l0], frontZ[l0], backX[l1], backY[l1], backZ[l1], backX[l0], backY[l0], backZ[l0]);

    const r0 = r * gx + (gx - 1), r1 = (r + 1) * gx + (gx - 1);
    pushTri(frontX[r0], frontY[r0], frontZ[r0], backX[r0], backY[r0], backZ[r0], backX[r1], backY[r1], backZ[r1]);
    pushTri(frontX[r0], frontY[r0], frontZ[r0], backX[r1], backY[r1], backZ[r1], frontX[r1], frontY[r1], frontZ[r1]);
  }

  return out;
}

export interface StlMergePart {
  verts: Float32Array;
  scale?: number;
  offsetMm?: [number, number, number];
  /** If true, shift this part before applying offsetMm so its XY center is 0 and minZ is 0. */
  normalizeToBed?: boolean;
}

/**
 * Combine multiple triangle meshes into a single binary-STL-ready Float32Array with per-part
 * scaling, centering, and translation.
 */
export function mergeStlParts(parts: StlMergePart[], centerResultOnBed = false): {
  verts: Float32Array;
  bounds: StlBounds;
  partCount: number;
} {
  let totalFloats = 0;
  for (const p of parts) totalFloats += p.verts.length;
  let out: Float32Array = new Float32Array(totalFloats);
  let ptr = 0;

  for (const p of parts) {
    const scale = p.scale ?? 1;
    const [ox, oy, oz] = p.offsetMm ?? [0, 0, 0];
    let cx = 0;
    let cy = 0;
    let minZ = 0;
    if (p.normalizeToBed && p.verts.length > 0) {
      const b = measureTriangles(p.verts);
      cx = (b.min[0] + b.max[0]) * 0.5;
      cy = (b.min[1] + b.max[1]) * 0.5;
      minZ = b.min[2];
    }
    const v = p.verts;
    for (let i = 0; i < v.length; i += 3) {
      out[ptr++] = (v[i] - cx) * scale + ox;
      out[ptr++] = (v[i + 1] - cy) * scale + oy;
      out[ptr++] = (v[i + 2] - minZ) * scale + oz;
    }
  }

  if (centerResultOnBed && out.length > 0) {
    out = scaleAndCenterTriangles(out, 1, 1, 1, true, true);
  }
  return { verts: out, bounds: measureTriangles(out), partCount: parts.length };
}
