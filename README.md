# almighty-stl-tools

Zero-dependency TypeScript/Node library powering [Almighty's free browser 3D printing tools](https://almighty.you/tools):

- **Parse & write binary and ASCII STL** (`parseStlTriangles`, `writeBinaryStl`)
- **Hollow solid STLs with exact 3D Euclidean wall thickness & resin drain holes** (`stl-hollowing.ts`)
- **Extrude 2D AutoCAD / Fusion / LightBurn ASCII DXF with bulge arcs & bolt holes to STL** (`dxf-to-stl.ts`)
- **Slice any 3D STL at an exact Z height into a 1:1 millimeter laser-cutter SVG** (`stl-to-svg.ts`)
- **Generate 3D-printable ISO/IEC 18004 Wi-Fi & URL QR code sign STLs** (`qr-matrix.ts`)
- **Measure exact dimensions & signed volume** (`measureTriangles` in mm and cm3)
- **Plane-split oversized STLs into two flat-capped printable halves** (`splitTrianglesByPlane`)
- **Repair broken meshes** (`repairStlTriangles`: vertex welding, BFS normal orientation, open-hole capping)
- **Generate flat or curved lithophane STLs from luminance grids** (`buildLithophaneTriangles`)

## Try online (zero upload, runs locally in your browser)

### Parametric 3D-Printable STL Generators (Watertight Binary STL, Zero Sign-Up)
- [Gridfinity Bin & Baseplate STL Generator (42 mm pitch, 6x2 mm magnet sockets, scoop & dividers)](https://almighty.you/gridfinity-bin-generator)
- [3D Involute Spur Gear STL Generator (ISO 53 single gears & meshing pairs, FDM backlash, NEMA 17 D-shaft)](https://almighty.you/3d-gear-stl-generator)
- [3D Funnel & Espresso Dosing Ring STL Generator (SLA resin vented funnel, 58mm/54mm portafilter, zero supports)](https://almighty.you/3d-funnel-stl-generator)
- [3D Electronics Project Box & Enclosure STL Generator (M3 heat-set inserts, snap-fit lid, ESP32/Arduino/Pi presets)](https://almighty.you/3d-enclosure-stl-generator)
- [IKEA Skadis & 1/4-inch Pegboard Hook STL Generator (J-hooks, L-hooks, tool rings, shelf brackets flat on Z=0)](https://almighty.you/3d-pegboard-hook-stl-generator)
- [3D Battery Holder STL Generator (AA, AAA, 18650, 21700, CR2032, 9V parametric organizer trays)](https://almighty.you/3d-battery-holder-stl-generator)
- [3D Cable Clip & Desk Edge Clamp STL Generator (USB-C, HDMI, power cords, 3M VHB adhesive mounts)](https://almighty.you/3d-cable-clip-stl-generator)
- [3D Name Plate & Desk Sign STL Generator (2-color Bambu AMS / M600 pause filament swap ready)](https://almighty.you/3d-name-plate-stl-generator)
- [3D Keychain & Luggage Tag STL Generator (2-color embossed text & keyring loop)](https://almighty.you/3d-keychain-stl-generator)
- [Miniature & Wargaming Base STL Generator (25-100 mm Round, Oval, Hex & Square + Flush Z=0 Magnet Bore)](https://almighty.you/miniature-base-stl-generator)
- [Cookie Cutter STL Generator (Sharp cutting edge + reinforced handle rim from any icon or text)](https://almighty.you/cookie-cutter-stl-generator)

### Mesh Editing, CAD Extrusion & Resin Prep
- [Hollow STL & Resin Drain Hole Generator (1.5-4.0 mm wall shell + trapped pocket auto-fill)](https://almighty.you/stl-hollowing)
- [Miniature & Wargaming Base STL Generator (25-100 mm Round, Oval, Hex & Square + Flush Z=0 Magnet Bore)](https://almighty.you/miniature-base-stl-generator)
- [Image to STL Converter (PNG/JPG logo, 4.5mm keychain, 3D bas-relief coin & cookie cutter)](https://almighty.you/image-to-stl)
- [Cookie Cutter & Polymer Clay Cutter STL Generator (0.45mm keen lip + matching dough press)](https://almighty.you/cookie-cutter-stl-generator)
- [DXF to STL 2D CAD Extruder (AutoCAD, Fusion, SolidWorks & LightBurn ASCII DXF)](https://almighty.you/dxf-to-stl)
- [QR Code & Wi-Fi Sign to 3D Printable STL Generator (M600 swap & Bambu AMS dual STL)](https://almighty.you/qr-code-to-stl)
- [STL to 1:1 Millimeter SVG Cross-Section Slicer (laser cutting & cosplay templates)](https://almighty.you/stl-to-svg)
- [STL Splitter (cut oversized helmets & props for 220mm/256mm beds)](https://almighty.you/stl-splitter)
- [Merge STL Files (combine multiple parts on one build plate)](https://almighty.you/stl-merger)
- [Online STL Mesh Repair (fix holes & inverted normals)](https://almighty.you/stl-repair)
- [STL Resizer & Unit Converter (inches to mm, metres to mm)](https://almighty.you/stl-resizer)
- [3D Text to STL Generator (custom keychains, signs & plaques)](https://almighty.you/text-to-stl)
- [SVG to STL 3D Extruder (2D logos to printable STL with baseplate)](https://almighty.you/svg-to-stl)
- [Image to Lithophane STL Maker (flat & curved arcs)](https://almighty.you/image-to-lithophane)
- [Online G-Code Viewer & Layer Inspector (Marlin, Klipper, Bambu, Prusa, OrcaSlicer)](https://almighty.you/gcode-viewer)

### 3D Printing Calculators & Calibration
- [3D Print Speed & Volumetric Flow Calculator (mm3/s to mm/s capsule math + Z magic numbers)](https://almighty.you/3d-print-speed-calculator)
- [3D Print Time & 0.4mm vs 0.6mm Nozzle Savings Calculator](https://almighty.you/3d-print-time-calculator)
- [3D Print Cost Calculator (FDM filament & SLA resin)](https://almighty.you/3d-print-cost-calculator)
- [Resin 3D Print Cost & Hollow Savings Calculator](https://almighty.you/resin-print-cost-calculator)
- [3D Print Scale Calculator & STL Rescaler (28mm, 32mm, 75mm, 1:6, 1:12, 1:35, HO, N)](https://almighty.you/3d-print-scale-calculator)
- [Filament Spool Remaining Calculator (tare weights for Bambu, Overture, Polymaker, SUNLU, eSUN, Prusament)](https://almighty.you/filament-spool-remaining-calculator)
- [3D Printer Calibration Calculator (Marlin M92 E-steps, Klipper rotation_distance, flow rate & shrinkage)](https://almighty.you/3d-printer-calibration-calculator)
- [STL Printability Checker](https://almighty.you/stl-printability-checker)
- [STL Volume & Weight Calculator](https://almighty.you/stl-volume-calculator)
- [Cosplay Helmet & Armor STL Sizer](https://almighty.you/cosplay-stl-sizer)
- [All 135+ Free Browser 3D Tools (FBX, GLB, Blend, STEP, 3MF, VRM, PBR, HDRI Cubemap)](https://almighty.you/tools)

## Free CC0 Calibration STL Models (Pure Parametric CAD)

- **32mm Flagstone Miniature Base With Flush Z=0 5x2mm Magnet Bore:** [Thangs](https://thangs.com/designer/almighty3d/3d-model/32mm%20Flagstone%20Base%20With%20Flush%205x2mm%20Magnet%20Bore-1675940)
- **MSLA Resin Hollow Wall Thickness (1.5-3.0mm) & Drain Hole (3-6mm) Gauge:** [Thangs](https://thangs.com/designer/almighty3d/3d-model/Resin%20Hollow%20Wall%20Thickness%20%26%20Drain%20Hole%20Gauge-1675942)
- **20mm Flow Rate & Extrusion Calibration Cube (0.80 mm 2-perimeter wall):** [Thangs](https://thangs.com/designer/almighty3d/3d-model/20mm%20Flow%20Rate%20%26%20Extrusion%20Calibration%20Cube-1675909)
- **M3 / M4 / M5 Bolt Hole & Thin-Wall Tolerance Gauge:** [Thangs](https://thangs.com/designer/almighty3d/3d-model/M3%2FM4%2FM5%20Bolt%20Hole%20%26%20Thin-Wall%20Tolerance%20Gauge-1675911)
- **Wall Thickness & Cosplay Foam Clearance Gauge (1-10 mm):** [Printables](https://www.printables.com/model/1947810-wall-thickness-cosplay-foam-clearance-gauge-1-10-m) | [Pinshape](https://pinshape.com/items/133341-wall-thickness-cosplay-foam-clearance-gauge-1-to-10-mm) | [Thangs](https://thangs.com/designer/almighty3d/3d-model/Wall%20Thickness%20%26%20Cosplay%20Foam%20Gauge%20%281-10%20mm%29-1675782)
- **Cosplay Dowel & Peg Joint Clearance Test (6 mm Peg, +0.10 to +0.50 mm):** [Printables](https://www.printables.com/model/1947836-cosplay-dowel-peg-joint-clearance-test-6-mm-peg-01) | [Pinshape](https://pinshape.com/items/133342-cosplay-dowel-peg-joint-clearance-test-6-mm-peg-010-to-050-mm) | [Thangs](https://thangs.com/designer/almighty3d/3d-model/Cosplay%206mm%20Dowel%20%26%20Peg%20Joint%20Clearance%20Test-1675789)
- **Metric Screw & Heat-Set Brass Insert Clearance Gauge (M2-M5):** [Printables](https://www.printables.com/model/1947867-metric-screw-and-heat-set-brass-insert-clearance-g) | [Pinshape](https://pinshape.com/items/133340-metric-screw-heat-set-brass-insert-clearance-gauge-m2-to-m5) | [Thangs](https://thangs.com/designer/almighty3d/3d-model/Metric%20Screw%20%26%20Insert%20Clearance%20Gauge%20%28M2%20to%20M5%29-1675777)

## License

MIT

### Parametric Gridfinity Bin & Baseplate STL Generator (`src/gridfinity.ts`)
- Live zero-upload browser tool: [Gridfinity Bin & Baseplate STL Generator](https://almighty.you/gridfinity-bin-generator)
- [3D Keychain & 2-Color Name Tag STL Generator](https://almighty.you/3d-keychain-stl-generator) - Custom 5-shape tags, raised 2-color rims, and exact Bambu AMS / M600 layer-swap readout.
- [Cookie Cutter & Clay Cutter STL Generator](https://almighty.you/cookie-cutter-stl-generator) - Stepped keen-edge walls and ergonomic handles exported as watertight STL.
- [Miniature & Wargaming Base STL Generator](https://almighty.you/miniature-base-stl-generator) - Round, oval, and square beveled bases with flush Z=0 magnet sockets.
- Reference engineering guide: [Gridfinity 42 mm Dimensions, 6x2 mm Magnet Clearances & High-Speed Slicer Settings](https://almighty.you/blog/gridfinity-bin-and-baseplate-sizes-magnet-holes-and-slicer-settings-guide)
- Generates T-junction-free, Euler-closed watertight binary STLs (`0` degenerate triangles, `0` unmatched half-edges) for `1x1` to `6x6` storage bins (`2U` to `12U`, X/Y dividers, curved screw finger scoops, `+4.4 mm` stacking lips, flush `Z = 0` `6x2 mm` magnet bores) and `1x1` to `7x7` ultralight or top-drop magnet drawer baseplates.
- [3D Spacer, Standoff & Bushing STL Generator (M2-M12 + Batch Plates)](https://almighty.you/3d-spacer-stl-generator)
- [Fusion 360 Alternative for Instant Browser STEP/STL & Parametric Parts](https://almighty.you/fusion-360-alternative)
- [Tinkercad Alternative (Zero-Login Browser STL Generators)](https://almighty.you/tinkercad-alternative)

### Ready-to-Slice CC0 Parametric Starter Packs (Live Browser Customizers + Printables / itch.io)
All packs below are CC0 Public Domain watertight binary STLs oriented flat on `Z = 0` with zero supports required:
- **14-STL 3D Printing Workshop Starter Kit (ZIP on itch.io):** [Download CC0 Workshop Starter Kit](https://almighty3d.itch.io/cc0-3d-printing-workshop-parametric-starter-kit-14-watertight-stls)
- **ISO 53 Involute Spur Gears & NEMA 17 Pinion:** [Customize Live](https://almighty.you/3d-gear-stl-generator) | [Printables CC0 Pack](https://www.printables.com/model/1948413-iso-involute-spur-gear-nema-17-pinion-pack-module)
- **SLA Resin Vented & 58mm Espresso Dosing Funnels:** [Customize Live](https://almighty.you/3d-funnel-stl-generator) | [Printables CC0 Pack](https://www.printables.com/model/1948428-sla-resin-bottle-vented-funnel-58mm-espresso-dosin)
- **IKEA Skadis 35mm J-Hook & 80mm Mini Shelf Bracket:** [Customize Live](https://almighty.you/3d-pegboard-hook-stl-generator) | [Printables CC0 Pack](https://www.printables.com/model/1948454-ikea-skadis-35mm-utility-j-hook-80mm-mini-shelf-br)
- **ESP32 M3 Heat-Set Brass Insert Enclosure + Flat Lid:** [Customize Live](https://almighty.you/3d-enclosure-stl-generator) | [Printables CC0 Pack](https://www.printables.com/model/1948470-esp32-electronics-enclosure-base-flat-m3-lid-pack)
- **AA (16-Cell) & 18650 (12-Cell) Battery Holder Trays:** [Customize Live](https://almighty.you/3d-battery-holder-stl-generator) | [Printables CC0 Pack](https://www.printables.com/model/1948501-aa-16-cell-18650-12-cell-battery-holder-pack-water)
- **USB-C Cable Clips & Desk-Edge Clamps:** [Customize Live](https://almighty.you/3d-cable-clip-stl-generator) | [Printables CC0 Pack](https://www.printables.com/model/1948531-usb-c-4-slot-cable-clip-25mm-desk-edge-clamp-pack)
- **M3 & M4 Metric Spacer & Flanged Standoff 4-Packs:** [Customize Live](https://almighty.you/3d-spacer-stl-generator) | [Printables CC0 Pack](https://www.printables.com/model/1948562-m3-10mm-m4-hex-flanged-spacer-standoff-4-pack-plat)
- **Standing 2-Color Desk Name Plates & Door Plaques:** [Customize Live](https://almighty.you/3d-name-plate-stl-generator)

## CAD Conversion Guide & CC0 Workshop Mega-Pack Vol. 2
- [Convert STEP (.stp) & IGES CAD to High-Res STL/3MF for Bambu, Prusa & OrcaSlicer](https://almighty.you/guides/convert-step-cad-to-stl-3mf-for-bambu-prusa-orca)
- [Download CC0 3D Printing Maker Workshop Pack Vol. 2 (18 Watertight STLs on itch.io)](https://almighty3d.itch.io/cc0-3d-printing-maker-workshop-pack-vol-2-18-watertight-stls)

## Look-First AI 3D Printing & Tabletop Miniature Makers

Need a custom sculpted print from a photo, a child's drawing, or a D&D character description without a monthly subscription? Inspect the finished 3D sculpt in your browser first and pay only if you keep it (no account, local currency, automatic full refund on pass):

- **Pet photo or child's drawing to printer-ready figure ($5, Bambu Lab / Prusa / Elegoo / Creality presets):** [almighty.you/first-3d-print](https://almighty.you/first-3d-print?utm_source=github&utm_medium=readme&utm_campaign=almighty_stl_tools)
- **Text or photo to watertight STL & 3MF ($3):** [almighty.you/ai-stl-generator](https://almighty.you/ai-stl-generator?utm_source=github&utm_medium=readme&utm_campaign=almighty_stl_tools)
- **Photo to 4-color Bambu/Prusa 3MF ($3):** [almighty.you/image-to-3mf](https://almighty.you/image-to-3mf?utm_source=github&utm_medium=readme&utm_campaign=almighty_stl_tools)
- **32mm tabletop miniature on a base ($5, 1 free redo):** [almighty.you/ai-miniature-maker](https://almighty.you/ai-miniature-maker?utm_source=github&utm_medium=readme&utm_campaign=almighty_stl_tools)
- **Printing a whole set?** Try [Photo to 3D ($2 see-it-first)](https://almighty.you/photo-to-3d-model?utm_source=github&utm_medium=readme&utm_campaign=almighty_stl_tools), [AI STL Generator ($3)](https://almighty.you/ai-stl-generator?utm_source=github&utm_medium=readme&utm_campaign=almighty_stl_tools), or one-time credit packs starting at [$5 for 3 models / $15 for 10 models (credits valid for 12 months)](https://almighty.you/pricing?utm_source=github&utm_medium=readme&utm_campaign=almighty_stl_tools#packs).


## Q1 2027 Commercial 3D Pipelines & Print-Ready Asset Packs

- **Commercial 3D Asset Packs & Free Watertight CC0 STLs:** https://almighty.you/3d-asset-packs?utm_source=github&utm_medium=repo&utm_campaign=stl_tools
- **ArchViz & CAD Local Converters (IFC / STEP / Rhino 3DM):** https://almighty.you/archviz-3d-models?utm_source=github&utm_medium=repo&utm_campaign=stl_tools
- **Studio Pro Plans ($29-$249/mo rollover) & One-Time Credit Packs ($15-$399):** https://almighty.you/studios?utm_source=github&utm_medium=repo&utm_campaign=stl_tools
## Commercial Game Distribution & Third-Party License Check

Before shipping an original AI-generated 3D character in a commercial Steam, itch.io, console, or browser game, you can verify the exact grant and third-party limits before paying:

- **Interactive Release Checker & Runnable Godot 4 CC0 Sample ZIP:** https://almighty.you/game-character-license?utm_source=github&utm_medium=repo&utm_campaign=game_character_license
- **Terms of Service §8 (Commercial Game Grant, rev 2026-12-31):** https://almighty.you/legal/terms#game-characters
- **Included starter animations:** 10 motions from Quaternius Universal Animation Libraries 1 & 2 (CC0 1.0, not Adobe Mixamo). Extra Mixamo clips keep Adobe's raw-file restrictions; paid VRM exports disable redistribution (package FBX or GLB in game builds).
