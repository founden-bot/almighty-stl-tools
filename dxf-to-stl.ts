/**
 * Zero-dependency ASCII DXF bulge-arc & polygon-with-holes 2D->3D STL extruder helper.
 * MIT License - Almighty 3D File Tools (https://almighty.you/dxf-to-stl)
 */
export interface Pt2 { x: number; y: number; }

export function sampleDxfBulgeArc(p0: Pt2, p1: Pt2, bulge: number, steps = 12): Pt2[] {
  if (Math.abs(bulge) < 1e-6) return [p1];
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const chord = Math.hypot(dx, dy);
  if (chord < 1e-7) return [p1];
  const theta = 4 * Math.atan(bulge);
  const sinHalf = Math.sin(theta * 0.5);
  if (Math.abs(sinHalf) < 1e-7) return [p1];
  const radius = chord / (2 * Math.abs(sinHalf));
  const sagitta = Math.abs(bulge) * (chord * 0.5);
  const apothem = radius - sagitta;
  const mx = (p0.x + p1.x) * 0.5;
  const my = (p0.y + p1.y) * 0.5;
  const sign = (bulge >= 0 ? 1 : -1) * (Math.abs(theta) <= Math.PI ? 1 : -1);
  const cx = mx + (-dy / chord) * sign * apothem;
  const cy = my + (dx / chord) * sign * apothem;
  const a0 = Math.atan2(p0.y - cy, p0.x - cx);
  const count = Math.max(4, Math.min(36, Math.ceil((Math.abs(theta) / (Math.PI * 0.5)) * steps)));
  const out: Pt2[] = [];
  for (let i = 1; i <= count; i += 1) {
    const a = a0 + (theta * i) / count;
    out.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
  return out;
}

export function signedPolygonArea(poly: Pt2[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i += 1) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a * 0.5;
}
