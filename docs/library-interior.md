# Thư viện

Approved reference: `previews/library-concept-approved.png`. The entrance-adjacent cabinets face north into the room; their plain backs face the entrance facade. This is the original library at (-9, -5.5), distinct from the reading pavilion.

`src/lib/library-layout.ts` defines the renderer and collision plan in metres. Existing exterior size is 7.50 × 5.50 m. Walls are 0.20 m thick, leaving a 7.10 × 5.10 m clear room (36.21 m²). The centred south door is 1.20 m wide. Two 1.40 × 0.90 m reading tables each seat four. Five fitted bookcases line three walls. Both 2.15 × 0.60 m entrance cabinets have their usable fronts rotated north. The central table-to-table aisle measures 1.60 m. The measured plan is authoritative where the illustrative AI reference distorts scale.

`library-room.ts` builds real Three.js furniture and architecture, including book spines, shelf labels, table joinery, open pages and pencils, green chairs, desk lamps, plants, a globe, book returns and catalogue equipment. Furniture is instantiated on approach and hidden with the room on exit. Static batching preserves room visibility. Interior meshes use diffuse materials and local contact shadows instead of receiving outdoor tree/sun shadows. The former outdoor book kiosk has been removed and its door-obscuring tree relocated to the courtyard edge.

The 0.60 m cadet body clearance is used inside this compact room; the wider outdoor steering margin is retained elsewhere. Continuous segment checks and fine-grid navigation share this clearance. Library tests verify furniture bounds, overlaps, orientation, doorway and routes to every service aisle. The roof test includes the new library shell.

Validation captures are real game canvas renders, using an isolated local account fixture. The desktop overhead view is angled 65° down from horizontal; the separate 90° plan shows exact footprints. Entering and leaving were exercised through the game's normal route planner. Temporary camera capture hooks are removed from the shipping source.

Evidence: `previews/library-in-game-overhead.png` and `previews/library-in-game-plan.png`. Final browser pass verified `interior: THƯ VIỆN` at (-9, -5.5), `interior: outside` after leaving to (-9, -2), and the complete room at 390 × 844. All 205 tests, typecheck and lint passed. The visual verdict pass scored its four fixes resolved: clear entrance, local contact shading, cream floor and recognizable desk lamps. This verdict covers those four fixes. Existing DESIGN.md and its tokens remain the authority for this ordinary campus extension.
