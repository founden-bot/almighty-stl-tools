# almighty-stl-tools

Zero-dependency TypeScript/Node library powering [Almighty's free browser 3D printing tools](https://almighty.you/tools):

- **Parse & write binary and ASCII STL** (`parseStlTriangles`, `writeBinaryStl`)
- **Measure exact dimensions & signed volume** (`measureTriangles` in mm and cm³)
- **Resize, fix inch/metre units & seat on Z = 0** (`scaleAndCenterTriangles`)
- **Plane-split oversized STLs into two flat-capped printable halves** (`splitTrianglesByPlane`)
- **Merge multiple STLs with per-part scaling and offsets** (`mergeStlParts`)
- **Repair broken meshes** (`repairStlTriangles`: vertex welding, degenerate/duplicate triangle removal, BFS normal-winding orientation, open-hole capping)
- **Generate flat or curved lithophane STLs from luminance grids** (`buildLithophaneTriangles`)

## Try online (zero upload, runs locally in your browser)

### Mesh Editing & Generation
- [STL Splitter (cut oversized helmets & props for 220mm/256mm beds)](https://almighty.you/stl-splitter)
- [Merge STL Files (combine multiple parts on one build plate)](https://almighty.you/stl-merger)
- [Online STL Mesh Repair (fix holes & inverted normals)](https://almighty.you/stl-repair)
- [STL Resizer & Unit Converter (inches to mm, metres to mm)](https://almighty.you/stl-resizer)
- [3D Text to STL Generator (custom keychains, signs & plaques)](https://almighty.you/text-to-stl)
- [SVG to STL 3D Extruder (2D logos to printable STL with baseplate)](https://almighty.you/svg-to-stl)
- [Image to Lithophane STL Maker (flat & curved arcs)](https://almighty.you/image-to-lithophane)
- [Online G-Code Viewer & Layer Inspector (Marlin, Klipper, Bambu, Prusa, OrcaSlicer)](https://almighty.you/gcode-viewer)

### 3D Printing Calculators & Calibration
- [3D Print Cost Calculator (FDM filament & SLA resin)](https://almighty.you/3d-print-cost-calculator)
- [Resin 3D Print Cost & Hollow Savings Calculator](https://almighty.you/resin-print-cost-calculator)
- [3D Print Scale Calculator & STL Rescaler (28mm, 32mm, 75mm, 1:6, 1:12, 1:35, HO, N)](https://almighty.you/3d-print-scale-calculator)
- [Filament Spool Remaining Calculator (tare weights for Bambu, Overture, Polymaker, eSUN, Prusament)](https://almighty.you/filament-spool-remaining-calculator)
- [3D Printer Calibration Calculator (Marlin M92 E-steps, Klipper rotation_distance, flow rate & shrinkage)](https://almighty.you/3d-printer-calibration-calculator)
- [STL Printability Checker](https://almighty.you/stl-printability-checker)
- [STL Volume & Weight Calculator](https://almighty.you/stl-volume-calculator)
- [Cosplay Helmet & Armor STL Sizer](https://almighty.you/cosplay-stl-sizer)
- [All 125+ Free Browser 3D Tools (FBX, GLB, Blend, STEP, 3MF, VRM, Source MDL)](https://almighty.you/tools)

## Workflow Guides

- [3D Printing Filament Cost, Spool Tracking & Calibration Guide](https://almighty.you/blog/3d-printing-filament-cost-spool-tracking-and-calibration-guide)
- [Resin 3D Printing Miniatures: Scale, Hollowing & Cost Guide](https://almighty.you/blog/resin-3d-printing-miniatures-scale-hollowing-and-cost-guide)
- [STEP, 3MF & CAD to STL 3D Printing Workflow Guide](https://almighty.you/blog/step-3mf-and-cad-to-stl-3d-printing-workflow-and-scanner-guide)
- [Best 3D Printers & Filament for Cosplay Helmets and Props](https://almighty.you/blog/best-3d-printers-and-filament-for-cosplay-helmets-and-props)

## Free CC0 Calibration STL Models (Pure Parametric CAD)

- **Wall Thickness & Cosplay Foam Clearance Gauge (1-10 mm):** [Printables](https://www.printables.com/model/1947810-wall-thickness-cosplay-foam-clearance-gauge-1-10-m) | [Pinshape](https://pinshape.com/items/133341-wall-thickness-cosplay-foam-clearance-gauge-1-to-10-mm) | [Thangs](https://thangs.com/designer/almighty3d/3d-model/Wall%20Thickness%20%26%20Cosplay%20Foam%20Gauge%20%281-10%20mm%29-1675782)
- **Cosplay Dowel & Peg Joint Clearance Test (6 mm Peg, +0.10 to +0.50 mm):** [Printables](https://www.printables.com/model/1947836-cosplay-dowel-peg-joint-clearance-test-6-mm-peg-01) | [Pinshape](https://pinshape.com/items/133342-cosplay-dowel-peg-joint-clearance-test-6-mm-peg-010-to-050-mm) | [Thangs](https://thangs.com/designer/almighty3d/3d-model/Cosplay%206mm%20Dowel%20%26%20Peg%20Joint%20Clearance%20Test-1675789)
- **Metric Screw & Heat-Set Brass Insert Clearance Gauge (M2-M5):** [Printables](https://www.printables.com/model/1947867-metric-screw-and-heat-set-brass-insert-clearance-g) | [Pinshape](https://pinshape.com/items/133340-metric-screw-heat-set-brass-insert-clearance-gauge-m2-to-m5) | [Thangs](https://thangs.com/designer/almighty3d/3d-model/Metric%20Screw%20%26%20Insert%20Clearance%20Gauge%20%28M2%20to%20M5%29-1675777)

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
