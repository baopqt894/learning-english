import {PLANT_LAB,PLANT_OBSTACLES} from './plant-lab-layout.ts';
import {LIGHT_LAB,LIGHT_OBSTACLES} from './light-lab-layout.ts';
import {demonstrationBays,workshopSupplies,outdoorFacilities} from './campus-detail-layout.ts';
import {studyObstacles} from './group-study-layout.ts';
import {computerLab,computerObstacles,examStations,languageLab,listeningStations,languageFurniture} from './learning-room-layout.ts';
import { landscapeObstacles,nurseryPens } from './campus-landscape-layout.ts';
import { PARK_ZONES, nearbyPark, parkObstacles } from './recreation-park.ts';
import { WORKSHOPS, workshopZones, workshopDisplays, workshopFixtures, workshopFittings, doorwayHalfWidth, nearbyWorkshop, type WorkshopId } from './workshop-wing.ts';
import { READING_PAVILION, READING_APPROACH, READING_TABLES, READING_SEATS, BOOKCASES } from './reading-pavilion.ts';
import { DINING_HALL, diningLayout } from './dining-layout.ts';
import { PITCH_APPROACH, SPORTS_OBSTACLES, STADIUM, STADIUM_FLOORS, TRACK_OUTER_RADIUS, nearbySportsVenue, stadiumDistance } from './sports-layout.ts';
import { CAMPUS_EXTENT, DISTRICT_OBSTACLES, NEW_DISTRICT_ZONES, DISTRICT_AREAS } from './campus-districts-layout.ts';
import { FARM_LAYOUT, FARM_OBSTACLES, SITE_STATIC_OBSTACLES, ADDITIONAL_STATIC_OBSTACLES, FIXED_SITE_OBSTACLES } from './campus-spaces.ts';
import { DORMITORY_B, DORMITORY_OBSTACLES, DORMITORY_WALL } from './dormitory-layout.ts';
import { HALL_OBSTACLES, MULTIPURPOSE_HALL, hallFloorHeight, hallPoint } from './multipurpose-hall-layout.ts';
import { A1_DESKS, A1_FIXTURES, A1_STUDY_CHAIR, A1_STUDY_DESK, CLASSROOM_A1, a1World } from './classroom-a1-layout.ts';
import { A2_FIXTURES, A2_TABLES, CLASSROOM_A2, a2World } from './classroom-a2-layout.ts';
import { LIBRARY, LIBRARY_OBSTACLES, LIBRARY_FLOOR, inLibrary } from './library-layout.ts';
import {KITCHEN,KITCHEN_OBSTACLES} from './kitchen-layout.ts';
export type MapPoint = { x: number; z: number };
export const MAP_BOUNDS = CAMPUS_EXTENT;
export const CORE_BUILDINGS = [
  { x: 0, z: -11.5, w: 13.5, d: 5, h: 4.6, roof: 0x9f4936 },
  LIBRARY,
  { x: 9.5, z: -4.2, w: 7.5, d: 5.5, h: 3.2, roof: 0x526f50 },
];
type Building = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  name: string;
  roof: number;
  kind:
    | "housing"
    | "classroom"
    | "computer"
    | "language"
    | "dining"
    | "hall"
    | "pavilion" | WorkshopId;
};
export const EXPANSION_BUILDINGS: Building[] = [
  {
    x: -28,
    z: -13,
    w: 16,
    d: 9,
    h: 5.2,
    name: "NHÀ Ở HỌC VIÊN A",
    roof: 0x956044,
    kind: "housing",
  },
  DORMITORY_B,
  CLASSROOM_A1,
  CLASSROOM_A2,
  computerLab,
  languageLab,
  DINING_HALL,
  MULTIPURPOSE_HALL,
  READING_PAVILION,
  ...WORKSHOPS,
];
export const EXPLORATION_ZONES = [
  ...NEW_DISTRICT_ZONES,
  ...workshopZones, ...PARK_ZONES,
  {
    id: "dormitory",
    name: "Khu nội trú",
    english: "Dormitory",
    x: -28,
    z: 4,
    icon: "school",
    color: "#b9a474",
  },
  {
    id: "classrooms",
    name: "Phòng học A1",
    english: "Classroom A1",
    ...a1World({ x: 0, z: 3 }),
    icon: "book",
    color: "#c18d72",
  },
  {
    id: "classroom-b",
    name: "Phòng học A2",
    english: "Classroom A2",
    x: 11,
    z: -22,
    icon: "book",
    color: "#c18d72",
  },
  {
    id: "computer",
    name: "Phòng tin học",
    english: "Computer lab",
    ...examStations[8].approach,
    icon: "computer",
    color: "#7faab2",
  },
  {
    id: "language",
    name: "Phòng ngoại ngữ",
    english: "Language lab",
    ...listeningStations[3].approach,
    icon: "sound",
    color: "#b6bc7d",
  },
  {
    id: "dining",
    name: "Nhà ăn",
    english: "Dining hall",
    x: -29,
    z: 20,
    icon: "food",
    color: "#d2a16c",
  },
  {
    id: "hall",
    name: "Nhà đa năng",
    english: "Multipurpose hall",
    ...hallPoint(0, 10.85),
    icon: "school",
    color: "#87ada0",
  },
  {
    id: "sports",
    name: "Sân bóng đá",
    english: "Football field",
    ...PITCH_APPROACH,
    icon: "ball",
    color: "#86ac78",
  },
  {
    id: "garden",
    name: "Vườn đọc sách",
    english: "Reading garden",
    ...READING_APPROACH,
    icon: "leaf",
    color: "#97b990",
  },
  {id:"vegetable-garden",name:"Khu tăng gia",english:"Vegetable garden",x:FARM_LAYOUT.gate.approach.x,z:FARM_LAYOUT.gate.approach.z,icon:"leaf",color:"#7c9950"},
] as const;
export type ZoneId = (typeof EXPLORATION_ZONES)[number]["id"];
export const ZONE_ART: Partial<Record<ZoneId, number>> = {
  classrooms: 0,
  "classroom-b": 0,
  computer: 1,
  language: 2,
  dormitory: 3,
  dining: 4,
  hall: 5,
};
export const isOpenRoom = (b: Building) =>
  b.kind !== "housing" || b === DORMITORY_B;
