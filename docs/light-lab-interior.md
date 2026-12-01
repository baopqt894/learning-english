# Nhà thực hành ánh sáng

Approved reference: `previews/light-lab-concept-approved.png`. The user approved construction with “theo quy trinhnf mà dựng đi” after reviewing the measured overhead concept. This is an ordinary extension of the established CampusQuest Three.js world, not a replacement interface or a new visual identity. PRODUCT.md and DESIGN.md remain unchanged.

`src/lib/light-lab-layout.ts` is the canonical model and collision plan. The existing building remains at (143, 1), 50 × 30 m between wall centre lines; 20 cm walls leave 49.8 × 29.8 m (1484.04 m²) before furniture. The centred south entrance remains 5.30 m nominal. The approved scale takes precedence over perspective distortions in the generated reference.

Sixteen 6.20 × 2.10 m optics benches occupy four columns and four rows, with 64 standing positions. Aisles are 3.20 m centrally, 2.20 m between the other columns, and 2.40 m between rows. The four apparatus families are shadow/transmission, lenses/focus, prisms/colour, and mirrors/reflection. Each bench has a perforated optical breadboard, measured brass rail, lamp box, sliding lens/mirror mount, adjustable screen, apparatus case, record sheet and end drawers. Upright apparatus is real geometry with consistent camera projection, including angled paper screens; no air beams or floating signage are used.

Four west-backed dark booths open east into the room. Their low-level floor and equipment remain visible through the removed roof; separate physical partition colliders allow players to enter through the opening. East preparation shelving and four instrument islands face their usable aisles. The islands separately hold colour/filter trays, lenses in fitted cases, mirror mounts and calibration rails; the four booths likewise carry different experiments. The north side has two 10 m demonstration stations, a 12 m instructor island, rear apparatus counter and three optics diagrams. South staging benches, two trolleys, inward-facing returns cabinets and corner storage hold fitted lens cases, filters and folded protective clothing. Three flush geometric floor signals preserve the room's learning identity without obstructing circulation.

The former light-lab tables, displays, fixtures, fittings, carts and project overlays are removed from the legacy exports. Optical bench and Prism table retain their existing lesson identities, now attached to the northwest and northeast demonstration stations. Their operating approaches are (126.5, -8.8) and (159.5, -8.8). Other workshop layouts and quizzes are unchanged.

Interiors use pale cream tiles, satin sage/teal cabinetry, wood edges, charcoal breadboards, brass fittings and transparent glass. Apparatus uses geometry and local contact shading; exterior sun/tree shadows do not fall through the cutaway roof. Furnishings instantiate on approach, and the building closes on departure.

## Direction contract and review scope

- THESIS: A furnished school optics laboratory that reads immediately through real optical apparatus and four disciplined teaching columns.
- OWN-WORLD: Extend the incumbent CampusQuest 3D world, using physical cream tiles, teal cabinetry, wood, brass, glass and charcoal optical tops; no raster room backdrop.
- STORY: Enter along the central aisle, discover four experiment families, approach the two preserved lessons, and use open dark booths and preparation aisles.
- FIRST VIEWPORT: A complete overhead room with sixteen equipped benches, four west booths, fitted east storage, north demonstrations and an unobstructed south doorway.
- FORM: A measured code-native scene built from the approved coordinates. This precisely specified extension does not run a new identity/concept seed or webpage plate-reproduction pipeline.

Quality bar: match the approved furniture count, footprint, alignment, usable facing, material families and equipment inventory at true building scale. Render every upright device with the real game camera, leave clear routes, and inspect the actual running room rather than substituting a generated illustration.

## Verification

Automated coverage checks the footprint, 16 benches, inward cabinet/booth orientations, non-overlapping furniture, all 64 standing positions, dark-booth access, support approaches and safe bidirectional routes through the door. It also checks that both named lessons share the visible demonstration footprints. Full suite: 212 tests passed; TypeScript and lint passed.

Real-game captures are `previews/light-lab-in-game-overhead.png` (65°) and `previews/light-lab-in-game-plan.png` (90°); a separate 390 × 844 mobile capture checks full-room framing. Browser checks use an isolated local test session, without writing to the user's account. The browser walked from (143, 17.1) into (143, 1), then to both demo approaches and opened “Bàn quang học” and “Bàn lăng kính” with E. It returned to the porch and verified the exterior restored, then re-entered at mobile size. These checks prove entry, exit and the two existing lesson dialogs; they do not claim every quiz branch was completed or certify real-device GPU performance. Temporary camera capture helpers are removed before delivery. The independent visual review requested three localized finish corrections: differentiated booth experiments, differentiated east-island inventories, and readable charcoal worktops. The correction batch preserves the measured layout, uses neutral material tint on the perforation map and adds no floor obstructions. After inspecting all three replacement captures, the reviewer scored all three requested corrections resolved and returned `ship` for that scoped verdict pass.
