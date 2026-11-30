import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeCampusParts } from './static-campus-batches.ts';
import { createContactMaterial, seededRandom, worldAlignedUV, type createCampusSurfaces } from './campus-surfaces';
import { sceneryKit } from './campus-scenery-kit';
import { doorwayHalfWidth } from './workshop-wing';
import {
  A2_FLOOR, A2_REAR_HEIGHT, A2_STORAGE, A2_TABLES, A2_TEACHER_CHAIR, A2_TEACHER_DESK, A2_WALL,
  CLASSROOM_A2, type A2Footprint,
} from './classroom-a2-layout';

function paintedTexture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createClassroomA2(finish: ReturnType<typeof createCampusSurfaces>) {
  const structure = new THREE.Group(), interior = new THREE.Group();
  structure.name = 'A2 · structure';
  interior.name = 'A2 · group classroom';
  for (const group of [structure, interior]) group.position.set(CLASSROOM_A2.x, 0, CLASSROOM_A2.z);
  const details = sceneryKit('A2 · furniture details');
  const floor = A2_FLOOR, { w, d, kind } = CLASSROOM_A2;
  const front = d / 2, rear = -front, door = doorwayHalfWidth(kind);

  const material = (color: number, map: THREE.Texture | null = null) => new THREE.MeshStandardMaterial({ color, map, roughness: .84 });
  const plaster = finish('stucco', 0xe9dbc1);
  const threshold = finish('stone', 0xd9c7aa);
  const boards = material(0x3e5747), chalkboard = material(0x365746);
  const seat = material(0x4d7474), seatPiping = material(0x87a2a0);
  const paper = material(0xf3e7ca);
  const blue = material(0x4c6f73), olive = material(0x6d7c60), rust = material(0x9c654d), linen = material(0xb6a47b);
  const bindings = [blue, olive, rust, linen];
  const oakGrain = paintedTexture(384, 192, ctx => {
    ctx.fillStyle = '#ead0a9';
    ctx.fillRect(0, 0, 384, 192);
    const random = seededRandom(30618);
    for (let i = 0; i < 270; i++) {
      const y = random() * 192, bend = (random() - .5) * 19;
      ctx.strokeStyle = i % 3 ? 'rgba(128,79,41,.15)' : 'rgba(255,248,214,.42)';
      ctx.lineWidth = .3 + random() * 1.1;
      ctx.beginPath();
      ctx.moveTo(-5, y);
      ctx.bezierCurveTo(105, y + bend, 270, y - bend * .53, 388, y + bend * .19);
      ctx.stroke();
    }
  });
  const oak = material(0xf3ca91, oakGrain), edge = material(0xc59a6e, oakGrain);
  const tiles = material(0xf3e5d2, paintedTexture(192, 192, ctx => {
    ctx.fillStyle = '#c6b5a2';
    ctx.fillRect(0, 0, 192, 192);
    ctx.fillStyle = '#e8dccc';
    ctx.fillRect(1, 1, 190, 190);
    const random = seededRandom(2983);
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(157,127,94,.11)' : 'rgba(255,250,234,.28)';
      ctx.fillRect(random() * 192, random() * 192, .5 + random() * 2, 1);
    }
  }));
  tiles.map!.wrapS = tiles.map!.wrapT = THREE.RepeatWrapping;
  const weave = paintedTexture(96, 96, ctx => {
    ctx.fillStyle = '#dedaca';
    ctx.fillRect(0, 0, 96, 96);
    const random = seededRandom(479);
    for (let i = 0; i < 1250; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(102,99,75,.25)' : 'rgba(255,250,225,.47)';
      ctx.fillRect(random() * 96, random() * 96, 3, 1 + random());
    }
  });
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(42, 9);
  const rugs = [material(0x9fb5a7, weave), material(0xcaba95, weave)];
  const shade = createContactMaterial();
  shade.opacity = .43;

  const architecture = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const fittings = new Map<THREE.Material, THREE.BufferGeometry[]>();
  let batch = architecture;
  const placement = new THREE.Matrix4();
  function add(geometry: THREE.BufferGeometry, surface: THREE.Material) {
    geometry.applyMatrix4(placement);
    const parts = batch.get(surface) ?? [];
    parts.push(geometry);
    batch.set(surface, parts);
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, surface: THREE.Material, radius = 0) {
    const geometry = radius ? new RoundedBoxGeometry(w, h, d, 2, radius) : new THREE.BoxGeometry(w, h, d);
    if (surface === plaster || surface === tiles)
      worldAlignedUV(geometry, new THREE.Vector3(x, y, z), surface === tiles ? .91 : 1.1);
    add(geometry.translate(x, y, z), surface);
  }
  function at(x: number, z: number, yaw: number, draw: () => void) {
    placement.makeRotationY(yaw).setPosition(x, 0, z);
    details.at(x, z, yaw, draw);
    placement.identity();
  }
  function contact(w: number, d: number, y = floor + .006) {
    add(new THREE.PlaneGeometry(w + .18, d + .20).rotateX(-Math.PI / 2).translate(0, y, 0), shade);
  }

  box(0, floor - .04, 0, w, .08, d, tiles);
  box(0, floor + A2_REAR_HEIGHT / 2, rear, w, A2_REAR_HEIGHT, A2_WALL, plaster);
  box(0, floor + A2_REAR_HEIGHT, rear, w + .21, .072, .24, boards);
  for (const side of [-1, 1]) {
    const x = side * w / 2, frontWidth = w / 2 - door, frontX = side * (w / 4 + door / 2);
    box(x, floor + .59, 0, A2_WALL, 1.18, d, plaster);
    box(x, floor + 1.18, 0, .24, .072, d, boards);
    box(frontX, floor + .31, front, frontWidth, .62, A2_WALL, plaster);
    box(frontX, floor + .62, front, frontWidth, .072, .24, boards);
    box(side * door, floor + .375, front, .18, .75, .24, oak, .012);
    box(side * (w / 2 - .105), floor + .065, 0, .022, .13, d - .22, boards);
  }
  box(0, floor + .065, rear + .107, w - .21, .13, .022, boards);
  box(0, floor - .105, front + .39, door * 2 + .22, .13, .74, threshold, .016);

  function finishBatches(target: THREE.Group, batches: typeof architecture) {
    for (const [surface, geometries] of batches) {
      const geometry = mergeCampusParts(geometries);
      geometries.forEach(part => part.dispose());
      if (!geometry) continue;
      const mesh = new THREE.Mesh(geometry, surface);
      const isRug = rugs.some(rug => rug === surface);
      mesh.castShadow = surface !== shade && surface !== tiles && !isRug;
      // A cutaway exposes the furniture to the campus sun. Keep indirect contact on the floors.
      mesh.receiveShadow = surface === threshold || (target === interior && surface !== shade && !isRug);
      target.add(mesh);
    }
    batches.clear();
  }
  finishBatches(structure, architecture);
  function furnish() {
    batch = fittings;
    const rugHeight = .018;
    for (const [row, z] of [A2_TABLES[0].z, A2_TABLES[4].z].entries()) {
      box(0, floor + rugHeight / 2, z, 12.11, rugHeight, 2.64, rugs[row], .008);
    }
    box(0, 1.85, rear + .146, 5.62, 1.07, .105, oak, .018);
    box(0, 1.85, rear + .204, 5.49, .944, .028, chalkboard, .009);
    box(0, 1.32, rear + .239, 5.55, .041, .158, edge, .008);
    for (const x of [-1.94, -1.71, 2.07]) box(x, 1.353, rear + .253, .125, .023, .028, paper, .004);
    box(-1.36, 1.359, rear + .255, .19, .036, .085, linen, .007);

    const print = material(0xffffff, paintedTexture(256, 160, ctx => {
      const paperShade = ctx.createLinearGradient(0, 0, 256, 0);
      paperShade.addColorStop(0, '#e9dabb');
      paperShade.addColorStop(.43, '#f7edd3');
      paperShade.addColorStop(.50, '#aa997b');
      paperShade.addColorStop(.56, '#f8edd3');
      paperShade.addColorStop(1, '#ebddbe');
      ctx.fillStyle = paperShade;
      ctx.fillRect(0, 0, 256, 160);
      for (const left of [16, 144]) {
        ctx.fillStyle = '#71857b';
        ctx.fillRect(left, 16, 64, 5);
        for (let line = 0; line < 15; line++) {
          ctx.fillStyle = line % 4 ? '#a49d87' : '#948a75';
          ctx.fillRect(left, 30 + line * 7, line % 4 === 3 ? 61 : 91, 1.6);
        }
      }
    }));
    const mapPrint = material(0xffffff, paintedTexture(256, 176, ctx => {
      ctx.fillStyle = '#efe2bf';
      ctx.fillRect(0, 0, 256, 176);
      ctx.fillStyle = '#e0cfa8';
      ctx.fillRect(8, 8, 240, 160);
      ctx.fillStyle = '#a5b78f';
      for (const patch of [[25, 33, 40, 21], [107, 40, 47, 20], [58, 125, 46, 25], [198, 138, 43, 21]]) {
        ctx.beginPath();
        ctx.ellipse(patch[0], patch[1], patch[2], patch[3], -.39, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(188, 8);
      ctx.bezierCurveTo(114, 43, 227, 71, 141, 99);
      ctx.bezierCurveTo(98, 115, 131, 150, 84, 168);
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#8eafac';
      ctx.stroke();
      ctx.strokeStyle = '#946f57';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(24, 122);
      ctx.lineTo(87, 102);
      ctx.lineTo(155, 56);
      ctx.lineTo(225, 60);
      ctx.stroke();
    }));
    function flatPrint(x: number, y: number, z: number, w: number, d: number, surface: THREE.Material, yaw: number) {
      add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(yaw).translate(x, y, z), surface);
    }
    function notebook(x: number, top: number, z: number, surface: THREE.Material, width = .30, depth = .27) {
      box(x, top + .019, z, width, .030, depth, paper, .004);
      box(x, top + .038, z, width + .016, .012, depth + .013, surface, .004);
      box(x, top + .022, z - depth / 2, width + .016, .042, .017, surface, .004);
    }
    function openBook(x: number, top: number, z: number, yaw: number) {
      box(x, top + .014, z, .394, .021, .275, olive, .006);
      box(x, top + .028, z, .38, .015, .266, paper, .005);
      flatPrint(x, top + .037, z, .372, .259, print, yaw);
    }
    function desk(item: A2Footprint, top: number, onRug: boolean, props: () => void) {
      at(item.x, item.z, 0, () => {
        contact(item.w, item.d, floor + (onRug ? rugHeight : 0) + .006);
        box(0, top - .034, 0, item.w, .068, item.d, oak, .033);
        box(0, top - .109, 0, item.w - .14, .087, item.d - .14, edge, .013);
        const legTop = top - .13, legHeight = legTop - floor;
        for (const side of [-1, 1]) for (const end of [-1, 1]) {
          const x = side * (item.w / 2 - .126), z = end * (item.d / 2 - .112);
          details.drum(x, floor + legHeight / 2, z, .058, legHeight, .058, 0x526157);
          details.drum(x, floor + .022, z, .068, .043, .068, 0x323d36);
        }
        props();
      });
    }
    function chair(item: A2Footprint & { yaw: number }, onRug: boolean) {
      at(item.x, item.z, item.yaw, () => {
        contact(item.w, item.d, floor + (onRug ? rugHeight : 0) + .006);
        box(0, floor + .39, -.023, .505, .095, .445, seat, .045);
        box(0, floor + .665, .24, .494, .25, .058, seat, .028);
        box(0, floor + .75, .272, .405, .014, .008, seatPiping, .004);
        for (const x of [-.22, .22]) {
          details.drum(x, floor + .185, -.179, .041, .37, .044, 0x4a5c58);
          details.drum(x, floor + .317, .203, .045, .634, .047, 0x4a5c58);
          for (const z of [-.179, .203]) details.drum(x, floor + .02, z, .055, .039, .055, 0x303c37);
        }
      });
    }

    const top = floor + .75;
    for (const table of A2_TABLES) {
      desk(table, top, true, () => {
        for (const side of [-1, 1]) for (const end of [-1, 1]) {
          const x = side * .49, z = end * .258;
          const variant = table.column + table.row * 3 + side + end * 2 + 4;
          if (variant % 7 === 0) flatPrint(x, top + .006, z, .41, .269, mapPrint, end * .12);
          else if (variant % 5 === 0) notebook(x, top, z, bindings[variant % bindings.length]);
          else openBook(x, top, z, end < 0 ? Math.PI : 0);
          details.drum(x + .28, top + .012, z, .020, .205, .020, 0xd7a04b, 0, end * .06, Math.PI / 2);
        }
      });
      for (const adjacent of table.chairs) chair(adjacent, true);
    }
    const teacherTop = floor + .81;
    desk(A2_TEACHER_DESK, teacherTop, false, () => {
      notebook(-.34, teacherTop, .034, blue);
      openBook(.43, teacherTop, .018, Math.PI);
      details.pot(-.81, teacherTop + .073, -.24, .20, .146, .20, 0xd9c6a5);
      for (let i = 0; i < 7; i++) {
        const angle = i * 2.4, x = -.81 + Math.sin(angle) * .12, z = -.24 + Math.cos(angle) * .105;
        details.leaf(x, teacherTop + .19 + (i % 3) * .05, z, .14, .065, .118, i % 2 ? 0x80965f : 0xa6a76a, .28, angle, .42);
        if (i % 2) details.globe(x, teacherTop + .282 + (i % 3) * .028, z, .049, .043, .049, 0xf4ead2);
      }
    });
    chair(A2_TEACHER_CHAIR, false);

    function storage(item: A2Footprint & { yaw: number; h: number }, openShelves: boolean, dress: (top: number) => void) {
      at(item.x, item.z, item.yaw, () => {
        const { w, d, h } = item, top = floor + h;
        contact(w, d);
        box(0, top - .024, 0, w, .048, d, oak, .017);
        box(0, floor + .093, 0, w - .06, .17, d - .044, edge, .008);
        if (openShelves) {
          box(0, floor + h / 2, -d / 2 + .046, w - .05, h - .06, .050, edge);
          const bays = Math.round(w / .76), gap = (w - .066) / bays;
          for (let i = 0; i <= bays; i++) box(-w / 2 + .033 + i * gap, floor + h / 2, -.012, .052, h - .055, d - .044, oak);
          const shelfY = floor + .43;
          box(0, shelfY, -.015, w - .068, .045, d - .037, oak);
          for (let i = 0; i < bays; i++) for (let j = 0; j < 4; j++) {
            const height = .18 + (j % 3) * .023;
            box(-w / 2 + .13 + i * gap + j * .106, shelfY + .023 + height / 2, -.027, .081, height, .212, bindings[(i + j) % bindings.length]);
          }
        } else {
          box(0, floor + h / 2, -.011, w - .055, h - .055, d - .055, edge, .01);
          const doors = Math.round(w / .60), gap = (w - .058) / doors;
          for (let i = 0; i < doors; i++) {
            const x = -w / 2 + .029 + gap * (i + .5);
            box(x, floor + h * .54, d / 2 - .025, gap - .023, h - .19, .041, oak, .009);
            details.block(x, top - .178, d / 2 - .008, .084, .025, .018, 0xb29966);
          }
        }
        dress(top);
      });
    }
    storage(A2_STORAGE.maps, false, height => {
      flatPrint(-.92, height + .006, -.007, .57, .414, mapPrint, .02);
      notebook(1.06, height, -.013, olive, .32, .316);
      details.drum(.16, height + .064, .04, .121, .75, .121, 0xdcc6a3, Math.PI / 2);
      details.drum(.16, height + .064, .04, .132, .036, .132, 0x9e805b, Math.PI / 2);
    });
    for (const shelf of [A2_STORAGE.westBooks, A2_STORAGE.eastBooks]) {
      storage(shelf, true, height => {
        notebook(-shelf.w * .26, height, 0, linen, .31, .245);
        notebook(-shelf.w * .26, height + .046, 0, blue, .29, .230);
        notebook(shelf.w * .27, height, 0, rust, .31, .235);
      });
    }
    for (const cupboard of [A2_STORAGE.westCupboard, A2_STORAGE.eastCupboard]) storage(cupboard, false, () => {});
    finishBatches(interior, fittings);
    interior.add(details.finish());
    return interior;
  }
  return { structure, furnish };
}
