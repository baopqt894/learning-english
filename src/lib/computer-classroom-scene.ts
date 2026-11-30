import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeCampusParts } from './static-campus-batches.ts';
import { sceneryKit } from './campus-scenery-kit';
import { createContactMaterial, seededRandom, worldAlignedUV, type createCampusSurfaces } from './campus-surfaces';
import {
  COMPUTER_DESKTOP, COMPUTER_FLOOR, COMPUTER_REAR_HEIGHT, COMPUTER_SCREEN_HEIGHT, COMPUTER_SCREEN_WIDTH,
  COMPUTER_STATION_OFFSET, computerDesks, computerLab,
  computerStorage, computerTeacherSeat, examStations, teacherDesk,
} from './learning-room-layout';
import { doorwayHalfWidth } from './workshop-wing';

const floor = COMPUTER_FLOOR, top = COMPUTER_DESKTOP;
const ink = 0x263334, frame = 0x496168, ventilation = 0x303b3b;
const nickel = 0xa7ae9d, sage = 0x79b084, cream = 0xe7e0ce, enamelPlate = 0xb0b9ae;
const screenHeight = .445, screenOffset = .214, screenTilt = .19;

function canvasTexture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// One atlas covers all 32 display faces. In a high view their upright panels are foreshortened.
function desktopScreens() {
  const cellW = 256, cellH = 128, columns = 8;
  const width = columns * cellW, height = Math.ceil(examStations.length / columns) * cellH;
  const vertices: number[] = [], uvs: number[] = [];
  const texture = canvasTexture(width, height, ctx => {
    for (const [index, station] of examStations.entries()) {
      const left = (index % columns) * cellW, upper = Math.floor(index / columns) * cellH;
      ctx.save();
      ctx.translate(left, upper);
      const gradient = ctx.createLinearGradient(0, 0, 256, 128);
      gradient.addColorStop(0, '#4b8186');
      gradient.addColorStop(1, '#224954');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, cellW, cellH);
      ctx.fillStyle = '#bad3c5';
      ctx.fillRect(0, 0, cellW, 14);
      ctx.fillStyle = '#234b52';
      ctx.fillRect(0, 14, 36, cellH - 14);
      ctx.fillStyle = '#d8e9d8';
      for (const y of [28, 47, 66]) ctx.fillRect(10, y, 14, 7);
      ctx.fillStyle = '#e5ede0';
      ctx.fillRect(52, 30, 178, 65);
      ctx.fillStyle = '#294e54';
      ctx.font = 'bold 23px sans-serif';
      ctx.fillText(station.id, 64, 58);
      ctx.font = '13px sans-serif';
      ctx.fillText('English practice', 64, 80);
      ctx.fillStyle = '#a4c6b1';
      ctx.fillRect(53, 106, 75 + (index % 4) * 19, 7);
      ctx.restore();

      const x = station.x - computerLab.x, z = station.z - computerLab.z - screenOffset;
      const high = COMPUTER_SCREEN_HEIGHT / 2 - .032, low = -high;
      const halfScreen = COMPUTER_SCREEN_WIDTH / 2 - .035;
      const u0 = (left + 1) / width, u1 = (left + cellW - 1) / width;
      const v0 = 1 - (upper + cellH - 1) / height, v1 = 1 - (upper + 1) / height;
      for (const [dx, y, u, v] of [
        [-halfScreen, low, u0, v0], [halfScreen, low, u1, v0], [halfScreen, high, u1, v1],
        [-halfScreen, low, u0, v0], [halfScreen, high, u1, v1], [-halfScreen, high, u0, v1],
      ]) {
        // Apply the same rotation as the screen housing, offset just in front of its glass.
        vertices.push(x + dx, top + screenHeight + y * Math.cos(screenTilt) + .040 * Math.sin(screenTilt),
          z - y * Math.sin(screenTilt) + .040 * Math.cos(screenTilt));
        uvs.push(u, v);
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
}

export function createComputerClassroom(finish: ReturnType<typeof createCampusSurfaces>) {
  const structure = new THREE.Group(), interior = new THREE.Group();
  structure.name = 'Computer lab · cutaway';
  interior.name = 'Computer lab · 32 desktop stations';
  for (const group of [structure, interior]) group.position.set(computerLab.x, 0, computerLab.z);
  const { w, d, kind } = computerLab, north = -d / 2, south = d / 2;
  const door = doorwayHalfWidth(kind), kit = sceneryKit('Computer lab · furniture and equipment');
  const plaster = finish('stucco', 0xe7d8bf), threshold = finish('stone', 0xd5c5a9);
  const cap = new THREE.MeshStandardMaterial({ color: 0x466366, roughness: .79 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xbab09b, roughness: .83 });
  const tilePattern = canvasTexture(192, 192, ctx => {
    ctx.fillStyle = '#bcb4a9';
    ctx.fillRect(0, 0, 192, 192);
    ctx.fillStyle = '#ddd5c7';
    ctx.fillRect(1, 1, 190, 190);
    const random = seededRandom(52913);
    for (let i = 0; i < 2350; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(126,116,103,.18)' : 'rgba(255,249,231,.29)';
      ctx.fillRect(random() * 192, random() * 192, .5 + random() * 1.4, .5 + random());
    }
  });
  tilePattern.wrapS = tilePattern.wrapT = THREE.RepeatWrapping;
  const tiles = new THREE.MeshStandardMaterial({ color: 0xefe6d8, map: tilePattern, roughness: .91 });
  const benchFloor = tiles.clone();
  benchFloor.color.setHex(0xb5beb6);
  const floorSeam = new THREE.MeshStandardMaterial({ color: 0x889b94, roughness: .91 });
  const grain = canvasTexture(384, 192, ctx => {
    ctx.fillStyle = '#e8d4b9';
    ctx.fillRect(0, 0, 384, 192);
    const random = seededRandom(6013);
    for (let i = 0; i < 265; i++) {
      const y = random() * 192, bend = (random() - .5) * 18;
      ctx.strokeStyle = i % 3 ? 'rgba(120,82,51,.13)' : 'rgba(253,238,204,.46)';
      ctx.lineWidth = .3 + random() * 1.3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(96, y + bend, 269, y - bend * .4, 384, y + bend * .2);
      ctx.stroke();
    }
  });
  const oak = new THREE.MeshStandardMaterial({ color: 0xffecd2, map: grain, roughness: .76 });
  const cushion = new THREE.MeshStandardMaterial({ color: 0x527a79, roughness: .89 });
  const edging = new THREE.MeshStandardMaterial({ color: 0x88a7a0, roughness: .83 });
  const contact = createContactMaterial();
  contact.opacity = .64;
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function batch(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const parts = batches.get(material) ?? [];
    parts.push(geometry);
    batches.set(material, parts);
  }
  function rounded(x: number, y: number, z: number, w: number, h: number, d: number, r: number, material: THREE.Material) {
    batch(new RoundedBoxGeometry(w, h, d, 2, r).translate(x, y, z), material);
  }
  function softShadow(x: number, z: number, w: number, d: number) {
    batch(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, floor + .005, z), contact);
  }
  function roomBox(x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    const origin = new THREE.Vector3(x, y, z);
    const isFloor = material === tiles || material === benchFloor || material === floorSeam;
    worldAlignedUV(geometry, origin, isFloor ? 1.03 : 1.25);
    const object = new THREE.Mesh(geometry, material);
    object.position.copy(origin);
    object.castShadow = !isFloor;
    object.receiveShadow = material === threshold;
    structure.add(object);
  }

  roomBox(0, floor - .042, 0, w, .084, d, tiles);
  // Flush antistatic flooring over the cable distribution area under each bank.
  for (const side of [-1, 1]) {
    roomBox(side * 5.20, floor + .001, -.14, 8.20, .002, 17.66, benchFloor);
    for (const edge of [-1, 1])
      roomBox(side * 5.20 + edge * 4.09, floor + .002, -.14, .033, .002, 17.66, floorSeam);
  }
  roomBox(0, floor + COMPUTER_REAR_HEIGHT / 2, north, w, COMPUTER_REAR_HEIGHT, .20, plaster);
  roomBox(0, floor + COMPUTER_REAR_HEIGHT, north, w + .22, .075, .242, cap);
  roomBox(0, floor + .095, north + .104, w - .20, .14, .024, trim);
  const deskRows = new Set(computerDesks.map(desk => desk.z));
  for (const side of [-1, 1]) {
    const x = side * w / 2, wingWidth = w / 2 - door;
    const frontX = side * (w / 4 + door / 2);
    roomBox(x, floor + .57, 0, .2, 1.14, d, plaster);
    roomBox(x, floor + 1.14, 0, .242, .075, d, cap);
    roomBox(x - side * .104, floor + .10, 0, .024, .14, d - .24, trim);
    kit.block(x - side * .145, floor + .30, -.24, .078, .116, 19.45, 0xabb5a8);
    for (const z of deskRows) {
      kit.block(x - side * .188, floor + .30, z - .63, .063, .166, .296, enamelPlate);
      for (const dz of [-.06, .06])
        kit.block(x - side * .224, floor + .30, z - .63 + dz, .016, .046, .050, ventilation);
    }
    roomBox(frontX, floor + .32, south, wingWidth, .64, .20, plaster);
    roomBox(frontX, floor + .64, south, wingWidth, .068, .244, cap);
    roomBox(side * door, floor + .36, south, .18, .72, .22, trim);
  }
  roomBox(0, floor - .107, south + .48, door * 2 + .18, .135, .91, threshold);
  for (const side of [-1, 1]) for (const z of deskRows) {
    roomBox(side * 5.66, floor + .003, z - .51, 9.05, .002, .058, floorSeam);
    roomBox(side * 5.19, floor + .004, z - .51, .164, .002, .113, floorSeam);
  }

  function furnish() {
    function desk(item: typeof teacherDesk, height: number) {
      const { x, z, w, d } = item;
      rounded(x, height - .037, z, w, .074, d, .035, oak);
      softShadow(x, z, w + .26, d + .27);
      for (const side of [-1, 1]) {
        const leg = x + side * (w / 2 - .16);
        kit.block(leg, floor + .34, z, .09, .68, d - .16, frame);
        for (const edge of [-1, 1])
          kit.block(leg, floor + .032, z + edge * (d / 2 - .14), .13, .063, .14, ink);
      }
      kit.block(x, height - .17, z - .21, w - .26, .20, .54, frame);
      kit.block(x, height - .219, z + d / 2 - .197, w - .32, .176, .092, frame);
    }

    function chair(x: number, z: number, facing: -1 | 1) {
      softShadow(x, z, 1.03, 1.03);
      rounded(x, floor + .46, z, .674, .114, .624, .053, cushion);
      rounded(x, floor + .790, z + facing * .272, .637, .35, .092, .044, cushion);
      rounded(x, floor + .917, z + facing * .315, .49, .024, .015, .006, edging);
      kit.drum(x, floor + .248, z, .104, .352, .104, nickel);
      kit.drum(x, floor + .105, z, .18, .055, .18, ink);
      for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * .4;
        const dx = Math.sin(angle), dz = Math.cos(angle);
        kit.block(x + dx * .180, floor + .082, z + dz * .180, .062, .046, .365, ink, 0, angle);
        kit.drum(x + dx * .371, floor + .043, z + dz * .371, .078, .067, .078, ink);
      }
      for (const side of [-1, 1]) {
        kit.block(x + side * .21, floor + .616, z + facing * .265, .046, .32, .044, frame);
        kit.block(x + side * .372, floor + .566, z + facing * .012, .045, .215, .049, frame);
        rounded(x + side * .372, floor + .684, z, .090, .052, .304, .024, edging);
      }
    }

    function keyboard(x: number, y: number, z: number, front: -1 | 1) {
      kit.block(x, y + .016, z, .520, .033, .192, ink);
      for (const line of [-1, 0, 1]) for (let key = 0; key < 11; key++) {
        if (line === 1 && key >= 3 && key <= 7) continue;
        kit.block(x - .215 + key * .043, y + .037, z + front * line * .048, .031, .013, .031, 0x515e59);
      }
      kit.block(x, y + .037, z + front * .048, .191, .013, .031, 0x515e59);
    }

    function station(x: number, z: number, y: number, front: -1 | 1) {
      const monitorZ = z - front * screenOffset;
      kit.block(x, y + .021, monitorZ, .223, .042, .18, ink);
      kit.block(x, y + .174, monitorZ, .06, .302, .052, frame);
      kit.block(x, y + screenHeight, monitorZ, COMPUTER_SCREEN_WIDTH, COMPUTER_SCREEN_HEIGHT, .076, ink, 0, 0, -front * screenTilt);
      kit.globe(x + front * .37, y + .221, monitorZ + front * .008, .021, .021, .018, sage);
      const keyZ = z + front * .362;
      keyboard(x, y, keyZ, front);
      kit.block(x + front * .36, y + .006, keyZ, .233, .012, .264, 0x526a66);
      kit.globe(x + front * .36, y + .039, keyZ, .104, .063, .157, ink);
      kit.block(x + front * .36, y + .068, keyZ - front * .025, .009, .011, .031, nickel);
    }

    function headset(x: number, y: number, z: number, direction: 1 | -1) {
      kit.hoop(x, y + .041, z, .221, .226, .082, ink, 0, 0, Math.PI / 2);
      for (const side of [-1, 1]) {
        kit.globe(x + side * .086, y + .032, z + direction * .061, .074, .066, .093, ink);
        kit.globe(x + side * .065, y + .031, z + direction * .067, .048, .060, .079, ventilation);
      }
    }

    function cableCoil(x: number, y: number, z: number, color: number) {
      for (const scale of [1, .84, .68])
        kit.hoop(x, y, z, .225 * scale, .214 * scale, .062, color, 0, 0, Math.PI / 2);
      kit.block(x + .088, y + .004, z + .126, .066, .038, .036, color);
    }

    for (const item of computerDesks) {
      desk(item, top);
      kit.block(item.x, top + .023, item.z - .63, item.w - .14, .047, .136, ink);
      for (const dx of [-COMPUTER_STATION_OFFSET, COMPUTER_STATION_OFFSET]) {
        const x = item.x + dx, z = item.z;
        kit.block(x, top + .051, z - .632, .292, .012, .068, ventilation);
        for (const offset of [-.065, .032]) kit.block(x + offset, top + .059, z - .63, .044, .009, .043, nickel);
        kit.globe(x + .107, top + .061, z - .63, .026, .016, .025, sage);
        kit.block(x, top + .008, z - .448, .019, .016, .253, ink);
        const trayZ = z + item.d / 2 - .25, pcX = x + .39;
        kit.block(pcX, top - .218, trayZ, .33, .15, .278, ink);
        for (let vent = 0; vent < 5; vent++)
          kit.block(pcX - .067 + vent * .031, top - .220, trayZ + .142, .011, .061, .012, 0x5e6a67);
        kit.globe(pcX + .103, top - .194, trayZ + .145, .024, .023, .018, sage);
      }
    }
    for (const [index, pc] of examStations.entries()) {
      const x = pc.x - computerLab.x, z = pc.z - computerLab.z;
      station(x, z, top, 1);
      chair(pc.chair.x - computerLab.x, pc.chair.z - computerLab.z, 1);
      if (index % 4 === 0 || index % 4 === 3) {
        const side = index % 2 ? 1 : -1, rest = x + side * .63;
        kit.block(rest, top + .007, z + .294, .268, .014, .306, 0x687f76);
        headset(rest, top + .014, z + .294, 1);
        kit.block(rest, top + .016, z + .116, .013, .018, .108, ink);
      }
    }
    interior.add(desktopScreens());

    const teacherTop = floor + .82;
    desk(teacherDesk, teacherTop);
    station(teacherDesk.x - .40, teacherDesk.z, teacherTop, -1);
    chair(computerTeacherSeat.x, computerTeacherSeat.z, -1);
    const teacherX = teacherDesk.x, teacherZ = teacherDesk.z;
    kit.block(teacherX, floor + .46, teacherZ + .41, teacherDesk.w - .39, .39, .057, frame);
    kit.block(teacherX + .83, teacherTop + .046, teacherZ, .468, .087, .28, ventilation);
    for (const dx of [-.135, -.048, .048, .135]) for (const dz of [-.06, .022, .082])
      kit.block(teacherX + .83 + dx, teacherTop + .093, teacherZ + dz, .050, .013, .039, cream);
    kit.block(teacherX + 1.37, teacherTop + .018, teacherZ + .39, .183, .034, .075, nickel);
    kit.block(teacherX + 1.37, teacherTop + .037, teacherZ + .39, .094, .012, .027, ink);

    kit.block(0, 1.80, north + .139, 7.56, 1.15, .047, frame);
    kit.block(0, 1.80, north + .174, 7.43, 1.02, .029, 0xe3e1d8);
    kit.block(0, 1.21, north + .225, 7.47, .046, .140, nickel);
    for (const [x, color] of [[2.86, 0x304e65], [2.99, 0xa95840], [3.12, ink]])
      kit.drum(x, 1.247, north + .243, .019, .094, .019, color, Math.PI / 2);
    kit.block(0, 2.52, north + .227, 8.04, .114, .163, nickel);
    kit.block(0, 2.47, north + .322, .072, .068, .32, frame);
    kit.block(0, 2.44, north + .457, .325, .108, .19, cream);
    kit.drum(-.087, 2.44, north + .559, .053, .033, .053, ink, 0, 0, Math.PI / 2);

    const network = computerStorage.network;
    softShadow(network.x, network.z, network.w + .32, 1.17);
    kit.at(network.x, network.z, 0, () => {
      const rackX = -.99, rackHeight = 1.61;
      kit.block(rackX, floor + rackHeight / 2, 0, 1.34, rackHeight, network.d, ink);
      kit.block(rackX, floor + rackHeight - .025, 0, 1.27, .082, network.d - .041, frame);
      for (let i = 0; i < 7; i++) {
        const y = floor + .28 + i * .159;
        kit.block(rackX, y, .451, 1.18, .127, .046, ventilation);
        for (let port = 0; port < 8; port++)
          kit.block(rackX - .322 + port * .067, y, .48, .042, .039, .014, ink);
        for (const dx of [.351, .432])
          kit.globe(rackX + dx, y + .017, .484, .025, .023, .015, i % 2 ? sage : 0x8eae78);
      }
      for (let slot = 0; slot < 8; slot++)
        kit.block(rackX - .36 + slot * .099, floor + rackHeight + .017, -.09, .040, .012, .38, ink);
      kit.block(.672, floor + .634, 0, 2.065, 1.27, network.d, 0xa29c8b);
      for (const dx of [.196, 1.151]) {
        kit.block(dx, floor + .652, .452, .905, 1.151, .059, 0xb4ab95);
        kit.block(dx + (dx < .7 ? .365 : -.365), floor + .831, .491, .039, .156, .035, frame);
        for (let slot = 0; slot < 5; slot++)
          kit.block(dx, floor + .24 + slot * .034, .49, .52, .011, .013, ventilation);
      }
      kit.block(-.99, floor + rackHeight + .202, -.337, .065, .386, .066, nickel);
      kit.block(-.525, floor + rackHeight + .395, -.337, 1.0, .063, .065, nickel);
      kit.block(-.045, floor + rackHeight + .395, -.49, .063, .065, .389, nickel);
    });

    const counterTop = floor + .88;
    function serviceCounter(item: typeof computerStorage.print, furnish: () => void) {
      softShadow(item.x, item.z - .05, item.w + .21, item.d + .27);
      // Local +z is the working front. The south-wall units rotate to open into the room.
      kit.at(item.x, item.z, Math.PI, () => {
        kit.block(0, counterTop - .043, 0, item.w, .086, item.d, 0xb0a28b);
        kit.block(0, floor + .397, -.014, item.w - .08, .797, item.d - .044, 0x8b8678);
        const doorCount = Math.round(item.w / 1.09), panelWidth = (item.w - .08) / doorCount;
        for (let i = 0; i < doorCount; i++) {
          const x = (i - (doorCount - 1) / 2) * panelWidth;
          kit.block(x, floor + .460, item.d / 2 - .02, panelWidth - .026, .694, .039, 0xa59d89);
          kit.block(x, floor + .697, item.d / 2 + .008, .145, .025, .022, frame);
        }
        kit.block(0, counterTop + .055, -item.d / 2 + .033, item.w, .110, .066, 0xa09581);
        for (const x of [-1.90, -.32, 1.48]) {
          kit.block(x, counterTop + .058, -item.d / 2 + .074, .117, .064, .025, ventilation);
          for (const dx of [-.025, .025]) kit.block(x + dx, counterTop + .058, -item.d / 2 + .092, .013, .027, .014, nickel);
        }
        furnish();
      });
    }
    serviceCounter(computerStorage.print, () => {
      const x = 1.85;
      kit.block(x, counterTop + .178, 0, .76, .351, .652, 0xd2d0c3);
      kit.block(x, counterTop + .247, .333, .646, .114, .030, ventilation);
      kit.block(x, counterTop + .139, .333, .628, .082, .029, 0xb3b1a8);
      kit.block(x, counterTop + .383, -.031, .698, .090, .544, 0xe8e4d4);
      kit.block(x + .050, counterTop + .433, -.066, .486, .015, .337, 0xc3c5ba);
      kit.block(x + .050, counterTop + .459, -.151, .430, .048, .165, 0x526561);
      for (const offset of [-.02, .032])
        kit.block(x + .050, counterTop + .486, -.151 + offset, .321, .009, .013, 0x73867d);
      kit.block(x - .227, counterTop + .437, .276, .176, .041, .096, ventilation);
      kit.block(x - .240, counterTop + .462, .274, .116, .013, .045, 0x96b7a9);
      kit.block(x, counterTop + .253, .395, .384, .023, .141, 0xb8b7aa);
      kit.block(.263, counterTop + .019, .009, .447, .039, .353, frame);
      kit.block(.263, counterTop + .045, .009, .386, .028, .284, cream);
      kit.block(-.902, counterTop + .038, 0, .737, .074, .441, ventilation);
      for (const offset of [-.195, .195]) kit.globe(-.902 + offset, counterTop + .096, 0, .108, .073, .173, ink);
      kit.block(-2.132, counterTop + .044, .023, .883, .086, .575, frame);
      for (const z of [-.152, -.026, .1, .226]) {
        kit.block(-2.132, counterTop + .089, z, .827, .010, .106, 0xc9c2ae);
        kit.block(-2.404, counterTop + .098, z, .154, .008, .055, 0x6c8275);
      }
    });

    serviceCounter(computerStorage.maintenance, () => {
      kit.block(1.72, counterTop + .018, 0, 1.70, .034, .70, 0x476863);
      kit.block(2.17, counterTop + .064, .015, .131, .065, .243, 0xc79b3d);
      kit.block(2.17, counterTop + .099, -.032, .095, .013, .088, ink);
      cableCoil(1.72, counterTop + .042, .032, 0x447da9);
      cableCoil(1.30, counterTop + .042, .032, 0x4c5555);
      kit.block(.03, counterTop + .023, 0, .730, .045, .534, ventilation);
      keyboard(.03, counterTop + .046, -.129, 1);
      keyboard(.03, counterTop + .046, .132, 1);
      kit.block(-1.45, counterTop + .022, 0, .862, .043, .400, ink);
      for (const offset of [-.208, .208]) {
        headset(-1.45 + offset, counterTop + .046, -.024, 1);
        kit.globe(-1.45 + offset, counterTop + .049, .173, .028, .012, .022, sage);
      }
      kit.block(-2.65, counterTop + .037, -.008, .766, .072, .472, frame);
      for (const [i, color] of [nickel, 0x46696d, cream].entries()) {
        const x = -2.87 + i * .221;
        kit.block(x, counterTop + .074, -.008, .187, .009, .401, 0x798780);
        kit.block(x, counterTop + .096, .023, .112, .035, .164, color);
        kit.block(x, counterTop + .096, .105, .072, .028, .031, ink);
      }
    });

    function wallCabinet(item: typeof computerStorage.parts, facing: 1 | -1, furnish: () => void) {
      softShadow(item.x, item.z, item.w + .20, item.d + .24);
      const height = floor + .94, alongWall = item.d, depth = item.w;
      // Local +z always opens toward the lab, irrespective of the supporting wall.
      kit.at(item.x, item.z, facing * Math.PI / 2, () => {
        kit.block(0, floor + .44, -.026, alongWall - .04, .88, depth - .045, 0x607775);
        kit.block(0, height - .038, 0, alongWall, .076, depth, 0xb6b6a2);
        kit.block(0, height + .043, -depth / 2 + .035, alongWall - .02, .087, .061, frame);
        for (const x of [-alongWall / 4, alongWall / 4]) {
          kit.block(x, floor + .462, depth / 2 - .026, alongWall / 2 - .045, .73, .046, 0x82918a);
          kit.block(x, floor + .721, depth / 2 + .002, .141, .027, .022, ink);
        }
        furnish();
      });
    }
    const cabinetTop = floor + .94;
    wallCabinet(computerStorage.parts, 1, () => {
      kit.block(-.23, cabinetTop + .016, .053, .982, .032, .579, 0x456b65);
      kit.block(-.31, cabinetTop + .084, .041, .358, .129, .318, ventilation);
      for (let slot = 0; slot < 5; slot++)
        kit.block(-.41 + slot * .044, cabinetTop + .15, .047, .018, .012, .175, 0x667775);
      kit.block(-.103, cabinetTop + .036, .191, .239, .014, .091, nickel);
      for (const x of [.03, .128]) {
        kit.drum(x, cabinetTop + .055, -.03, .041, .187, .041, 0xc2a45d, 0, 0, Math.PI / 2);
        kit.block(x, cabinetTop + .058, .101, .020, .018, .097, ink);
      }
      kit.block(.529, cabinetTop + .03, .045, .361, .059, .498, frame);
      for (const z of [-.12, .044, .208]) {
        kit.block(.529, cabinetTop + .058, z, .304, .011, .132, 0xc0b398);
        kit.block(.482, cabinetTop + .067, z, .121, .014, .066, 0x5a6860);
      }
    });
    wallCabinet(computerStorage.peripherals, -1, () => {
      kit.block(-.37, cabinetTop + .027, .048, .640, .053, .50, ink);
      for (const x of [-.518, -.225]) {
        headset(x, cabinetTop + .054, .034, 1);
        kit.globe(x, cabinetTop + .056, .235, .021, .011, .016, sage);
      }
      kit.block(.337, cabinetTop + .029, .057, .609, .055, .510, 0x7d8e83);
      cableCoil(.229, cabinetTop + .067, .09, 0x447da9);
      kit.block(.485, cabinetTop + .115, .048, .183, .106, .302, ventilation);
      for (const z of [.008, .076, .144])
        kit.block(.497, cabinetTop + .171, z, .069, .010, .014, sage);
    });

    for (const [material, parts] of batches) {
      const geometry = mergeCampusParts(parts);
      parts.forEach(part => part.dispose());
      if (!geometry) continue;
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = material !== contact;
      // In the cutaway, soft contact geometry supplies the visual grounding indoors.
      mesh.receiveShadow = false;
      interior.add(mesh);
    }
    const equipment = kit.finish();
    for (const piece of equipment.children) piece.receiveShadow = false;
    interior.add(equipment);
    return interior;
  }
  return { structure, furnish };
}
