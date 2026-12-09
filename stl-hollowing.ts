/**
 * Zero-dependency 3D Euclidean Distance Transform (Felzenszwalb-Huttenlocher O(N^3))
 * STL hollowing, 6-connected trapped resin pocket flood-fill, bottom FEP suction-relief
 * drain tunnel drilling, and Taubin volume-preserving fairing.
 *
 * Powers https://almighty.you/stl-hollowing (MIT License).
 */

export function edt1d(
  f: Float32Array,
  d: Float32Array,
  n: number,
  stepSq: number,
  v: Int32Array,
  z: Float32Array,
): void {
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q * stepSq) - (f[v[k]] + v[k] * v[k] * stepSq)) / (2 * q * stepSq - 2 * v[k] * stepSq);
    while (s <= z[k]) {
      k--;
      s = ((f[q] + q * q * stepSq) - (f[v[k]] + v[k] * v[k] * stepSq)) / (2 * q * stepSq - 2 * v[k] * stepSq);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const dx = q - v[k];
    d[q] = dx * dx * stepSq + f[v[k]];
  }
}

export function computeInteriorWallDistanceSq(
  solidGrid: Uint8Array,
  nx: number,
  ny: number,
  nz: number,
  voxelMm: number,
): Float32Array {
  const total = nx * ny * nz;
  const INF = 1e12;
  const distSq = new Float32Array(total);
  for (let i = 0; i < total; i++) distSq[i] = solidGrid[i] ? INF : 0;

  const maxDim = Math.max(nx, ny, nz);
  const f = new Float32Array(maxDim);
  const d = new Float32Array(maxDim);
  const v = new Int32Array(maxDim + 1);
  const z = new Float32Array(maxDim + 2);
  const stepSq = voxelMm * voxelMm;

  for (let iz = 0; iz < nz; iz++) {
    for (let iy = 0; iy < ny; iy++) {
      const base = nx * (iy + ny * iz);
      for (let ix = 0; ix < nx; ix++) f[ix] = distSq[base + ix];
      edt1d(f, d, nx, stepSq, v, z);
      for (let ix = 0; ix < nx; ix++) distSq[base + ix] = d[ix];
    }
  }
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < ny; iy++) f[iy] = distSq[ix + nx * (iy + ny * iz)];
      edt1d(f, d, ny, stepSq, v, z);
      for (let iy = 0; iy < ny; iy++) distSq[ix + nx * (iy + ny * iz)] = d[iy];
    }
  }
  for (let iy = 0; iy < ny; iy++) {
    for (let ix = 0; ix < nx; ix++) {
      for (let iz = 0; iz < nz; iz++) f[iz] = distSq[ix + nx * (iy + ny * iz)];
      edt1d(f, d, nz, stepSq, v, z);
      for (let iz = 0; iz < nz; iz++) distSq[ix + nx * (iy + ny * iz)] = d[iz];
    }
  }
  return distSq;
}