/** Furniture positions are shared by rendering and navigation. A clear centre aisle connects every room to its door. */
type Furniture = MapPoint & {
  w: number;
  d: number;
  kind: Building["kind"];
};
export const ROOM_FURNITURE = EXPANSION_BUILDINGS.filter(
  isOpenRoom,
).flatMap<Furniture>((b) => {
  if (b === CLASSROOM_A1) return A1_DESKS.map(({ x, z, w, d }) => a1World({ x, z, w, d, kind: b.kind }));
  if (b === CLASSROOM_A2) return A2_TABLES.map(({ x, z, w, d }) => a2World({ x, z, w, d, kind: b.kind }));
  if (WORKSHOPS.some(workshop => workshop.kind === b.kind)) return [];
  if (b.kind === 'housing' || b.kind === 'pavilion' || b.kind === 'hall') return [];
  if (b.kind === 'language' || b.kind === 'computer') return [];
  if (b.kind === "dining") return diningLayout(b).tables.map(t=>({...t,kind:"dining" as const}));
  const rows = b.d>=10?4:3;
  return Array.from({ length: rows * 2 }, (_, i) => ({
    x: b.x + (i % 2 ? 1 : -1) * b.w * 0.28,
    z: b.z - b.d / 2 + 1.8 + Math.floor(i / 2) * 1.8,
    w: 2.4,
    d: 0.8,
    kind: b.kind,
  }));
});
export const STUDY_DESK = a1World(A1_STUDY_DESK);
export const STUDY_POSITION = a1World({ x: A1_STUDY_CHAIR.x, z: A1_STUDY_CHAIR.z });
export const STUDY_APPROACH = a1World({ x: -.38, z: A1_STUDY_CHAIR.z });
export const ROOM_FIXTURES=EXPANSION_BUILDINGS.filter(isOpenRoom).flatMap(b=>b===CLASSROOM_A2?A2_FIXTURES:b===CLASSROOM_A1?A1_FIXTURES:b.kind==='dining'?Object.values(diningLayout(b).stations):b.kind==='classroom'?[{x:b.x,z:b.z-b.d/2+.9,w:1.5,d:.7}]:[]);
export const CORE_FRONT_FIXTURES=[{x:CORE_BUILDINGS[2].x,z:CORE_BUILDINGS[2].z+CORE_BUILDINGS[2].d/2+.5,w:2.85,d:.85}];
export const MAP_OBSTACLES = [
  ...demonstrationBays,...workshopSupplies,...outdoorFacilities,
  ...computerObstacles,
  ...studyObstacles, ...SPORTS_OBSTACLES, ...workshopDisplays, ...workshopFixtures, ...workshopFittings, ...parkObstacles, ...landscapeObstacles,
  ...EXPANSION_BUILDINGS.filter(b=>b.kind==='language').flatMap(b=>languageFurniture.map(f=>({...f,x:b.x+f.x,z:b.z+f.z}))),
  ...CORE_FRONT_FIXTURES, ...HALL_OBSTACLES, ...KITCHEN_OBSTACLES, ...LIGHT_OBSTACLES, ...PLANT_OBSTACLES,
  ...ROOM_FIXTURES, ...BOOKCASES, ...READING_TABLES, ...READING_SEATS,
  ...DISTRICT_OBSTACLES,
  ...SITE_STATIC_OBSTACLES, ...ADDITIONAL_STATIC_OBSTACLES, ...FIXED_SITE_OBSTACLES,
  ...FARM_OBSTACLES, ...DORMITORY_OBSTACLES,
  ...CORE_BUILDINGS.filter(b=>b!==LIBRARY), ...LIBRARY_OBSTACLES,
  ...EXPANSION_BUILDINGS.filter((b) => !isOpenRoom(b)),
  ...EXPANSION_BUILDINGS.filter(b => isOpenRoom(b) && b.kind !== "hall").flatMap((b) => [
    { x: b.x - b.w / 2, z: b.z, w: b === DORMITORY_B ? DORMITORY_WALL : .2, d: b.d },
    { x: b.x + b.w / 2, z: b.z, w: b === DORMITORY_B ? DORMITORY_WALL : .2, d: b.d },
    { x: b.x, z: b.z - b.d / 2, w: b.w, d: b === DORMITORY_B ? DORMITORY_WALL : .2 },
    ...[-1, 1].map((side) => ({
      x: b.x + side * (b.w / 4 + doorwayHalfWidth(b.kind)/2),
      z: b.z + b.d / 2,
      w: b.w / 2 - doorwayHalfWidth(b.kind),
      d: b === DORMITORY_B ? DORMITORY_WALL : .2,
    })),
  ]),
  ...ROOM_FURNITURE,
];

