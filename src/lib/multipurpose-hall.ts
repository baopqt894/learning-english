import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { addCampusRoofs } from './campus-roofs';
import { createCampusSurfaces, seededRandom, worldAlignedUV } from './campus-surfaces';
import {
  BADMINTON_COURT, HALL_CANOPY, HALL_COLUMNS, HALL_COURTS, HALL_DEPTH, HALL_ENTRY_WIDTH,
  HALL_EXIT_WIDTH, HALL_EXITS, HALL_FACADE_RUNS, HALL_FIXTURES, HALL_FLOOR, HALL_RIDGE_HEIGHT,
  HALL_RAMP, HALL_STAIR, HALL_WALL, HALL_WARMUP, HALL_WIDTH, MULTIPURPOSE_HALL, hallSideRuns,
} from './multipurpose-hall-layout';

type Vector = [number, number, number];
type Fixture = { x: number; z: number; w: number; d: number };

function texture(w: number, h: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export function createMultipurposeHall(finish: ReturnType<typeof createCampusSurfaces>) {
  const hall = MULTIPURPOSE_HALL;
  const shell = new THREE.Group(), interior = new THREE.Group();
  shell.name = 'Multipurpose hall exterior';
  interior.name = 'Multipurpose hall interior';
  interior.visible = false;
  for (const group of [shell, interior]) group.position.set(hall.x, 0, hall.z);

  const material = (color: number, roughness = .82, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const plaster = finish('stucco', 0xe7d9bc);
  const lime = material(0xeee0c6);
  const brick = material(0xdabb9f);
  brick.map = texture(256, 256, ctx => {
    ctx.fillStyle = '#a8816c';
    ctx.fillRect(0, 0, 256, 256);
    const rng = seededRandom(356);
    for (let row = 0; row < 8; row++) {
      for (let col = -1; col < 4; col++) {
        const t = 130 + Math.floor(rng() * 39);
        ctx.fillStyle = `rgb(${t}, ${Math.floor(t * .67)}, ${Math.floor(t * .53)})`;
        ctx.fillRect(col * 86 + row % 2 * 43 + 1.5, row * 32 + 1.5, 83, 29);
      }
    }
  });
  brick.map.wrapS = brick.map.wrapT = THREE.RepeatWrapping;
  const grain = texture(192, 384, ctx => {
    ctx.fillStyle = '#d7b184';
    ctx.fillRect(0, 0, 192, 384);
    const rng = seededRandom(4235);
    for (let i = 0; i < 410; i++) {
      const x = rng() * 192, bend = (rng() - .5) * 22;
      ctx.strokeStyle = i % 3 ? 'rgba(103,60,33,.15)' : 'rgba(255,232,183,.37)';
      ctx.lineWidth = .25 + rng() * 1.3;
      ctx.beginPath();
      ctx.moveTo(x, -1);
      ctx.bezierCurveTo(x + bend, 130, x - bend, 265, x, 386);
      ctx.stroke();
    }
  });
  const oak = material(0xf3d3a5), darkOak = material(0xa77a50), honey = material(0xd4a06c);
  for (const wood of [oak, darkOak, honey]) wood.map = grain;
  const steel = material(0x3c5850, .52, .12), dark = material(0x263b37, .59);
  const rubber = material(0x3c4944), black = material(0x283132);
  const brass = material(0xc3a066, .41, .34), chrome = material(0xb6c4c1, .33, .43);
  const fabric = material(0x65907f), rust = material(0x9c6348);
  const cream = material(0xf0e1c2), paper = material(0xf5e8ce), painted = material(0xe5d9b7);
  const daylightGlass = material(0x557a76, .29, .12);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xc9e3d9, transparent: true, opacity: .23, depthWrite: false,
    roughness: .18, clearcoat: .8, side: THREE.DoubleSide,
  });
  const glow = new THREE.MeshStandardMaterial({
    color: 0xffe8bd, emissive: 0xffc778, emissiveIntensity: 1.15,
  });
  const terrazzo = material(0xf2e1c6);
  terrazzo.map = texture(256, 256, ctx => {
    ctx.fillStyle = '#baa890'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#e5d6bf'; ctx.fillRect(1, 1, 254, 254);
    const rng = seededRandom(164);
    for (let i = 0; i < 2300; i++) {
      ctx.fillStyle = ['#c1a98e', '#f9efdd', '#cbc0aa'][i % 3];
      ctx.globalAlpha = .22 + rng() * .40;
      ctx.fillRect(2 + rng() * 252, 2 + rng() * 252, .35 + rng() * 1.6, .4 + rng() * 1.2);
    }
  });
  terrazzo.map.wrapS = terrazzo.map.wrapT = THREE.RepeatWrapping;
  const apron = material(0x779b87), runOff = material(0x92b29c), courtSurface = material(0x375e58);
  const stipple = texture(128, 128, ctx => {
    const rng = seededRandom(2581);
    const data = ctx.createImageData(128, 128);
    for (let i = 0; i < data.data.length; i += 4) {
      data.data[i] = data.data[i + 1] = data.data[i + 2] = 224 + Math.floor(rng() * 31);
      data.data[i + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
  });
  stipple.wrapS = stipple.wrapT = THREE.RepeatWrapping;
  for (const surface of [apron, runOff, courtSurface]) surface.map = stipple;
  const linePaint = material(0xf3edcf);
  const dashedPaint = material(0xb2aa84);

  type Batch = { group: THREE.Group; surface: THREE.Material; shadow: boolean; parts: THREE.BufferGeometry[] };
  const batches = new Map<string, Batch>();
  let group = shell;
  function add(geometry: THREE.BufferGeometry, surface: THREE.Material, shadow = true) {
    if (geometry.index) {
      const indexed = geometry;
      geometry = indexed.toNonIndexed();
      indexed.dispose();
    }
    const key = `${group.id}/${surface.id}/${shadow}`;
    const batch = batches.get(key) ?? { group, surface, shadow, parts: [] };
    batch.parts.push(geometry);
    batches.set(key, batch);
  }
  function box(w: number, h: number, d: number, x: number, y: number, z: number, surface: THREE.Material, radius = 0, shadow = true) {
    const geometry = radius ? new RoundedBoxGeometry(w, h, d, 2, radius) : new THREE.BoxGeometry(w, h, d);
    if (surface === plaster || surface === terrazzo || surface === apron || surface === runOff || surface === courtSurface || surface === brick) {
      worldAlignedUV(geometry, new THREE.Vector3(x, y, z), surface === brick ? 1.25 : 1);
    }
    add(geometry.translate(x, y, z), surface, shadow);
  }
  function fixture(f: Fixture, h: number, y: number, surface: THREE.Material, radius = 0) {
    box(f.w, h, f.d, f.x, y, f.z, surface, radius);
  }
  function rod(a: Vector, b: Vector, radius: number, surface: THREE.Material, topRadius = radius) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const axis = end.clone().sub(start);
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.clone().normalize());
    const transform = new THREE.Matrix4().compose(start.lerp(end, .5), rotation, new THREE.Vector3(1, 1, 1));
    add(new THREE.CylinderGeometry(topRadius, radius, axis.length(), 9).applyMatrix4(transform), surface);
  }
  function oval(x: number, y: number, z: number, rx: number, ry: number, rz: number, surface: THREE.Material) {
    add(new THREE.SphereGeometry(1, 10, 7).scale(rx, ry, rz).translate(x, y, z), surface);
  }
  function label(text: string, w: number, h: number, x: number, y: number, z: number, turn = 0, bg = '#314b43', fg = '#f7edd1') {
    const map = texture(512, 96, ctx => {
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 96);
      ctx.fillStyle = fg; ctx.font = '700 51px "Arial", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, 256, 50, 470);
    });
    const face = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
    add(new THREE.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z), face, false);
  }
  function window(w: number, h: number, x: number, y: number, z: number, side = 0) {
    const local = (ww: number, hh: number, dd: number, xx: number, yy: number, material: THREE.Material) => {
      if (side) box(dd, hh, ww, x, y + yy, z + xx, material);
      else box(ww, hh, dd, x + xx, y + yy, z, material);
    };
    local(w, h, .045, 0, 0, daylightGlass);
    for (const s of [-1, 1]) {
      local(w + .13, .115, .15, 0, s * h / 2, steel);
      local(.13, h, .15, s * w / 2, 0, steel);
    }
    for (const pos of [-w / 4, 0, w / 4]) local(.062, h, .13, pos, 0, steel);
    local(w, .060, .13, 0, -.19 * h, steel);
    local(w + .27, .074, .32, 0, -h / 2 - .07, lime);
  }

  const floor = HALL_FLOOR, hx = HALL_WIDTH / 2, hz = HALL_DEPTH / 2;
  const wallX = hx + HALL_WALL / 2, wallZ = hz + HALL_WALL / 2;
  const eave = floor + hall.h + .22, ridge = floor + HALL_RIDGE_HEIGHT;
  const rise = ridge - eave;
  const doorTop = floor + 3.45;

  // Doorways are laid out by the same intervals as the collision map.
  for (const [a, b] of HALL_FACADE_RUNS) {
    box(b - a, eave - floor, HALL_WALL, (a + b) / 2, (floor + eave) / 2, wallZ, plaster);
    box(b - a, .70, .265, (a + b) / 2, floor + .35, wallZ, brick);
  }
  box(HALL_ENTRY_WIDTH, eave - doorTop, HALL_WALL, 0, (doorTop + eave) / 2, wallZ, plaster);
  for (const x of [-12.6, -7.66, 7.66, 12.6]) window(x * x > 100 ? 3.65 : 4.05, 2.30, x, floor + 2.36, wallZ + .145);
  for (const x of [-12.65, -7.59, -2.53, 2.53, 7.59, 12.65]) window(3.34, 2.1, x, floor + 6.64, wallZ + .14);
  window(HALL_ENTRY_WIDTH - .06, .51, 0, floor + 3.15, wallZ + .12);
  for (const side of [-1, 1]) {
    const leafX = side * (HALL_ENTRY_WIDTH / 2 + .61);
    box(1.04, 2.67, .065, leafX, floor + 1.37, wallZ + .19, daylightGlass);
    for (const end of [-1, 1]) {
      box(.103, 2.79, .15, leafX + end * .54, floor + 1.37, wallZ + .23, oak);
      box(1.14, .106, .16, leafX, floor + 1.37 + end * 1.35, wallZ + .23, oak);
    }
    rod([leafX - side * .33, floor + .95, wallZ + .33], [leafX - side * .33, floor + 1.36, wallZ + .33], .035, brass);
  }
  box(HALL_ENTRY_WIDTH, .13, .23, 0, floor + 2.87, wallZ + .13, steel);
  box(hall.w, eave - floor, HALL_WALL, 0, (floor + eave) / 2, -wallZ, plaster);
  box(hall.w, .70, .265, 0, floor + .35, -wallZ, brick);
  for (const x of [-12, -6, 0, 6, 12]) window(4.92, 1.55, x, floor + 7.34, -wallZ - .135);

  for (const [side, door] of [[-1, HALL_EXITS.west], [1, HALL_EXITS.east]]) {
    for (const [a, b] of hallSideRuns(door)) {
      box(HALL_WALL, eave - floor, b - a, side * wallX, (floor + eave) / 2, (a + b) / 2, plaster);
      box(.265, .70, b - a, side * wallX, floor + .35, (a + b) / 2, brick);
    }
    const sideTop = floor + 2.93;
    box(HALL_WALL, eave - sideTop, HALL_EXIT_WIDTH, side * wallX, (sideTop + eave) / 2, door, plaster);
    window(HALL_EXIT_WIDTH - .06, .43, side * (wallX + .115), floor + 2.68, door, side);
    for (const end of [-1, 1]) {
      const z = door + end * (HALL_EXIT_WIDTH / 2 + .48);
      box(.094, 2.38, .81, side * (wallX + .13), floor + 1.22, z, daylightGlass);
      box(.11, 2.49, .081, side * (wallX + .14), floor + 1.22, z - end * .43, steel);
      box(.115, .076, .86, side * (wallX + .15), floor + .069, z, steel);
      box(.115, .076, .86, side * (wallX + .15), floor + 2.44, z, steel);
    }
    box(.17, .18, 2.78, side * (wallX + .135), floor + 3.24, door, steel);
    for (const z of [-11.1, -6.7, -2.23, 2.23, 6.7, 11.1]) {
      const lowWindow = Math.abs(z - door) > 2.67;
      if (lowWindow) window(3.4, 2.79, side * (wallX + .13), floor + 2.83, z, side);
      window(3.42, 1.48, side * (wallX + .13), floor + 6.92, z, side);
      for (let blade = 0; blade < 6; blade++)
        box(.15, .083, 3.26, side * (wallX + .245), floor + 6.31 + blade * .234, z, darkOak);
    }
    for (const z of [-13.2, -8.9, -4.45, 0, 4.45, 8.9, 13.2]) {
      if (Math.abs(z - door) < 1.48) continue;
      box(.30, eave - floor, .205, side * (wallX + .105), (floor + eave) / 2, z, steel);
      box(.39, .30, .31, side * (wallX + .11), floor + .16, z, lime);
    }
    rod([side * (wallX + .38), eave + .055, -wallZ - .36], [side * (wallX + .38), eave + .055, wallZ + .37], .14, steel);
    for (const z of [-wallZ + .28, wallZ - .25]) {
      rod([side * (wallX + .38), floor + .19, z], [side * (wallX + .38), eave + .04, z], .076, steel);
      for (const y of [1.15, 4.1, 7.15]) box(.23, .065, .18, side * (wallX + .30), y, z, chrome);
    }
  }
  const gable = new THREE.Shape();
  gable.moveTo(-wallX, 0); gable.lineTo(0, rise); gable.lineTo(wallX, 0); gable.closePath();
  for (const side of [-1, 1]) {
    const z = side * wallZ;
    add(new THREE.ShapeGeometry(gable).translate(0, eave, z), new THREE.MeshStandardMaterial({
      color: 0x5f837e, roughness: .42, side: THREE.DoubleSide,
    }));
    box(hall.w + .22, .20, .30, 0, eave, z + side * .13, steel);
    for (const x of [-12, -8, -4, 0, 4, 8, 12]) {
      const clearance = rise * (1 - Math.abs(x) / wallX);
      box(.15, clearance, .19, x, eave + clearance / 2, z + side * .16, steel);
    }
    for (const slope of [-1, 1]) {
      rod([slope * (wallX + .60), eave - .10, z + side * .24], [0, ridge + .083, z + side * .24], .125, steel);
      rod([0, eave + .08, z + side * .24], [slope * 8, eave + rise * .49, z + side * .24], .099, steel);
    }
  }
  const roof = new THREE.Group();
  roof.rotation.y = Math.PI / 2;
  shell.add(roof);
  addCampusRoofs(roof, [{ x: 0, y: eave - .12, z: 0, width: hall.d + 1.25,
    run: hall.w / 2 + .69, rise: rise + .12, color: hall.roof, metal: true }], steel);
  rod([0, ridge + .10, -hall.d / 2 - .65], [0, ridge + .10, hall.d / 2 + .65], .114, steel);

  const front = hall.d / 2, canopy = HALL_CANOPY;
  box(canopy.width, .30, canopy.depth, 0, canopy.height + .18, front + canopy.depth / 2, steel);
  box(canopy.width - .10, .50, .17, 0, canopy.height - .13, front + canopy.depth - .075, honey);
  for (let i = 0; i < 102; i++) {
    const x = -.5 * canopy.width + .095 + i * (canopy.width - .19) / 101;
    box(.023, .45, .028, x, canopy.height - .13, front + canopy.depth + .018, darkOak);
  }
  for (const col of HALL_COLUMNS) {
    fixture(col, canopy.height - .38, (canopy.height - .38) / 2 + .17, steel);
    fixture(col, .21, .18, lime);
    box(.47, .13, .47, col.x, canopy.height - .23, col.z, dark);
  }
  for (const x of [-4.95, -2.34, 0, 2.34, 4.95])
    box(.26, .036, .26, x, canopy.height - .012, front + 1.35, glow, .02, false);
  label(hall.name, 5.7, .60, 0, canopy.height - .10, front + canopy.depth + .04, 0, '#89714c');
  for (const x of [-5.95, 5.95]) {
    box(.16, .42, .19, x, floor + 2.47, wallZ + .25, steel, .02);
    box(.10, .32, .05, x, floor + 2.47, wallZ + .36, glow, .021);
  }
  box(canopy.width, floor, 2.65, 0, floor / 2, front + 1.325, terrazzo);
  box(HALL_ENTRY_WIDTH, .12, 1.14, 0, .06, front + 3.14, lime);
  const ramp = new THREE.BoxGeometry(HALL_RAMP.w, .14, HALL_RAMP.d).rotateX(.102).translate(HALL_RAMP.x, .135, HALL_RAMP.z);
  add(ramp, terrazzo);
  for (const x of [HALL_RAMP.x - HALL_RAMP.w / 2, HALL_RAMP.x + HALL_RAMP.w / 2]) {
    for (const [i, z] of [front + 2.63, front + 3.76, front + 4.82].entries()) {
      const y = .24 - i * .094;
      rod([x, y, z], [x, y + .79, z], .032, chrome);
    }
    rod([x, 1.03, front + 2.55], [x, .842, front + 4.9], .037, chrome);
  }

  group = interior;
  box(hall.w, .074, hall.d, 0, floor - .037, 0, terrazzo, 0, false);
  box(HALL_WIDTH, 4.26, HALL_WALL, 0, floor + 2.13, -wallZ, plaster);
  box(HALL_WIDTH, .24, .28, 0, floor + 4.24, -wallZ, lime);
  box(HALL_WIDTH, .32, .045, 0, floor + .16, -hz + .023, steel);
  for (const x of [-12.65, -7.59, -2.53, 2.53, 7.59, 12.65])
    window(3.66, 1.10, x, floor + 3.35, -hz + .07);
  for (const [side, door] of [[-1, HALL_EXITS.west], [1, HALL_EXITS.east]]) {
    for (const [a, b] of hallSideRuns(door)) {
      box(HALL_WALL, 1.12, b - a, side * wallX, floor + .56, (a + b) / 2, plaster);
      box(.24, .094, b - a, side * wallX, floor + 1.12, (a + b) / 2, lime);
      box(.043, .34, b - a - .06, side * (hx - .022), floor + .17, (a + b) / 2, steel);
    }
    for (const offset of [-1, 1])
      box(.18, 2.19, .14, side * wallX, floor + 1.09, door + offset * (HALL_EXIT_WIDTH / 2 + .065), steel);
    box(.23, .12, HALL_EXIT_WIDTH + .19, side * wallX, floor + 2.24, door, steel);
    box(.56, .14, HALL_EXIT_WIDTH, side * (hx + .30), .13, door, terrazzo);
    label('LỐI RA', .61, .18, side * (hx - .045), floor + 2.50, door, -side * Math.PI / 2);
  }
  for (const [a, b] of HALL_FACADE_RUNS) {
    box(b - a, .68, HALL_WALL, (a + b) / 2, floor + .34, wallZ, plaster);
    box(b - a, .090, .25, (a + b) / 2, floor + .68, wallZ, lime);
  }
  for (const x of [-HALL_ENTRY_WIDTH / 2 - .06, HALL_ENTRY_WIDTH / 2 + .06]) {
    box(.26, 2.62, .25, x, floor + 1.31, wallZ, honey);
    box(.28, .14, .30, x, floor + 2.60, wallZ, steel);
  }
  box(HALL_ENTRY_WIDTH, .14, 1.02, 0, floor - .075, front + .42, terrazzo);
  box(5.05, .012, 3.90, 0, floor + .006, 11.84, material(0xb4a280), .004, false);

  // Only the 40 mm declarations below are lines of play. The rest is level run-off.
  const lineY = floor + .023;
  box(20.80, .014, 19.50, 0, floor + .007, 0, apron, 0, false);
  box(17.70, .014, 17.20, 0, floor + .013, 0, runOff, 0, false);
  const rules = BADMINTON_COURT;
  const halfLength = rules.length / 2, halfWidth = rules.doublesWidth / 2, stroke = rules.lineWidth;
  const meshMap = texture(512, 64, ctx => {
    ctx.strokeStyle = '#3c4b48'; ctx.lineWidth = 1.1;
    for (let x = 0; x < 512; x += 4) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 64); ctx.stroke(); }
    for (let y = 0; y < 64; y += 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
  });
  const netMaterial = new THREE.MeshStandardMaterial({
    map: meshMap, transparent: true, alphaTest: .18, depthWrite: false, side: THREE.DoubleSide,
    color: 0x7b8b81, roughness: .92,
  });
  const tape = new THREE.MeshStandardMaterial({ color: 0xf2e8ce, side: THREE.DoubleSide });
  const netCord = new THREE.MeshBasicMaterial({ color: 0xf4e8cc });
  const playingFloor = floor + .024;
  for (const court of HALL_COURTS) {
    fixture({ ...court, w: rules.length, d: rules.doublesWidth }, .016, floor + .016, courtSurface);
    const line = (w: number, d: number, x: number, z: number) =>
      box(w, .006, d, court.x + x, lineY + .004, court.z + z, linePaint, 0, false);
    for (const side of [-1, 1]) {
      line(rules.length, stroke, 0, side * (halfWidth - stroke / 2));
      line(rules.length, stroke, 0, side * (rules.singlesWidth / 2 - stroke / 2));
      line(stroke, rules.doublesWidth - 2 * stroke, side * (halfLength - stroke / 2), 0);
      line(stroke, rules.doublesWidth - 2 * stroke, side * (halfLength - rules.longServiceOffset - stroke / 2), 0);
      line(stroke, rules.doublesWidth - 2 * stroke, side * (rules.shortService + stroke / 2), 0);
      line(halfLength - rules.shortService - stroke, stroke, side * (halfLength + rules.shortService) / 2, 0);
      const z = court.z + side * halfWidth;
      box(.23, .035, .11, court.x, playingFloor + .018, z, steel, .008);
      rod([court.x, playingFloor, z], [court.x, playingFloor + rules.postHeight, z], .038, steel);
      oval(court.x, playingFloor + rules.postHeight, z, .048, .032, .048, chrome);
    }
    function ribbon(height: number, surface: THREE.Material) {
      const geo = new THREE.PlaneGeometry(rules.doublesWidth, height, 24, 1);
      const vertices = geo.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        const u = vertices.getX(i), sag = rules.centreHeight + (rules.postHeight - rules.centreHeight) * (u / halfWidth) ** 2;
        vertices.setXYZ(i, court.x, playingFloor + sag - height / 2 + vertices.getY(i), court.z + u);
      }
      geo.computeVertexNormals();
      add(geo, surface, false);
    }
    ribbon(rules.meshDepth, netMaterial);
    ribbon(rules.tapeWidth, tape);
    // The folded tape wraps the cord. Its top face stays visible in an overhead camera.
    const netTop = (z: number) => playingFloor + rules.centreHeight +
      (rules.postHeight - rules.centreHeight) * (z / halfWidth) ** 2;
    for (let section = 0; section < 12; section++) {
      const a = -halfWidth + section * rules.doublesWidth / 12;
      const b = a + rules.doublesWidth / 12;
      rod([court.x, netTop(a), court.z + a], [court.x, netTop(b), court.z + b], .027, netCord);
    }
  }

  const f = HALL_FIXTURES;
  const seatMap = texture(1536, 64, ctx => {
    ctx.clearRect(0, 0, 1536, 64);
    ctx.font = '700 26px monospace'; ctx.fillStyle = '#60492c';
    ctx.textAlign = 'center';
    for (let i = 0; i < 14; i++) ctx.fillText(String(i + 1).padStart(2, '0'), (i + .5) * 1536 / 14, 44);
  });
  const seatNumbers = new THREE.MeshBasicMaterial({ map: seatMap, transparent: true, depthWrite: false });
  for (const stand of f.stands) {
    for (let tier = 0; tier < 4; tier++) {
      const z = stand.z + (tier - 1.5) * stand.d / 4;
      const height = .29 + (3 - tier) * .315;
      box(stand.w, height, stand.d / 4, stand.x, floor + height / 2, z, darkOak);
      box(stand.w, .064, stand.d / 4 - .014, stand.x, floor + height + .03, z, oak, .015);
      box(stand.w - .045, .043, .046, stand.x, floor + height - .005, z + stand.d / 8 - .015, steel);
      for (let i = 0; i < 14; i++) {
        const x = stand.x + (i - 6.5) * .69;
        box(.59, .083, .54, x, floor + height + .104, z, honey, .032);
        box(.56, .261, .088, x, floor + height + .246, z - .26, oak, .021);
      }
      add(new THREE.PlaneGeometry(9.66, .155).rotateX(-Math.PI / 2)
        .translate(stand.x, floor + height + .149, z + .12), seatNumbers, false);
    }
  }
  for (let i = 0; i < HALL_STAIR.count; i++) {
    const y = HALL_STAIR.rise * (HALL_STAIR.count - i);
    const z = HALL_STAIR.rear + (i + .5) * HALL_STAIR.run;
    box(HALL_STAIR.width, y, HALL_STAIR.run, 0, floor + y / 2, z, steel);
    box(1.35, .024, .033, 0, floor + y + .015, z + .256, glow, 0, false);
  }
  for (const x of [-.68, .68]) {
    rod([x, floor + .76, -10.22], [x, floor + 1.94, -13.72], .035, steel);
    for (const z of [-13.47, -12.25, -11.03]) rod([x, floor + .22 + (-10.22 - z) * .33, z], [x, floor + .76 + (-10.22 - z) * .33, z], .028, steel);
  }

  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 4.78;
    box(.82, 1.24, .12, x, floor + 2.52, -hz + .15, honey);
    for (let slat = 0; slat < 9; slat++)
      box(.050, 1.15, .041, x + (slat - 4) * .082, floor + 2.52, -hz + .225, darkOak);
  }
  for (const [i, x] of [-9.15, -3.80, 3.80, 9.15].entries()) {
    const flag = new THREE.Shape();
    flag.moveTo(-.48, .67); flag.lineTo(.48, .67); flag.lineTo(.48, -.38); flag.lineTo(0, -.68); flag.lineTo(-.48, -.38); flag.closePath();
    add(new THREE.ShapeGeometry(flag).translate(x, floor + 2.97, -hz + .245), i % 2 ? steel : honey);
    rod([x - .55, floor + 3.68, -hz + .255], [x + .55, floor + 3.68, -hz + .255], .028, brass);
    add(new THREE.TorusGeometry(.179, .026, 6, 20).translate(x, floor + 3.06, -hz + .269), brass, false);
    box(.045, .255, .019, x, floor + 2.86, -hz + .275, brass, .008, false);
  }

  const stage = f.stage, deck = floor + .45;
  fixture(stage, .45, floor + .225, honey, .028);
  fixture({ ...stage, w: stage.w - .011, d: stage.d - .018 }, .06, deck - .030, oak, .008);
  for (let strip = 0; strip < 10; strip++)
    box(.014, .008, stage.d - .10, stage.x + (strip - 4.5) * .346, deck + .003, stage.z, darkOak, 0, false);
  for (let i = 0; i < 2; i++) box(.45, .31 - i * .155, f.stageSteps.d,
    f.stageSteps.x + (i - .5) * .45, floor + (.31 - i * .155) / 2, 0, oak, .021);
  box(.70, .12, .75, -13.22, deck + .06, 0, darkOak, .03);
  box(.51, 1.02, .59, -13.22, deck + .52, 0, honey, .035);
  box(.73, .10, .78, -13.18, deck + 1.04, 0, oak, .02);
  rod([-13.35, deck + 1.08, -.19], [-13.34, deck + 1.28, -.19], .013, black);
  rod([-13.34, deck + 1.28, -.19], [-13.23, deck + 1.31, -.12], .018, black);
  for (const z of [-3.75, 3.75]) {
    box(.55, .73, .64, -14.85, deck + .365, z, black, .036);
    for (const y of [deck + .23, deck + .54]) oval(-14.56, y, z, .028, .12, .12, rubber);
  }
  fixture(f.avCart, .77, floor + .42, black, .043);
  for (const offset of [-.36, .36]) box(f.avCart.w, .052, .036, f.avCart.x, floor + .81, f.avCart.z + offset, chrome);
  for (const side of [-1, 1]) for (const end of [-1, 1])
    oval(f.avCart.x + side * .41, floor + .06, f.avCart.z + end * .48, .057, .061, .057, rubber);

  // Both sets of officials and team seats face west towards the court.
  function chair(seat: Fixture, turn: number) {
    const wrap = new THREE.Matrix4().makeRotationY(turn).setPosition(seat.x, floor, seat.z);
    const component = (w: number, h: number, d: number, x: number, y: number, z: number, surface: THREE.Material, radius = 0) => {
      const model = radius ? new RoundedBoxGeometry(w, h, d, 2, radius) : new THREE.BoxGeometry(w, h, d);
      add(model.translate(x, y, z).applyMatrix4(wrap), surface);
    };
    // Local -Z is the seat front.
    component(.49, .081, .46, 0, .46, 0, fabric, .04);
    component(.48, .24, .082, 0, .77, .215, fabric, .034);
    for (const x of [-.192, .192]) for (const end of [-1, 1])
      component(.047, end < 0 ? .46 : .79, .045, x, end < 0 ? .23 : .395, end * .19, steel, .009);
  }
  function worktop(desk: Fixture, top: number, westFacing: boolean) {
    fixture(desk, .105, floor + top - .0525, oak, .042);
    for (const side of [-1, 1]) {
      const x = desk.x + side * (desk.w / 2 - .105), z = desk.z + side * (desk.d / 2 - .095);
      if (westFacing) box(desk.w - .185, top - .10, .111, desk.x, floor + (top - .10) / 2, z, steel, .015);
      else box(.125, top - .10, desk.d - .20, x, floor + (top - .10) / 2, desk.z, steel, .015);
    }
  }
  function clipboard(x: number, y: number, z: number, turn: number) {
    const page = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);
    function piece(w: number, h: number, d: number, x: number, dy: number, z: number, surface: THREE.Material) {
      add(new THREE.BoxGeometry(w, h, d).translate(x, dy, z).applyMatrix4(page), surface, false);
    }
    piece(.32, .032, .43, 0, 0, 0, darkOak);
    piece(.29, .008, .37, 0, .018, -.006, paper);
    piece(.116, .027, .034, 0, .023, -.19, brass);
    for (let i = 0; i < 6; i++) piece(.205 - i % 3 * .023, .003, .005, -.016, .025, -.112 + i * .043, painted);
    piece(.021, .016, .23, .09, .029, .024, steel);
  }
  worktop(f.officials, .89, true);
  for (const seat of f.officialsChairs) chair(seat, Math.PI / 2);
  for (const z of [-.74, .67]) clipboard(f.officials.x - .04, floor + .907, z, Math.PI / 2);
  box(.36, .12, .44, f.officials.x + .12, floor + .945, 0, rubber, .023);
  box(.26, .017, .15, f.officials.x + .08, floor + 1.01, -.045, daylightGlass, .009);
  for (const z of [-.11, 0, .11])
    oval(f.officials.x + .19, floor + 1.017, .10 + z * .32, .016, .012, .014, brass);
  const displayX = hx - .045;
  box(.12, 1.02, 3.23, displayX, floor + 1.48, .46, dark, .027);
  label('A  00    00  B', 3.10, .78, displayX - .065, floor + 1.48, .46, -Math.PI / 2, '#293b37', '#ead29e');

  for (const bench of f.teamBenches) {
    const { x, z, w, d } = bench;
    for (const offset of [-d / 2 + .13, .0, d / 2 - .13]) {
      box(w - .15, .10, .15, x, floor + .065, z + offset, steel, .018);
      for (const side of [-1, 1])
        box(.081, .47, .075, x + side * .30, floor + .255, z + offset, steel, .015);
    }
    box(w - .09, .10, d - .08, x, floor + .514, z, oak, .035);
    box(.12, .36, d - .13, x + w / 2 - .071, floor + .73, z, fabric, .036);
    for (let i = 0; i < 4; i++)
      box(w - .22, .057, d / 4 - .024, x - .035, floor + .581, z + (i - 1.5) * d / 4, fabric, .025);
    const end = z + d / 2 - .35;
    box(.43, .26, .56, x - .023, floor + .74, end, dark, .079);
    box(.38, .035, .034, x - .025, floor + .878, end + .075, brass, .008);
    rod([x - .11, floor + .885, end - .10], [x + .091, floor + .885, end - .10], .035, darkOak);
    box(.35, .057, .42, x + .021, floor + .654, z - d / 2 + .33, paper, .020);
  }

  worktop(f.reception, .87, false);
  chair(f.receptionChair, 0);
  for (const x of [-10.65, -10.12]) clipboard(x, floor + .891, 11.49, .03);
  box(.39, .065, .35, -8.67, floor + .906, 11.54, steel, .029);
  box(.302, .011, .235, -8.67, floor + .944, 11.54, daylightGlass, .017);
  rod([-9.49, floor + .87, 11.47], [-9.49, floor + .951, 11.47], .098, brass);
  rod([-9.49, floor + .951, 11.47], [-9.49, floor + 1.304, 11.47], .020, brass);
  oval(-9.49, floor + 1.310, 11.45, .19, .10, .098, steel);

  const wait = f.waitingBench;
  fixture(wait, .37, floor + .195, honey, .064);
  box(wait.w - .11, .60, .19, wait.x, floor + .54, wait.z + wait.d / 2 - .10, oak, .029);
  for (let i = -1; i <= 1; i++) {
    box(1.76, .19, 1.51, wait.x + i * 1.85, floor + .465, wait.z - .23, fabric, .079);
    box(1.76, .38, .38, wait.x + i * 1.85, floor + .717, wait.z + .63, fabric, .072);
  }

  const shoe = f.shoes;
  fixture(shoe, .17, floor + .087, honey, .021);
  fixture({ ...shoe, w: shoe.w - .098, d: shoe.d - .075 }, .043, floor + .186, darkOak, .006);
  for (const x of [shoe.x - shoe.w / 2 + .024, shoe.x + shoe.w / 2 - .024])
    box(.048, .26, shoe.d, x, floor + .20, shoe.z, oak, .012);
  for (let i = 0; i <= 8; i++) box(shoe.w - .035, .25, .039, shoe.x, floor + .201, shoe.z + (i / 8 - .5) * (shoe.d - .037), honey, .007);
  for (let i = 0; i < 8; i++) for (const off of [-.106, .106]) {
    const x = shoe.x + .02, z = shoe.z + (i - 3.5) * shoe.d / 8 + off;
    box(.367, .035, .144, x, floor + .227, z, paper, .029);
    oval(x + .011, floor + .278, z, .176, .057, .065, [rust, rubber, fabric, cream][i % 4]);
    box(.115, .058, .121, x - .102, floor + .289, z, rubber, .021);
    for (const shift of [-.027, 0, .028]) box(.009, .009, .067, x + shift, floor + .327, z, paper, .003);
  }

  const trophy = f.trophyCase, base = floor + .39, lid = floor + 1.03;
  fixture(trophy, .37, floor + .187, honey, .039);
  fixture({ ...trophy, w: trophy.w - .083, d: trophy.d - .09 }, .072, base - .035, darkOak, .005);
  for (const side of [-1, 1]) {
    const x = trophy.x + side * (trophy.w / 2 - .036), z = trophy.z + side * (trophy.d / 2 - .034);
    box(trophy.w, .064, .069, trophy.x, lid, z, oak, .006);
    box(.072, .071, trophy.d, x, lid, trophy.z, oak, .007);
    for (const end of [-1, 1]) box(.060, lid - base, .060, x,
      (lid + base) / 2, trophy.z + end * (trophy.d / 2 - .028), honey);
    add(new THREE.PlaneGeometry(trophy.w - .09, lid - base).translate(trophy.x, (lid + base) / 2, z), glass, false);
    add(new THREE.PlaneGeometry(trophy.d - .09, lid - base).rotateY(Math.PI / 2).translate(x, (lid + base) / 2, trophy.z), glass, false);
  }
  box(trophy.w - .14, .023, .039, trophy.x, lid - .047, trophy.z + .495, glow, .004, false);
  for (let i = 0; i < 4; i++) {
    const x = trophy.x + (i - 1.5) * .64, z = trophy.z;
    const cupHeight = .16 + [1, 0, .5, 1][i] * .10;
    box(.29, .069, .27, x, base + .035, z, darkOak, .012);
    box(.132, .032, .009, x, base + .039, z - .14, brass, .004);
    rod([x, base + .070, z], [x, base + .212, z], .075, brass, .041);
    const cupProfile = [
      new THREE.Vector2(.028, -.015), new THREE.Vector2(.103, .012),
      new THREE.Vector2(.135, cupHeight * .38), new THREE.Vector2(.166, cupHeight),
      new THREE.Vector2(.154, cupHeight), new THREE.Vector2(.103, cupHeight * .37),
      new THREE.Vector2(.024, .018),
    ];
    add(new THREE.LatheGeometry(cupProfile, 20).translate(x, base + .217, z), brass);
    for (const side of [-1, 1])
      add(new THREE.TorusGeometry(.070, .012, 6, 14).scale(.71, 1, 1)
        .translate(x + side * .146, base + .282 + cupHeight * .18, z), brass);
  }
  add(new THREE.PlaneGeometry(trophy.w - .10, trophy.d - .10).rotateX(-Math.PI / 2)
    .translate(trophy.x, lid + .009, trophy.z), glass, false);

  const equipment = f.equipment;
  fixture(equipment, .16, floor + .09, darkOak, .017);
  box(.38, .075, equipment.d - .045, equipment.x + equipment.w / 2 - .19, floor + 1.83, equipment.z, oak, .016);
  box(.071, 1.72, equipment.d, equipment.x + equipment.w / 2 - .045, floor + .90, equipment.z, honey);
  for (let bay = 0; bay <= 5; bay++) {
    const z = equipment.z + (bay / 5 - .5) * (equipment.d - .058);
    box(equipment.w, 1.68, .058, equipment.x, floor + .962, z, honey, .012);
  }
  for (let bay = 0; bay < 5; bay++) {
    const z = equipment.z + (bay - 2) * equipment.d / 5;
    if (bay < 2) {
      for (const delta of [-.32, 0, .32]) {
        const zz = z + delta, x = equipment.x + .14, high = floor + 1.46;
        add(new THREE.TorusGeometry(.135, .013, 6, 19).scale(.79, 1.16, 1)
          .rotateY(Math.PI / 2).translate(x, high, zz), cream);
        for (const offset of [-.061, 0, .061]) rod([x, high - .113, zz + offset], [x, high + .113, zz + offset], .004, paper);
        rod([x, high - .159, zz], [x, high - .519, zz], .014, brass);
        rod([x, high - .460, zz], [x, high - .607, zz], .032, rubber);
      }
      box(equipment.w - .08, .067, 1.14, equipment.x, floor + .69, z, oak, .011);
      for (const side of [-1, 1]) {
        const x = equipment.x - .25, za = z + side * .24, y = floor + .742;
        add(new THREE.TorusGeometry(.135, .013, 7, 21).scale(1.25, .84, 1)
          .rotateX(-Math.PI / 2).translate(x - .28, y, za), cream);
        rod([x - .13, y, za], [x + .27, y, za], .014, brass);
        rod([x + .20, y, za], [x + .42, y, za], .026, rubber);
      }
    } else {
      box(equipment.w - .075, .069, 1.15, equipment.x, floor + .81, z, oak, .010);
      box(.69, .19, .94, equipment.x - .26, floor + .95, z, darkOak, .045);
      for (const sub of [-.29, 0, .29]) for (const x of [equipment.x - .44,equipment.x - .12]) {
        rod([x, floor + 1.04, z + sub], [x + .031, floor + 1.17, z + sub], .040, paper, .069);
        oval(x - .011, floor + 1.035, z + sub, .039, .037, .041, cream);
      }
    }
  }

  const drink = f.drinks;
  fixture(drink, .81, floor + .45, chrome, .044);
  for (const z of [drink.z - .49, drink.z + .49]) {
    box(.814, .055, .82, drink.x, floor + .883, z, steel, .031);
    box(.65, .033, .691, drink.x, floor + .914, z, daylightGlass, .028);
    const x = drink.x + .286;
    rod([x, floor + .922, z - .21], [x, floor + 1.13, z - .21], .023, chrome);
    rod([x, floor + 1.13, z - .21], [x - .15, floor + 1.13, z - .21], .021, chrome);
    oval(drink.x - .11, floor + .93, z + .13, .047, .008, .047, chrome);
  }
  const aid = f.aid;
  fixture(aid, .80, floor + .47, painted, .053);
  box(.015, .10, .31, aid.x + aid.w / 2 + .013, floor + .48, aid.z, rust, .006);
  box(.016, .31, .10, aid.x + aid.w / 2 + .015, floor + .48, aid.z, rust, .006);
  box(.26, .008, .067, aid.x, floor + .875, aid.z, rust, .003);
  box(.066, .010, .26, aid.x, floor + .877, aid.z, rust, .003);

  fixture(HALL_WARMUP, .014, floor + .007, material(0x8da488), .006);
  for (const z of [-11.60, -10.49]) box(2.06, .042, .70, 12.98, floor + .033, z, fabric, .02);
  fixture(f.matRack, .14, floor + .12, darkOak, .02);
  for (const rx of [13.91, 14.24, 14.56, 14.88])
    rod([rx, floor + .30, -13.60], [rx, floor + .30, -12.91], .13, fabric);
  for (const z of [-12.72, -10.32]) box(.13, 2.05, .077, f.stretchRail.x + .06, floor + 1.025, z, honey, .018);
  for (let rung = 0; rung < 7; rung++)
    rod([f.stretchRail.x - .08, floor + .34 + rung * .24, -12.73],
      [f.stretchRail.x - .08, floor + .34 + rung * .24, -10.31], .029, oak);
  for (const x of [-10.92, 13.37]) for (let z = -9.62; z < 8.66; z += .51)
    box(.036, .003, .22, x, floor + .003, z, dashedPaint, 0, false);
  for (let x = -7.53; x < 7.42; x += .51)
    box(.23, .003, .037, x, floor + .003, 10.35, dashedPaint, 0, false);

  for (const { group, surface, shadow, parts } of batches.values()) {
    const data = mergeGeometries(parts, false);
    for (const part of parts) part.dispose();
    if (!data) continue;
    const mesh = new THREE.Mesh(data, surface);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { shell, interior };
}
