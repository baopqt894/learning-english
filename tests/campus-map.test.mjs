import test from "node:test";
import assert from "node:assert/strict";
import { BADMINTON_COURT, HALL_COURTS, HALL_DEPTH, HALL_EXITS, HALL_WIDTH, MULTIPURPOSE_HALL, hallPoint } from "../src/lib/multipurpose-hall-layout.ts";
import { SPORTS_VENUES } from "../src/lib/sports-layout.ts";
import {
  MAP_BOUNDS, CORE_BUILDINGS,
  EXPLORATION_ZONES,
  MAP_OBSTACLES,
  EXPANSION_BUILDINGS,
  isOpenRoom,
  canWalkCampus,
  canWalkSegment,
  findCampusPath,
  advanceCampusRoute,
  moveCampusAvatar,
  campusAreaName,
  campusFloorHeight,
} from "../src/lib/campus-map.ts";

test("expanded campus triples the previous campus area", () => {
  const area =
    (MAP_BOUNDS.maxX - MAP_BOUNDS.minX) * (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ);
  assert.ok(area / (72 * 60) >= 3);
  assert.equal(canWalkCampus(35.5, 27), true);
  // The relocated eastern tree remains a solid trunk outside the enlarged farm.
  assert.equal(canWalkCampus(35.3, 18.2), true);
  assert.equal(canWalkCampus(40.5,24),false);
  assert.equal(canWalkCampus(37, 0), true);
  assert.equal(canWalkCampus(MAP_BOUNDS.maxX,0),false);
  for (const b of MAP_OBSTACLES) assert.equal(canWalkCampus(b.x, b.z), false);
});

test("rooms have a walkable doorway and centre aisle, solid walls and furniture", () => {
  for (const b of EXPANSION_BUILDINGS.filter(isOpenRoom)) {
    const outside = { x: b.x, z: b.z + b.d / 2 + 1 };
    const inside = b === MULTIPURPOSE_HALL ? hallPoint(0, 10.85) : { x: b.x, z: b.z };
    assert.ok(canWalkSegment(outside, inside), b.name);
    assert.equal(canWalkCampus(b.x + b.w / 2, b.z), false, `${b.name} wall`);
    assert.equal(
      canWalkCampus(b.x, b.z - b.d / 2),
      false,
      `${b.name} rear wall`,
    );
  }
});
test("the enlarged arena has full-size courts and safe routes from its main and side entrances", () => {
  assert.ok(Math.abs(HALL_WIDTH * HALL_DEPTH - 872.16) < 1e-8);
  assert.equal(HALL_COURTS.length, 2);
  assert.equal(BADMINTON_COURT.length, 13.4);
  assert.equal(BADMINTON_COURT.doublesWidth, 6.10);
  assert.ok(Math.abs(HALL_COURTS[1].z - HALL_COURTS[0].z - BADMINTON_COURT.doublesWidth - 2.6) < 1e-8);
  const outside = hallPoint(0, 17.9);
  const approaches = [
    [-17.05, HALL_EXITS.west], [17.05, HALL_EXITS.east],
    [-2.5, HALL_COURTS[0].z], [2.5, HALL_COURTS[0].z],
    [-2.5, HALL_COURTS[1].z], [2.5, HALL_COURTS[1].z],
    [-8.55, 12.86], [5.1, 12.03], [10.7, 0], [13.35, -11.45], [0, -11.25],
  ];
  for (const [x, z] of approaches) {
    const destination = hallPoint(x, z);
    for (const [from, to] of [[outside, destination], [destination, outside]]) {
      const route = findCampusPath(from, to);
      assert.deepEqual(route.at(-1), to, `${x}, ${z}`);
      for (const [i, point] of route.entries()) assert.ok(canWalkSegment(route[i - 1] ?? from, point));
    }
  }
  for (const z of Object.values(HALL_EXITS)) {
    const side = z === HALL_EXITS.west ? -1 : 1;
    assert.ok(canWalkSegment(hallPoint(side * 14.8, z), hallPoint(side * 17.05, z)));
  }
  assert.ok(campusFloorHeight(hallPoint(0, -11.25)) > campusFloorHeight(hallPoint(0, -9.5)));
  for (const court of HALL_COURTS) {
    assert.ok(!canWalkSegment(hallPoint(-3, court.z), hallPoint(3, court.z)));
  }
});
test("every new district and existing NPC can be reached from every other destination", () => {
  const points = [
    { x: 0, z: 6 },
    { x: -1, z: 4 },
    { x: -6, z: -1 },
    { x: 6, z: 2 },
    ...EXPLORATION_ZONES.map((z) => ({ x: z.x, z: z.z })),
  ];
  for (const from of points)
    for (const to of points) {
      const path = findCampusPath(from, to);
      assert.ok(path.length, `${JSON.stringify(from)} → ${JSON.stringify(to)}`);
      let previous = from;
      for (const point of path) {
        assert.ok(canWalkSegment(previous, point));
        previous = point;
      }
      assert.deepEqual(path.at(-1), to);
    }
});
test("routes go around the main school building and reject blocked targets", () => {
  const from = { x: 0, z: 6 },
    to = { x: 0, z: -18 };
  assert.equal(canWalkSegment(from, to), false);
  assert.ok(findCampusPath(from, to).length > 1);
  assert.deepEqual(findCampusPath(from, {x:CORE_BUILDINGS[0].x,z:CORE_BUILDINGS[0].z}), []);
  assert.deepEqual(findCampusPath(from, { x: MAP_BOUNDS.maxX+10, z: 0 }), []);
});

