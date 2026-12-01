# Bếp thực hành

Approved concept: `previews/kitchen-concept-approved.png`. This is an extension of the incumbent Three.js campus, using real model geometry rather than an image backdrop.

`src/lib/kitchen-layout.ts` defines the existing building at (137, -38), 48 × 29 m between wall centre lines. Walls are 20 cm thick, leaving 47.8 × 28.8 m of clear floor (1376.64 m²), before equipment. The nominal centred south entrance remains 5.30 m wide. No enlargement is included.

Twenty-four 5.40 × 2.20 m teaching islands stand in six columns and four rows. Each has four preparation positions (96 total), inset sink and tap, induction zones, covered cookware, four cutting boards, knives, ingredient bowls, measuring jug, cabinet drawers and useful colour variation. The central aisle is 2.50 m; the other column gaps 1.50 m; row aisles 2.30 m. The outer working aisles are 2.55 m. Shared bounds and island approaches drive the campus collision and fine-grid route planner.

The north side contains a 10 m demonstration island with a real 1.50 m instructor aisle behind it, three cold-storage units left, three baking units right, ingredient storage, and a teaching board. Both side preparation lines have integrated frame-supported shelving, sinks, mixers, jars and equipment. The south zone contains two staging benches and carts, handwashing and dishwashing lines, apron cabinets and draining racks. South-backed units face north into the room; their outer backs are plain. Ceiling equipment is removed with the cutaway roof.

The previous kitchen study tables, project benches, duplicate fixtures and supply positions are replaced by this plan. Bread oven and Soup station keep their existing quiz identities and are attached to the new oven and demonstration bench, with routes from the doorway. Other workshops retain their prior layouts. Position tests cover all 96 preparation approaches, support equipment and both interactive stations.

The new architecture and furnishings use cream tiles, olive glazing/cabinets, warm wood boards, brushed steel and local contact shading. Indoor props do not receive exterior sun/tree shadows through the cutaway roof. Furnishings instantiate on approach; the complete exterior closes on exit. Existing PRODUCT.md and DESIGN.md remain the visual authority for this ordinary game-world extension.

Real game captures: `previews/kitchen-in-game-overhead.png` (65° overhead) and `previews/kitchen-in-game-plan.png` (90°). A 390 × 844 capture also verifies full-room mobile framing. Independent visual review returned `ship` for geometry and visual finish; gameplay validation is checked separately. Temporary capture helpers are removed before delivery.

Validation: 209 tests passed with TypeScript and lint checks. The real-game browser pass entered at (137, -38) from the south porch and returned outside to (137, -22.4). A separate interaction pass walked to (152, -49.5) and opened “Lò nướng bánh” using E, then walked to (137, -47.2) and opened “Bếp súp” using E. This proves the preserved station dialogs open at the new equipment; it is not a claim that every quiz branch was completed in that browser pass.
