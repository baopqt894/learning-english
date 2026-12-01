import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeCampusParts } from './static-campus-batches.ts';
import { createContactMaterial, seededRandom, worldAlignedUV, type createCampusSurfaces } from './campus-surfaces';
import {
  A1_CHAIRS, A1_CHAIR_BACK, A1_DESKS, A1_DESKTOP, A1_FLOOR, A1_FURNITURE, A1_REAR_HEIGHT, A1_STUDY_DESK,
  A1_TEACHER_CHAIR, A1_TEACHER_DESK, A1_WALL, CLASSROOM_A1,
} from './classroom-a1-layout';
import { doorwayHalfWidth } from './workshop-wing';

function texture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function createClassroomA1(finish: ReturnType<typeof createCampusSurfaces>) {
  const structure = new THREE.Group();
  const interior = new THREE.Group();
  structure.name = 'A1 · structure';
  interior.name = 'A1 · classroom interior';
  for (const group of [structure, interior]) group.position.set(CLASSROOM_A1.x, 0, CLASSROOM_A1.z);

  const surface = (color: number, roughness = .84) => new THREE.MeshStandardMaterial({ color, roughness });
  const plaster = finish('stucco', 0xe8d7b8), stone = finish('stone', 0xddc9a9);
  const timber = surface(0x3d594a), steel = surface(0x4a5946, .55), rubber = surface(0x343c2e);
  const seat = surface(0x63764f), seatEdge = surface(0x8e9c72), brass = surface(0xb69154, .48);
  const oak = surface(0xf3cd93), darkOak = surface(0xc09a66);
  const woodgrain = texture(512, 256, ctx => {
    ctx.fillStyle = '#e0be93';
    ctx.fillRect(0, 0, 512, 256);
    const random = seededRandom(20514);
    for (let i = 0; i < 330; i++) {
      const y = random() * 256, bend = (random() - .5) * 24;
      ctx.strokeStyle = i % 3 ? 'rgba(115,70,37,.12)' : 'rgba(255,243,201,.39)';
      ctx.lineWidth = .4 + random() * 1.6;
      ctx.beginPath();
      ctx.moveTo(-2, y);
      ctx.bezierCurveTo(174, y + bend, 330, y - bend * .6, 514, y + bend * .2);
      ctx.stroke();
    }
  });
  oak.map = darkOak.map = woodgrain;
  const tile = surface(0xf2e2cc);
  tile.map = texture(256, 256, ctx => {
    ctx.fillStyle = '#cdbba4';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#e6d8c6';
    ctx.fillRect(1, 1, 254, 254);
    const random = seededRandom(40831);
    for (let i = 0; i < 4400; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(126,95,61,.13)' : 'rgba(255,250,235,.36)';
      ctx.fillRect(random() * 256, random() * 256, 1 + random() * 2, 1 + random());
    }
  });
  tile.map.wrapS = tile.map.wrapT = THREE.RepeatWrapping;

  const rug = surface(0xa5b289), rugEdge = surface(0x85956e);
  const contact = createContactMaterial();
  contact.opacity = .40;
  rug.map = texture(96, 96, ctx => {
    ctx.fillStyle = '#e0e0cb';
    ctx.fillRect(0, 0, 96, 96);
    const random = seededRandom(40832);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(96,108,78,.19)' : 'rgba(253,248,224,.35)';
      ctx.fillRect(random() * 96, random() * 96, 1, 3 + random() * 2);
    }
  });
  rug.map.wrapS = rug.map.wrapT = THREE.RepeatWrapping;
  rug.map.repeat.set(6, 31);
  const paper = surface(0xeee0be), cover = surface(0x697a54), rust = surface(0xaa6949);
  const blue = surface(0x607873), straw = surface(0xb39057), pencil = surface(0xd7a34a);
  const covers = [cover, rust, blue, straw];
  const soil = surface(0x524831), ceramic = surface(0xe5cda6), leaf = surface(0x688243), leafLight = surface(0x91a64d);
  const print = surface(0xffffff);
  print.map = texture(256, 160, ctx => {
    const shade = ctx.createLinearGradient(0, 0, 256, 0);
    for (const [at, color] of [[0, '#dfcca5'], [.10, '#f4e9cc'], [.45, '#f6ebd1'], [.5, '#baa482'], [.55, '#f4e9cc'], [.91, '#f6ebd1'], [1, '#dfc8a1']] as const)
      shade.addColorStop(at, color);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#7d8262';
    ctx.fillRect(16, 14, 66, 5);
    ctx.fillRect(145, 14, 57, 5);
    for (const page of [16, 145]) for (let line = 0; line < 15; line++) {
      ctx.fillStyle = line % 3 ? '#a39d89' : '#8b8775';
      ctx.fillRect(page, 27 + line * 7, line % 5 === 4 ? 59 : 86, 1.5);
    }
  });

  let group = structure;
  const placement = new THREE.Matrix4();
  const batches = new Map<string, { group: THREE.Group; material: THREE.Material; shadow: boolean; parts: THREE.BufferGeometry[] }>();
  function place(x: number, z: number, turn = 0) {
    placement.makeRotationY(turn * Math.PI / 2).setPosition(x, 0, z);
  }
  function add(geometry: THREE.BufferGeometry, material: THREE.Material, shadow = true) {
    geometry.applyMatrix4(placement);
    const key = `${group.id}/${material.id}/${shadow}`;
    const batch = batches.get(key) ?? { group, material, shadow, parts: [] };
    batch.parts.push(geometry);
    batches.set(key, batch);
  }
  function box(w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material, radius = 0) {
    const geometry = radius ? new RoundedBoxGeometry(w, h, d, 2, radius) : new THREE.BoxGeometry(w, h, d);
    if (material === plaster || material === stone || material === tile)
      worldAlignedUV(geometry, new THREE.Vector3(x, y, z), material === tile ? .96 : 1.25);
    add(geometry.translate(x, y, z), material, material !== tile && material !== rug);
  }
  function rod(top: number, bottom: number, h: number, x: number, y: number, z: number, material: THREE.Material) {
    add(new THREE.CylinderGeometry(top, bottom, h, 12).translate(x, y, z), material);
  }

  const { w, d, kind } = CLASSROOM_A1;
  const floor = A1_FLOOR, rear = -d / 2, front = d / 2;
  const door = doorwayHalfWidth(kind), backHeight = A1_REAR_HEIGHT;
  box(w, .08, d, 0, floor - .04, 0, tile);
  box(w, backHeight, A1_WALL, 0, floor + backHeight / 2, rear, plaster);
  box(w + .20, .075, .24, 0, floor + backHeight + .015, rear, timber);
  for (const side of [-1, 1]) {
    const sideX = side * w / 2, frontWidth = w / 2 - door;
    const frontX = side * (w / 4 + door / 2);
    box(A1_WALL, 1.19, d, sideX, floor + .595, 0, plaster);
    box(.24, .075, d, sideX, floor + 1.19, 0, timber);
    box(frontWidth, .62, A1_WALL, frontX, floor + .31, front, plaster);
    box(frontWidth, .075, .24, frontX, floor + .62, front, timber);
    box(.18, .75, .25, side * door, floor + .375, front, oak, .015);
    box(.035, .12, d - .21, side * (w / 2 - .103), floor + .06, 0, timber);
  }
  box(door * 2 + .22, .12, .74, 0, floor - .11, front + .39, stone, .016);
  box(w - .2, .14, .035, 0, floor + .07, rear + .105, timber);

  function finishBatches() {
    for (const batch of batches.values()) {
      const geometry = mergeCampusParts(batch.parts);
      for (const part of batch.parts) part.dispose();
      if (!geometry) continue;
      const mesh = new THREE.Mesh(geometry, batch.material);
      mesh.castShadow = batch.shadow;
      // The cutaway hides the roof, so campus sun shadows would otherwise fall directly onto the room.
      mesh.receiveShadow = batch.material === stone ||
        (batch.group === interior && batch.material !== contact && batch.material !== rug && batch.material !== rugEdge);
      batch.group.add(mesh);
    }
    batches.clear();
  }
  finishBatches();
  function furnish() {
    group = interior;
    box(1.40, .017, 8.13, 0, floor + .012, .60, rug, .008);
    for (const side of [-1, 1]) box(.019, .003, 7.98, side * .649, floor + .021, .60, rugEdge);
    function contactShadow(w: number, d: number) {
      const ground = new THREE.PlaneGeometry(w + .20, d + .22).rotateX(-Math.PI / 2);
      add(ground.translate(0, floor + .006, 0), contact, false);
    }

    const boardY = 1.85, boardZ = rear + .155;
    box(5.40, 1.10, .11, 0, boardY, boardZ, oak, .022);
    box(5.27, .97, .049, 0, boardY, boardZ + .057, timber, .009);
    box(5.32, .048, .14, 0, boardY - .53, boardZ + .09, darkOak, .012);
    box(.26, .045, .083, -1.89, boardY - .486, boardZ + .117, straw, .007);
    box(.05, .022, .024, -1.59, boardY - .495, boardZ + .114, paper, .006);
    const briefing = new THREE.MeshStandardMaterial({ map: texture(1024, 192, ctx => {
      ctx.fillStyle = '#3d594a';
      ctx.fillRect(0, 0, 1024, 192);
      ctx.fillStyle = '#d7dcbd';
      ctx.font = '600 36px sans-serif';
      ctx.fillText('GREEN TEAM', 42, 60);
      ctx.font = '25px sans-serif';
      ctx.fillText('MISSION BRIEFING', 42, 107);
      ctx.fillStyle = '#adbc9a';
      ctx.fillRect(42, 125, 235, 2);
      ctx.font = '23px sans-serif';
      ctx.fillText('08:00   ·   CLASSROOM A1', 42, 161);
    }), roughness: .92 });
    add(new THREE.PlaneGeometry(5.16, .90).translate(0, boardY, boardZ + .083), briefing, false);

    function desk(item: {x: number; z: number; w: number; d: number}, top: number) {
      place(item.x, item.z);
      contactShadow(item.w, item.d);
      box(item.w, .067, item.d, 0, top - .0335, 0, oak, .030);
      box(item.w - .12, .085, item.d - .12, 0, top - .105, 0, darkOak, .012);
      const h = top - floor - .13, x = item.w / 2 - .126, z = item.d / 2 - .095;
      for (const a of [-x, x]) for (const b of [-z, z]) {
        rod(.031, .027, h, a, floor + h / 2, b, steel);
        rod(.035, .033, .040, a, floor + .021, b, rubber);
      }
      box(item.w - .23, .045, .041, 0, floor + .23, -z, steel, .008);
    }
    function chair(item: typeof A1_TEACHER_CHAIR) {
      place(item.x, item.z, item.turn);
      contactShadow(item.w, item.d);
      const seatY = floor + .37;
      box(.51, .105, .445, 0, seatY, -.018, seat, .05);
      box(.45, .020, .023, 0, seatY + .017, -.235, seatEdge, .008);
      for (const x of [-.215, .215]) {
        rod(.024, .021, .35, x, floor + .175, -.17, steel);
        rod(.026, .021, .65, x, floor + .325, .203, steel);
        for (const z of [-.17, .203]) rod(.027, .029, .026, x, floor + .013, z, rubber);
      }
      box(.49, .27, .045, 0, floor + .655, A1_CHAIR_BACK, seat, .021);
      box(.415, .016, .01, 0, floor + .735, A1_CHAIR_BACK + .022, seatEdge, .004);
    }
    function openBook(x: number, y: number, z: number, w = .42, d = .295) {
      box(w + .018, .018, d + .018, x, y + .009, z, cover, .006);
      box(w, .022, d, x, y + .027, z, paper, .008);
      const pages = new THREE.PlaneGeometry(w - .008, d - .008, 10, 1).rotateX(-Math.PI / 2);
      const vertices = pages.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        const u = Math.abs(vertices.getX(i)) / (w / 2);
        vertices.setY(i, Math.sin(u * Math.PI) * .012);
      }
      pages.computeVertexNormals();
      add(pages.translate(x, y + .039, z), print, false);
    }
    function notebook(x: number, y: number, z: number, w: number, d: number, material: THREE.Material, height = .042) {
      box(w, height, d, x, y + height / 2, z, paper, .006);
      for (const offset of [.007, height - .006])
        box(w + .016, .012, d + .014, x, y + offset, z, material, .005);
      box(w + .014, height, .017, x, y + height / 2, z - d / 2, material, .005);
    }
    function writingPencil(x: number, y: number, z: number, angle: number) {
      add(new THREE.CylinderGeometry(.011, .011, .24, 6).rotateX(Math.PI / 2).rotateY(angle).translate(x, y + .012, z), pencil);
      add(new THREE.ConeGeometry(.0105, .038, 6).translate(0, .138, 0)
        .rotateX(Math.PI / 2).rotateY(angle).translate(x, y + .012, z), darkOak);
    }
    function penCup(x: number, y: number, z: number) {
      rod(.058, .046, .092, x, y + .046, z, darkOak);
      rod(.046, .046, .008, x, y + .094, z, soil);
      for (let i = -1; i <= 1; i++) rod(.009, .009, .073 + (i + 1) * .020, x + i * .021, y + .128, z + i * .012, i ? pencil : blue);
    }

    for (const item of A1_DESKS) {
      desk(item, A1_DESKTOP);
      const index = item.column * 4 + item.row;
      for (const side of [-1, 1]) {
        const x = side * .47, variant = index + (side + 1);
        if (item === A1_STUDY_DESK && side === 1)
          notebook(x - .23, A1_DESKTOP, -.18, .19, .13, cover);
        else if (variant % 5 === 1)
          notebook(x, A1_DESKTOP, .02, .265, .30, covers[variant % covers.length]);
        else openBook(x, A1_DESKTOP, .015);
        box(.16, .036, .075, x + .22, A1_DESKTOP + .018, -.23, cover, .015);
        if (variant % 3 === 0) writingPencil(x + .28, A1_DESKTOP, .07, .46);
        if (variant % 4 === 0) box(.061, .023, .042, x - .29, A1_DESKTOP + .012, .21, ceramic, .009);
      }
      if (index % 5 === 0) penCup(-.77, A1_DESKTOP, -.19);
    }
    for (const item of A1_CHAIRS) chair(item);

    const teacherTop = floor + .81;
    desk(A1_TEACHER_DESK, teacherTop);
    box(1.9, .24, .062, 0, teacherTop - .23, .28, darkOak, .012);
    notebook(-.50, teacherTop, .01, .31, .32, cover);
    openBook(.45, teacherTop, .02, .46, .33);
    chair(A1_TEACHER_CHAIR);

    function plant(x: number, y: number, z: number, scale: number) {
      rod(.13 * scale, .10 * scale, .15 * scale, x, y + .075 * scale, z, ceramic);
      rod(.106 * scale, .106 * scale, .02 * scale, x, y + .147 * scale, z, soil);
      for (let i = 0; i < 10; i++) {
        const angle = i * 2.4, spread = .06 + (i % 3) * .043;
        add(new THREE.SphereGeometry(1, 10, 7).scale(.055 * scale, .020 * scale, .088 * scale)
          .rotateX(.65 - (i % 3) * .31).rotateY(angle)
          .translate(x + Math.sin(angle) * spread * scale, y + (.22 + i % 3 * .065) * scale, z + Math.cos(angle) * spread * scale),
        i % 3 ? leaf : leafLight);
      }
    }
    function cupboard(item: {x: number; z: number; w: number; d: number; turn: number}, h: number) {
      place(item.x, item.z, item.turn);
      contactShadow(item.w, item.d);
      const top = floor + h, width = item.w - .05;
      const bays = Math.round(width / .64), bayWidth = width / bays;
      box(width, h - .10, item.d - .046, 0, floor + h / 2 - .010, -.008, darkOak, .010);
      box(item.w, .047, item.d, 0, top - .0235, 0, oak, .017);
      box(width - .07, .065, item.d - .105, 0, floor + .0325, -.023, darkOak, .008);
      for (let bay = 0; bay < bays; bay++) {
        const x = -width / 2 + (bay + .5) * bayWidth;
        box(bayWidth - .024, h - .135, .029, x, floor + h / 2 + .009, item.d / 2 - .027, oak, .008);
        box(.094, .020, .022, x, top - .16, item.d / 2 -.010, brass, .007);
      }
      return top;
    }
    function tray(x: number, y: number, z: number, w: number, d: number, material: THREE.Material) {
      box(w, .052, d, x, y + .026, z, material, .016);
      for (const side of [-1, 1]) {
        box(w - .018, .055, .025, x, y + .067, z + side * (d / 2 - .019), material, .011);
        box(.025, .055, d - .044, x + side * (w / 2 - .018), y + .067, z, material, .011);
      }
      return y + .052;
    }

    const units = A1_FURNITURE;
    const resourceTop = cupboard(units.resources, .77);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * .78;
      const bottom = tray(x, resourceTop, .045, .70, .50, darkOak);
      if (i === 0) {
        for (let p = 0; p < 4; p++) writingPencil(x - .24 + p * .065, bottom, .02, .02);
        box(.15, .04, .105, x + .16, bottom + .02, .08, ceramic, .008);
      } else {
        notebook(x, bottom, .045, .40, .295, straw);
        notebook(x + .045, bottom + .048, .03, .35, .26, i === 1 ? cover : rust);
      }
    }
    plant(-.96, resourceTop, -.26, .84);

    const cart = units.teachingCart;
    place(cart.x, cart.z);
    contactShadow(cart.w, cart.d);
    for (const x of [-.66, .66]) for (const z of [-.25, .25]) {
      rod(.020, .020, .63, x, floor + .40, z, steel);
      add(new THREE.CylinderGeometry(.062, .062, .044, 12).rotateZ(Math.PI / 2)
        .translate(x, floor + .063, z), rubber);
    }
    box(1.43, .045, .58, 0, floor + .23, 0, seat, .016);
    const cartTop = tray(0, floor + .72, 0, cart.w, cart.d, seat);
    for (let i = 0; i < 3; i++) writingPencil(-.61 + i * .055, cartTop, -.015, 0);
    notebook(-.22, cartTop, -.014, .245, .40, covers[0], .025);
    for (const x of [.16, .50]) {
      box(.253, .024, .40, x, cartTop + .012, 0, darkOak, .007);
      box(.215, .012, .337, x, cartTop + .028, .01, paper, .004);
      box(.082, .021, .052, x, cartTop + .034, -.154, steel, .007);
    }

    const equipmentTop = cupboard(units.equipment, .79);
    notebook(-.26, equipmentTop, 0, .41, .31, straw);
    notebook(-.29, equipmentTop + .048, -.01, .36, .275, blue);
    box(.41, .13, .32, .90, equipmentTop + .065, -.015, cover, .023);
    box(.09, .036, .016, .90, equipmentTop + .055, .149, brass, .005);
    const globeX = -.96;
    rod(.09, .133, .031, globeX, equipmentTop + .016, 0, darkOak);
    rod(.024, .04, .17, globeX, equipmentTop + .097, 0, brass);
    const globeY = equipmentTop + .306;
    const globeMaterial = surface(0xffffff, .66);
    globeMaterial.map = texture(256, 128, ctx => {
      ctx.fillStyle = '#7da5ad';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#b1c3af';
      ctx.lineWidth = 1;
      for (let i = 16; i < 256; i += 16) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke(); }
      for (let i = 16; i < 128; i += 16) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke(); }
      ctx.fillStyle = '#cdb77d';
      const shapes = [
        [[15,22],[38,13],[53,19],[70,34],[63,47],[54,50],[55,62],[46,57],[33,47],[22,29]],
        [[53,61],[66,58],[85,70],[79,84],[68,92],[62,108],[57,94],[60,79]],
        [[107,33],[122,23],[132,32],[150,28],[164,22],[206,30],[226,41],[218,53],[192,57],[176,69],[162,52],[144,58],[134,51],[124,45],[114,49]],
        [[121,49],[144,53],[151,70],[141,89],[132,94],[125,78],[117,69]],
        [[192,88],[214,81],[232,87],[224,101],[199,103]],
      ];
      for (const shape of shapes) {
        ctx.beginPath();
        shape.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.fill();
      }
    });
    add(new THREE.SphereGeometry(.203, 24, 16).rotateZ(-.28).translate(globeX, globeY, 0), globeMaterial);
    add(new THREE.TorusGeometry(.223, .013, 8, 28, Math.PI).rotateZ(Math.PI / 2 -.28)
      .translate(globeX, globeY, 0), brass);

    for (const shelf of [units.westBooks, units.eastBooks]) {
      const top = cupboard(shelf, .81);
      for (const x of [-shelf.w * .28, shelf.w * .27]) {
        notebook(x, top, 0, .32, .27, straw);
        notebook(x + .028, top + .048, -.01, .30, .23, shelf.turn > 0 ? cover : rust);
      }
    }
    place(units.assignments.x, units.assignments.z, units.assignments.turn);
    contactShadow(units.assignments.w, units.assignments.d);
    box(.86, .70, .34, 0, floor + .35, -.026, darkOak, .012);
    const assignmentTop = tray(0, floor + .70, 0, units.assignments.w, units.assignments.d, oak);
    box(.57, .036, .246, 0, assignmentTop + .018, 0, paper, .004);

    for (const [index, cupboardItem] of [units.westCupboard, units.eastCupboard].entries()) {
      const top = cupboard(cupboardItem, .68);
      notebook(-.52, top, 0, .33, .29, straw);
      notebook(-.49, top + .048, -.035, .30, .235, index ? rust : cover);
      if (!index) plant(.10, top, -.02, .88);
      else notebook(.52, top, -.03, .30, .25, rust);
    }
    finishBatches();
    return interior;
  }
  return { structure, furnish };
}
