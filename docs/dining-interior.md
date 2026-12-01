# Nhà ăn học viên

Approved visual reference: `previews/dining-concept-approved.png`. The measured plan governs physical scale where the illustrative reference compresses furniture or shows fewer meal settings.

The existing building stays at (-29, 15), with 19 × 13 m between wall centre lines. Walls are 0.20 m thick, so usable clear dimensions are 18.80 × 12.80 m (240.64 m²), before furniture. The centred south entry retains its 2.60 m nominal opening, 2.42 m between posts. No building enlargement is included.

`src/lib/dining-layout.ts` supplies the same footprints to rendering and navigation. Twelve 2.80 × 0.90 m tables form four columns and three rows, with two benches and six places per table: 24 benches, 72 places. A table-plus-benches footprint is 2.80 × 1.95 m. The centre aisle is 2.60 m; the two other column aisles are 1.40 m and row aisles are 1.05 m.

The north-wall service line joins trays, food counter and refrigerator flush to the wall. The west-backed three-tap wash station faces east; the east-backed water station faces west. Front cabinets, returns and dish trolley face north into the room. The north-east kitchen service door remains closed. Service and bench approaches are checked through the real fine-grid campus pathfinder.

`dining-room.ts` builds measured architecture and lazily furnished real geometry. Rounded wooden tops and slatted benches have painted steel frames, braces, feet and local contact shading. Meals include compartment trays, hollow enamel bowls/cups, chopsticks, napkins and some prepared meals. Service details include inset sink bowls and taps, soap/towels, food wells, rice/fish/greens, low glass guard, covered pots, tea urn, fridge gaskets/handles/vents, drinking-water equipment, and a wheeled returns trolley. Pale cream floor tiles and olive wall glazing retain the campus palette. Interior surfaces use local contact shading without receiving outdoor tree/sun shadows.

Existing PRODUCT.md and DESIGN.md remain the authority for this ordinary game-world extension. Capture helpers used for validation are temporary and removed from shipping source. The captures are real local game canvas renders using an isolated test account, not generated concept images.

Evidence: `previews/dining-in-game-overhead.png` (65° overhead) and `previews/dining-in-game-plan.png` (90°). Browser validation confirmed `interior: NHÀ ĂN HỌC VIÊN` at (-29, 15), then `interior: outside` after leaving to (-29, 22.5), and full-room framing at 390 × 844. All 206 tests passed. TypeScript and lint passed. Independent visual review returned `ship` for this game-room extension, preserving the measured plan and visible food wells.