/** Rendered open-room floors are raised above the outdoor paths. */
export function campusFloorHeight(point:MapPoint){
  if(inLibrary(point)) return LIBRARY_FLOOR;
  const arenaFloor = hallFloorHeight(point.x, point.z);
  if (arenaFloor !== undefined) return arenaFloor;
  for(const b of EXPANSION_BUILDINGS){
    if(!isOpenRoom(b))continue;
    if(Math.abs(point.x-b.x)<b.w/2&&Math.abs(point.z-b.z)<b.d/2)return .31;
    if(Math.abs(point.x-b.x)<b.w/2+.25&&Math.abs(point.z-b.z)<b.d/2+.25)return .25;
  }
  if (point.z < -70) {
    const radius = stadiumDistance(point.x, point.z);
    if (radius < STADIUM.innerRadius) return STADIUM_FLOORS.pitch;
    if (radius <= TRACK_OUTER_RADIUS + .85) return STADIUM_FLOORS.running;
  }
  return .13;
}

// Broad-phase cells keep A* and continuous movement cheap on the larger campus.
const obstacleCells=new Map<string,(typeof MAP_OBSTACLES)[number][]>();
for(const b of MAP_OBSTACLES){for(let x=Math.floor((b.x-b.w/2-.4)/4);x<=Math.floor((b.x+b.w/2+.4)/4);x++)for(let z=Math.floor((b.z-b.d/2-.4)/4);z<=Math.floor((b.z+b.d/2+.4)/4);z++){const key=`${x},${z}`;if(!obstacleCells.has(key))obstacleCells.set(key,[]);obstacleCells.get(key)!.push(b);}}
export function canWalkCampus(x: number, z: number) {
  // The cadet's body fits the approved 0.8 m library aisles; outdoor steering keeps its wider margin.
  const clearance=inLibrary({x,z}) ? .30 : .4;
  return (
    Number.isFinite(x) &&
    Number.isFinite(z) &&
    x > MAP_BOUNDS.minX &&
    x < MAP_BOUNDS.maxX &&
    z > MAP_BOUNDS.minZ &&
    z < MAP_BOUNDS.maxZ &&
    !(obstacleCells.get(`${Math.floor(x/4)},${Math.floor(z/4)}`)||[]).some(
      (b) =>
        Math.abs(x - b.x) < b.w / 2 + clearance && Math.abs(z - b.z) < b.d / 2 + clearance,
    )
  );
}
export type CampusPosition = MapPoint & { heading: number };
export function restoreCampusPosition(value: unknown): CampusPosition | undefined {
  if (!value || typeof value !== 'object') return;
  const {x,z,heading} = value as Partial<CampusPosition>;
  if (typeof x === 'number' && typeof z === 'number' && canWalkCampus(x,z))
    return {x,z,heading: typeof heading === 'number' && Number.isFinite(heading) ? heading : 0};
}