test("navigation can leave a valid fractional position beside furniture", () => {
  const from = { x: 22.51, z: -23 },
    to = { x: 0, z: 6 };
  assert.ok(canWalkCampus(from.x, from.z));
  const path = findCampusPath(from, to);
  assert.ok(path.length);
  let previous = from;
  for (const step of path) {
    assert.ok(canWalkSegment(previous, step));
    previous = step;
  }
  assert.deepEqual(path.at(-1), to);
});

test("auto-walk reaches the track from the precise A1 positions that stuck at the wall", () => {
  const finish = SPORTS_VENUES.track.approach;
  for (const z of [-22, -21.94, -21.96]) {
    for (const fps of [30, 55, 60, 120]) {
      const position = { x: -9, z };
      const route = findCampusPath(position, finish);
      assert.ok(route.length);
      for (let i = 0; i < fps * 15 && route.length; i++) {
        advanceCampusRoute(position, route, 6 / fps);
        assert.ok(canWalkCampus(position.x, position.z));
      }
      assert.deepEqual(position, finish, `${z} at ${fps} FPS`);
    }
  }
});

test("the registration approaches use their own English practice area", () => {
  assert.equal(campusAreaName(SPORTS_VENUES.track.approach), 'Đường chạy tiếng Anh');
  assert.equal(campusAreaName(SPORTS_VENUES.pool.approach), 'Hồ bơi');
  assert.equal(campusAreaName(SPORTS_VENUES.field.approach), 'Sân trò chơi tiếng Anh');
  assert.equal(campusAreaName({ x: 0, z: -36 }), 'Sân tập');
});

test('keyboard travel keeps walk and run speeds at 5, 12 and 60 FPS including diagonal input', () => {
  for (const fps of [5,12,60]) for (const running of [false,true]) {
    const p = {x:8,z:74};
    for (let i=0; i<fps; i++) moveCampusAvatar(p,1,1,1/fps,running);
    assert.ok(Math.abs(Math.hypot(p.x-8,p.z-74) - (running ? 9 : 5)) < 1e-8);
  }
  const paused = {x:8,z:74};
  moveCampusAvatar(paused,1,0,90,true);
  assert.ok(Math.abs(paused.x - 8 - .35*9) < 1e-8);
});

test('a long keyboard frame cannot cross a narrow wall and diagonal movement slides beside it', () => {
  const start = {x:-21.83,z:-93};
  const across = {x:start.x + 2,z:start.z};
  assert.ok(canWalkCampus(start.x,start.z) && canWalkCampus(across.x,across.z));
  assert.equal(canWalkSegment(start,across),false);
  const p = {...start};
  moveCampusAvatar(p,1,0,.35,true);
  assert.deepEqual(p,start);
  moveCampusAvatar(p,1,1,.2,true);
  assert.equal(p.x,start.x);
  assert.ok(p.z > start.z + 1 && canWalkCampus(p.x,p.z));
});
