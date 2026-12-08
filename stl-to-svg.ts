/**
 * Zero-dependency 3D STL triangle-plane cross-section slicer -> 1:1 physical millimeter SVG path builder.
 * Writes width="<w>mm" height="<h>mm" viewBox="0 0 <w> <h>" so LightBurn, Glowforge, Inkscape,
 * CorelDRAW, Illustrator, and Fusion import at exact 1:1 millimeter scale without 96-vs-72 DPI drift.
 */

export interface Tri3 {
  ax: number; ay: number; az: number;
  bx: number; by: number; bz: number;
  cx: number; cy: number; cz: number;
}

export interface Seg2 {
  x1: number; y1: number;
  x2: number; y2: number;
}

export function sliceTrianglesAtZ(tris: ReadonlyArray<Tri3>, zMm: number): Seg2[] {
  const plane = zMm + 1e-5;
  const segs: Seg2[] = [];
  for (const t of tris) {
    const d0 = t.az - plane;
    const d1 = t.bz - plane;
    const d2 = t.cz - plane;
    if ((d0 > 0 && d1 > 0 && d2 > 0) || (d0 < 0 && d1 < 0 && d2 < 0)) continue;
    const pts: Array<[number, number]> = [];
    const edges: Array<[number, number, number, number, number, number]> = [
      [t.ax, t.ay, t.bx, t.by, d0, d1],
      [t.bx, t.by, t.cx, t.cy, d1, d2],
      [t.cx, t.cy, t.ax, t.ay, d2, d0],
    ];
    for (const [ux, uy, vx, vy, du, dv] of edges) {
      if ((du >= 0 && dv < 0) || (du < 0 && dv >= 0)) {
        const a = du / (du - dv);
        pts.push([ux + a * (vx - ux), uy + a * (vy - uy)]);
      }
    }
    if (pts.length >= 2) {
      const dx = pts[1][0] - pts[0][0];
      const dy = pts[1][1] - pts[0][1];
      if (dx * dx + dy * dy > 1e-10) {
        segs.push({ x1: pts[0][0], y1: pts[0][1], x2: pts[1][0], y2: pts[1][1] });
      }
    }
  }
  return segs;
}