export function canWalkSegment(a: MapPoint, b: MapPoint) {
  if (!canWalkCampus(a.x, a.z) || !canWalkCampus(b.x, b.z)) return false;
  const dx = b.x - a.x, dz = b.z - a.z;
  function crosses(box: (typeof MAP_OBSTACLES)[number]) {
    const x = a.x - box.x, z = a.z - box.z;
    const clearance = inLibrary(a) && inLibrary(b) ? .30 : .4;
    const halfW = box.w / 2 + clearance, halfD = box.d / 2 + clearance;
    if ((!dx && Math.abs(x) >= halfW) || (!dz && Math.abs(z) >= halfD)) return false;
    const tx1 = dx ? (-halfW - x) / dx : -Infinity, tx2 = dx ? (halfW - x) / dx : Infinity;
    const tz1 = dz ? (-halfD - z) / dz : -Infinity, tz2 = dz ? (halfD - z) / dz : Infinity;
    return Math.max(0, Math.min(tx1, tx2), Math.min(tz1, tz2)) <
      Math.min(1, Math.max(tx1, tx2), Math.max(tz1, tz2));
  }
  const minX = Math.floor(Math.min(a.x, b.x) / 4), maxX = Math.floor(Math.max(a.x, b.x) / 4);
  const minZ = Math.floor(Math.min(a.z, b.z) / 4), maxZ = Math.floor(Math.max(a.z, b.z) / 4);
  if ((maxX - minX + 1) * (maxZ - minZ + 1) > 24) return !MAP_OBSTACLES.some(crosses);
  for (let x = minX; x <= maxX; x++) for (let z = minZ; z <= maxZ; z++) {
    if (obstacleCells.get(`${x},${z}`)?.some(crosses)) return false;
  }
  return true;
}

