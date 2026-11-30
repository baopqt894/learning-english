export const MULTIPURPOSE_HALL = {
  x: -30.5, z: 43.5, w: 32, d: 28, h: 9.5, roof: 0x395e54,
  name: 'NHÀ ĐA NĂNG', kind: 'hall',
} as const;

export const HALL_FLOOR = .29;
export const HALL_WALL = .20;
export const HALL_RIDGE_HEIGHT = 13.2;
export const HALL_WIDTH = MULTIPURPOSE_HALL.w - HALL_WALL * 2;
export const HALL_DEPTH = MULTIPURPOSE_HALL.d - HALL_WALL * 2;
export const HALL_ENTRY_WIDTH = 5;
export const HALL_EXIT_WIDTH = 2.2;
export const HALL_EXITS = { west: -8.75, east: 9.10 };
export const HALL_SHADE_TREE = { x: -43.55, z: 62.35 };
export const HALL_STAIR = { width: 1.5, rear: -13.785, count: 6, run: .59, rise: .21 };
export const HALL_RAMP = { x: 5.15, z: 17.77, w: 1.62, d: 2.38 };
export const HALL_CANOPY = { width: 15.2, depth: 2.9, height: 3.95 };
export const HALL_COLUMNS = [-6.85, -3.28, 3.28, 6.85].map(x => ({
  x, z: MULTIPURPOSE_HALL.d / 2 + HALL_CANOPY.depth - .44, w: .40, d: .40,
}));

export const BADMINTON_COURT = {
  length: 13.4, doublesWidth: 6.1, singlesWidth: 5.18, lineWidth: .04,
  shortService: 1.98, longServiceOffset: .76,
  postHeight: 1.55, centreHeight: 1.524, meshDepth: .76, tapeWidth: .075,
};
export const HALL_COURTS = [-4.35, 4.35].map(z => ({ x: 0, z }));

export const HALL_FIXTURES = {
  stands: [-5.75, 5.75].map(x => ({ x, z: -11.95, w: 10, d: 3.7 })),
  stage: { x: -14, z: 0, w: 3.6, d: 9.3 },
  stageSteps: { x: -11.75, z: 0, w: .9, d: 2.2 },
  reception: { x: -9.7, z: 11.5, w: 4.75, d: 1 },
  receptionChair: { x: -9.7, z: 12.86, w: .65, d: .60 },
  waitingBench: { x: 10.5, z: 12.64, w: 5.8, d: 2.32 },
  equipment: { x: 14.9, z: -4.35, w: 1.8, d: 6.2 },
  shoes: { x: -15.45, z: 10.45, w: .70, d: 4.7 },
  teamBenches: HALL_COURTS.map(({ z }) => ({ x: 11.65, z, w: .88, d: 3.70 })),
  officials: { x: 11.75, z: 0, w: .92, d: 2.66 },
  officialsChairs: [-.56, .56].map(z => ({ x: 12.63, z, w: .58, d: .58 })),
  drinks: { x: 15.24, z: 4.05, w: 1.12, d: 2.1 },
  stretchRail: { x: 15.56, z: -11.52, w: .48, d: 2.55 },
  matRack: { x: 14.39, z: -13.25, w: 1.52, d: 1.1 },
  aid: { x: -15.31, z: -11.92, w: .98, d: 1.75 },
  avCart: { x: -15.19, z: 5.95, w: 1.22, d: 1.4 },
  trophyCase: { x: 5.1, z: 13.24, w: 3, d: 1.12 },
};
export const HALL_WARMUP = { x: 13.48, z: -11.45, w: 3.92, d: 3.82 };

export function hallPoint(x: number, z: number) {
  return { x: MULTIPURPOSE_HALL.x + x, z: MULTIPURPOSE_HALL.z + z };
}

type Segment = readonly [number, number];
const wallX = HALL_WIDTH / 2 + HALL_WALL / 2;
const wallZ = HALL_DEPTH / 2 + HALL_WALL / 2;
export const HALL_FACADE_RUNS: Segment[] = [[-wallX, -HALL_ENTRY_WIDTH / 2], [HALL_ENTRY_WIDTH / 2, wallX]];
export function hallSideRuns(door: number): Segment[] {
  return [[-wallZ, door - HALL_EXIT_WIDTH / 2], [door + HALL_EXIT_WIDTH / 2, wallZ]];
}
const walls = [
  { x: 0, z: -wallZ, w: MULTIPURPOSE_HALL.w, d: HALL_WALL },
  ...HALL_FACADE_RUNS.map(([a, b]) => ({ x: (a + b) / 2, z: wallZ, w: b - a, d: HALL_WALL })),
  ...[[-1, HALL_EXITS.west], [1, HALL_EXITS.east]].flatMap(([side, door]) =>
    hallSideRuns(door).map(([a, b]) => ({ x: side * wallX, z: (a + b) / 2, w: HALL_WALL, d: b - a }))),
];
const rampRails = [-1, 1].map(side => ({
  x: HALL_RAMP.x + side * HALL_RAMP.w / 2, z: HALL_RAMP.z, w: .075, d: HALL_RAMP.d,
}));

// The dashed lanes and warm-up mats are flush with the floor and do not block movement.
export const HALL_OBSTACLES = [
  ...walls,
  ...Object.values(HALL_FIXTURES).flat(),
  ...rampRails,
  ...HALL_COLUMNS,
  ...HALL_COURTS.map(court => ({ ...court, w: .30, d: BADMINTON_COURT.doublesWidth + .11 })),
].map(footprint => ({ ...footprint, ...hallPoint(footprint.x, footprint.z) }));

export function hallFloorHeight(x: number, z: number) {
  const dx = x - MULTIPURPOSE_HALL.x;
  const dz = z - MULTIPURPOSE_HALL.z;
  if (Math.abs(dx) < MULTIPURPOSE_HALL.w / 2 && Math.abs(dz) < MULTIPURPOSE_HALL.d / 2) {
    const stair = HALL_STAIR;
    const row = Math.floor((dz - stair.rear) / stair.run);
    return HALL_FLOOR + .02 + (Math.abs(dx) < stair.width / 2 && row >= 0 && row < stair.count
      ? (stair.count - row) * stair.rise
      : 0);
  }
  if (Math.abs(dx - HALL_RAMP.x) < HALL_RAMP.w / 2 && Math.abs(dz - HALL_RAMP.z) < HALL_RAMP.d / 2)
    return .31 - (dz - HALL_RAMP.z + HALL_RAMP.d / 2) / HALL_RAMP.d * .20;
  if (Math.abs(dx) < HALL_CANOPY.width / 2 && dz >= 14 && dz < 16.65) return .31;
  if (Math.abs(dx) < HALL_ENTRY_WIDTH / 2 && dz >= 16.65 && dz < 17.71) return .14;
}

export const HALL_PATHS = [
  { x: -15.5, z: 4.98, w: 3, d: 44.96 },
  { x: -13.50, z: 28.175, w: 7, d: 2.45 },
  { x: -11.5, z: 44.225, w: 3, d: 34.55 },
  { x: MULTIPURPOSE_HALL.x, z: 60.45, w: 18, d: 5.9 },
  { x: -12.98, z: MULTIPURPOSE_HALL.z + HALL_EXITS.east, w: 3.04, d: 2.45 },
  { x: -47.60, z: 47.20, w: 1.68, d: 26.80 },
  { x: -47.50, z: MULTIPURPOSE_HALL.z + HALL_EXITS.west, w: 2, d: 2.45 },
  { x: -43.94, z: 60.45, w: 8.9, d: 1.68 },
] as const;
