# almighty-stl-tools

Zero-dependency TypeScript/Node library powering [Almighty's free browser 3D printing tools](https://almighty.you/tools):

- **Parse & write binary and ASCII STL** (`parseStlTriangles`, `writeBinaryStl`)
- **Measure exact dimensions & signed volume** (`measureTriangles` in mm and cm³)
- **Resize, fix inch/metre units & seat on Z = 0** (`scaleAndCenterTriangles`)
- **Plane-split oversized STLs into two flat-capped printable halves** (`splitTrianglesByPlane`)
- **Repair broken meshes** (`repairStlTriangles`: vertex welding, degenerate/duplicate triangle removal, BFS normal-winding orientation, open-hole capping)
- **Generate flat or curved lithophane STLs from luminance grids** (`buildLithophaneTriangles`)

## Try online (zero upload, runs locally in your browser)

- [STL Splitter (cut oversized helmets & props for 220mm/256mm beds)](https://almighty.you/stl-splitter)
- [Online STL Mesh Repair (fix holes & inverted normals)](https://almighty.you/stl-repair)
- [STL Resizer & Unit Converter (inches to mm, metres to mm)](https://almighty.you/stl-resizer)
- [SVG to STL 3D Extruder (2D logos to printable STL with baseplate)](https://almighty.you/svg-to-stl)
- [Image to Lithophane STL Maker (flat & curved arcs)](https://almighty.you/image-to-lithophane)
- [3D Print Cost Calculator (FDM filament & SLA resin)](https://almighty.you/3d-print-cost-calculator)
- [STL Printability Checker](https://almighty.you/stl-printability-checker)
- [Cosplay Helmet & Armor STL Sizer](https://almighty.you/cosplay-stl-sizer)
- [All 115+ Free Browser 3D Tools (FBX, GLB, Blend, STEP, 3MF, VRM, Source MDL)](https://almighty.you/tools)

## Quick usage (Node 22+ with TypeScript)

```ts
import fs from "node:fs";
import {
  parseStlTriangles,
  repairStlTriangles,
  splitTrianglesByPlane,
  writeBinaryStl,
} from "./src/stl-ops.ts";

const raw = fs.readFileSync("helmet.stl");
const verts = parseStlTriangles(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));

// 1. Repair open holes, seams and inverted normals
const repaired = repairStlTriangles(verts, true);
console.log("Watertight:", repaired.watertightAfter, "Volume cm3:", repaired.bounds.volumeCm3.toFixed(1));

// 2. Split along X = 0 with closed flat cut-face caps
const split = splitTrianglesByPlane(repaired.verts, "x", 0, true);
fs.writeFileSync("helmet-part-a.stl", writeBinaryStl(split.partA));
fs.writeFileSync("helmet-part-b.stl", writeBinaryStl(split.partB));
```

## License

MIT

### Combine & Text-to-STL Tools
- `mergeStlParts(parts, centerResultOnBed)`: combine multiple binary or ASCII STL parts with per-part scaling, centering, and X/Y/Z offsets into one binary STL.
- Live browser tools: **[Merge STL Files](https://almighty.you/stl-merger)** and **[3D Text to STL Generator](https://almighty.you/text-to-stl)**.

## Free CC0 Calibration STL Models (Pure Parametric CAD)

- [Wall Thickness & Cosplay Foam Clearance Gauge (1-10 mm)](https://www.printables.com/model/1947810-wall-thickness-cosplay-foam-clearance-gauge-1-10-m) on Printables (CC0)
- [Cosplay Dowel & Peg Joint Clearance Test (6 mm Peg, +0.10 to +0.50 mm)](https://www.printables.com/model/1947836-cosplay-dowel-peg-joint-clearance-test-6-mm-peg-01) on Printables (CC0)

## More Free Zero-Upload Browser 3D Printing Tools

- [3D Print Scale Calculator & STL Rescaler](https://almighty.you/3d-print-scale-calculator) (28 mm, 32 mm, 75 mm, 1:6, 1:12, 1:35, HO, N, 1:1 cosplay)
- [Resin 3D Print Cost & Hollow Savings Calculator](https://almighty.you/resin-print-cost-calculator) (exact mL & hollow wall volume from STL surface area)
- [Cosplay Helmet & Armor STL Sizer](https://almighty.you/cosplay-stl-sizer)
- [3D Print Filament Weight & Cost Calculator](https://almighty.you/3d-print-cost-calculator)
- [All 100+ Free Browser 3D Tools](https://almighty.you/tools)