/** Distance per frame follows elapsed time; a resumed tab never catches up its entire absence. */
export function campusTravelSeconds(elapsed: number) {
  return Math.min(.35, Math.max(0, elapsed));
}

export function moveCampusAvatar(position: MapPoint, dx: number, dz: number, elapsed: number, running: boolean) {
  const magnitude = Math.hypot(dx, dz);
  const distance = campusTravelSeconds(elapsed) * (running ? 9 : 5);
  if (!magnitude || !distance) return;
  const moveX = dx / magnitude * distance, moveZ = dz / magnitude * distance;
  const target = {x: position.x + moveX, z: position.z + moveZ};
  if (canWalkSegment(position, target)) {
    position.x = target.x;
    position.z = target.z;
    return;
  }
  // Resolve contact in short steps so diagonal input can slide along a wall or past a corner.
  const steps = Math.ceil(distance / .25);
  const stepX = moveX / steps, stepZ = moveZ / steps;
  for (let i = 0; i < steps; i++) {
    target.x = position.x + stepX;
    target.z = position.z + stepZ;
    if (!canWalkSegment(position, target)) {
      target.z = position.z;
      if (!stepX || !canWalkSegment(position, target)) {
        target.x = position.x;
        target.z += stepZ;
        if (!stepZ || !canWalkSegment(position, target)) break;
      }
    }
    position.x = target.x;
    position.z = target.z;
  }
}

/** Follow the planned segments exactly, including tight turns along walls. */
export function advanceCampusRoute(position: MapPoint, route: MapPoint[], budget: number) {
  while (route.length && budget > 0) {
    const waypoint = route[0];
    const dx = waypoint.x - position.x, dz = waypoint.z - position.z;
    const distance = Math.hypot(dx, dz);
    const arrives = distance <= budget;
    const nextX = arrives ? waypoint.x : position.x + (dx / distance) * budget;
    const nextZ = arrives ? waypoint.z : position.z + (dz / distance) * budget;
    if (!canWalkCampus(nextX, nextZ)) { route.length = 0; return; }
    position.x = nextX;
    position.z = nextZ;
    if (!arrives) return;
    route.shift();
    budget -= distance;
  }
}

/** Route across the campus and resolve narrow indoor passages on a finer grid. */
export function findCampusPath(from: MapPoint, to: MapPoint): MapPoint[] {
  if (!canWalkCampus(from.x, from.z) || !canWalkCampus(to.x, to.z)) return [];
  if (canWalkSegment(from, to)) return [{ ...to }];
  const departureRoom = roomWithFineGrid(from), arrivalRoom = roomWithFineGrid(to);
  if (departureRoom !== DORMITORY_B && arrivalRoom !== DORMITORY_B &&
      departureRoom !== CLASSROOM_A1 && arrivalRoom !== CLASSROOM_A1 &&
      departureRoom !== CLASSROOM_A2 && arrivalRoom !== CLASSROOM_A2 &&
      departureRoom !== computerLab && arrivalRoom !== computerLab &&
      departureRoom !== languageLab && arrivalRoom !== languageLab &&
      departureRoom !== LIBRARY && arrivalRoom !== LIBRARY &&
      departureRoom !== DINING_HALL && arrivalRoom !== DINING_HALL &&
      departureRoom !== KITCHEN && arrivalRoom !== KITCHEN &&
      departureRoom !== LIGHT_LAB && arrivalRoom !== LIGHT_LAB &&
      departureRoom !== PLANT_LAB && arrivalRoom !== PLANT_LAB) {
    const route = findGridPath(from, to);
    if (route.length || (!departureRoom && !arrivalRoom)) return route;
  }
  if (departureRoom === arrivalRoom) return findGridPath(from, to, departureRoom);
  const porch = (room: FineGridRoom) => ({ x: room.x, z: room.z + room.d / 2 + .75 });
  const exit = departureRoom ? porch(departureRoom) : from;
  const entry = arrivalRoom ? porch(arrivalRoom) : to;
  const departure = departureRoom ? findGridPath(from, exit, departureRoom) : [];
  const campus = findGridPath(exit, entry);
  const arrival = arrivalRoom ? findGridPath(entry, to, arrivalRoom) : [];
  if (!campus.length || (departureRoom && !departure.length) || (arrivalRoom && !arrival.length)) return [];
  return [...departure, ...campus, ...arrival];
}

type FineGridRoom = typeof DORMITORY_B | typeof MULTIPURPOSE_HALL | typeof CLASSROOM_A1 | typeof CLASSROOM_A2 | typeof computerLab | typeof languageLab | typeof LIBRARY | typeof DINING_HALL | typeof KITCHEN | typeof LIGHT_LAB | typeof PLANT_LAB;
function roomWithFineGrid(point: MapPoint) {
  return [DORMITORY_B, MULTIPURPOSE_HALL, CLASSROOM_A1, CLASSROOM_A2, computerLab, languageLab, LIBRARY, DINING_HALL,KITCHEN,LIGHT_LAB,PLANT_LAB].find(room =>
    Math.abs(point.x - room.x) < room.w / 2 && Math.abs(point.z - room.z) < room.d / 2
  );
}

/** A peer can turn around furniture between two network samples. Limit work per update. */
export function nearbyPeerDetour(from: MapPoint, to: MapPoint) {
  const room = roomWithFineGrid(from);
  if (room !== roomWithFineGrid(to)) return [];
  for (const corner of [{x:to.x,z:from.z}, {x:from.x,z:to.z}]) {
    if (canWalkSegment(from,corner) && canWalkSegment(corner,to)) return [corner,to];
  }
  return findGridPath(from, to, room, 320);
}

function findGridPath(from: MapPoint, to: MapPoint, room?: FineGridRoom, maxExpansions = Infinity): MapPoint[] {
  if (canWalkSegment(from, to)) return [{ ...to }];
  const step = !room ? 1 : room === MULTIPURPOSE_HALL ? .25 : .125;
  const inSearchArea = (point: MapPoint) => !room || (
    Math.abs(point.x - room.x) <= room.w / 2 &&
    point.z >= room.z - room.d / 2 && point.z <= room.z + room.d / 2 + 1
  );
  const gridAnchor = (point: MapPoint) => {
    const candidates: MapPoint[] = [];
    for (let dx = -2; dx <= 2; dx++)
      for (let dz = -2; dz <= 2; dz++)
        candidates.push({
          x: (Math.round(point.x / step) + dx) * step,
          z: (Math.round(point.z / step) + dz) * step,
        });
    candidates.sort(
      (a, b) =>
        Math.hypot(a.x - point.x, a.z - point.z) -
        Math.hypot(b.x - point.x, b.z - point.z),
    );
    return candidates.find((p) => inSearchArea(p) && canWalkSegment(point, p));
  };
  const start = gridAnchor(from),
    goal = gridAnchor(to);
  if (!start || !goal) return [];
  type Node = MapPoint & { g: number; f: number };
  const heap: Node[] = [];
  const push = (n: Node) => {
    heap.push(n);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p].f <= n.f) break;
      heap[i] = heap[p];
      i = p;
    }
    heap[i] = n;
  };
  const pop = () => {
    const first = heap[0],
      last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      while (i * 2 + 1 < heap.length) {
        let c = i * 2 + 1;
        if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++;
        if (heap[c].f >= last.f) break;
        heap[i] = heap[c];
        i = c;
      }
      heap[i] = last;
    }
    return first;
  };
  const key = (p: MapPoint) => `${p.x},${p.z}`;
  const scores = new Map<string, number>([[key(start), 0]]);
  const parents = new Map<string, MapPoint>();
  // Exact distance on an empty eight-way grid keeps long routes focused.
  const h = (p: MapPoint) => {
    const dx = Math.abs(p.x-goal.x), dz = Math.abs(p.z-goal.z);
    return Math.max(dx,dz) + (Math.SQRT2-1)*Math.min(dx,dz);
  };
  push({ ...start, g: 0, f: h(start) });
  const directions = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  let expanded = 0;
  while (heap.length && expanded < maxExpansions) {
    const current = pop();
    if (current.g !== scores.get(key(current))) continue;
    expanded++;
    if (current.x === goal.x && current.z === goal.z) {
      const reversed: MapPoint[] = [to];
      let p: MapPoint = goal;
      while (key(p) !== key(start)) {
        reversed.push(p);
        p = parents.get(key(p))!;
      }
      reversed.push(start);
      const raw = [from, ...reversed.reverse()];
      const result: MapPoint[] = [];
      let anchor = 0;
      while (anchor < raw.length - 1) {
        let next = raw.length - 1;
        while (next > anchor + 1 && !canWalkSegment(raw[anchor], raw[next]))
          next--;
        result.push(raw[next]);
        anchor = next;
      }
      return result;
    }
    for (const [dx, dz] of directions) {
      const next = { x: current.x + dx * step, z: current.z + dz * step };
      const g = current.g + step * (dx && dz ? Math.SQRT2 : 1);
      if (!inSearchArea(next)) continue;
      if (g >= (scores.get(key(next)) ?? Infinity) || !canWalkSegment(current, next)) continue;
      scores.set(key(next), g);
      parents.set(key(next), { x: current.x, z: current.z });
      push({ ...next, g, f: g + h(next) });
    }
  }
  return [];
}
export function campusAreaName(point: MapPoint) {
  if(inLibrary(point)) return 'Thư viện';
  for(const [room,area] of [[languageLab,'Phòng ngoại ngữ'],[computerLab,'Phòng tin học']] as const){
    if(Math.abs(point.x-room.x)<room.w/2 && Math.abs(point.z-room.z)<room.d/2)return area;
  }
  const park=nearbyPark(point);
  if(park)return park.name;
  const workshop = nearbyWorkshop(point);
  if (workshop) return workshop.name;
  const venue = nearbySportsVenue(point.x, point.z);
  if (venue === 'track') return 'Đường chạy tiếng Anh';
  if (venue === 'pool') return 'Hồ bơi';
  if (venue === 'field') return 'Sân trò chơi tiếng Anh';
  const trackDistance = stadiumDistance(point.x, point.z);
  if (trackDistance < STADIUM.innerRadius) return 'Sân bóng đá';
  if (trackDistance <= TRACK_OUTER_RADIUS) return 'Đường chạy tiếng Anh';
  if(point.x>=nurseryPens[0].x-7&&point.x<=nurseryPens[1].x+7&&Math.abs(point.z-nurseryPens[0].z)<5)return NEW_DISTRICT_ZONES.find(z=>z.id==='livestock')!.name;
  const district=DISTRICT_AREAS.find(d=>point.x>=d.minX&&point.x<=d.maxX&&point.z>=d.minZ&&point.z<=d.maxZ);
  if(district)return NEW_DISTRICT_ZONES.find(z=>z.id===district.id)!.name;
  const farm = FARM_LAYOUT.bounds;
  if (point.x >= farm.minX && point.x <= farm.maxX && point.z >= farm.minZ && point.z <= farm.maxZ)
    return EXPLORATION_ZONES.find(zone => zone.id === 'vegetable-garden')!.name;
  let nearest: (typeof EXPLORATION_ZONES)[number] | undefined;
  let distance = 12;
  for (const zone of EXPLORATION_ZONES) {
    const d = Math.hypot(point.x - zone.x, point.z - zone.z);
    if (d < distance) {
      distance = d;
      nearest = zone;
    }
  }
  return nearest?.name ?? "Khu trung tâm";
}
