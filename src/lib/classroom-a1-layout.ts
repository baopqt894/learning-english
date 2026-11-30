export const CLASSROOM_A1 = {
  x: -9, z: -25, w: 15, d: 10, h: 3.6,
  name: 'PHÒNG HỌC A1', roof: 0xa5553e, kind: 'classroom',
} as const;

export const A1_WALL = .20;
export const A1_FLOOR = .31;
export const A1_REAR_HEIGHT = 2.52;
export const A1_DESKTOP = A1_FLOOR + .76;
export const A1_CHAIR_BACK = .245;
export const a1World = <T extends { x: number; z: number }>(item: T): T => ({
  ...item, x: CLASSROOM_A1.x + item.x, z: CLASSROOM_A1.z + item.z,
});

export const A1_DESKS = [-4.95, -1.86, 1.86, 4.95].flatMap((x, column) =>
  Array.from({ length: 4 }, (_, row) => ({ x, z: -1.98 + row * 1.68, w: 1.92, d: .71, column, row })),
);
export const A1_CHAIRS = A1_DESKS.flatMap(desk =>
  [-.47, .47].map(offset => ({
    x: desk.x + offset, z: desk.z + .685, w: .58, d: .54, turn: 0,
  })),
);
export const A1_STUDY_DESK = A1_DESKS.find(desk => desk.column === 1 && desk.row === 3)!;
export const A1_STUDY_CHAIR = A1_CHAIRS[A1_DESKS.indexOf(A1_STUDY_DESK) * 2 + 1];
export const A1_TEACHER_DESK = { x: -2.75, z: -3.82, w: 2.28, d: .78 };
export const A1_TEACHER_CHAIR = { x: -2.75, z: -4.60, w: .58, d: .54, turn: 2 };

export const A1_FURNITURE = {
  resources: { x: -5.88, z: -4.45, w: 2.68, d: .90, turn: 0 },
  teachingCart: { x: 2.62, z: -3.80, w: 1.56, d: .69, turn: 0 },
  equipment: { x: 5.55, z: -4.57, w: 2.94, d: .66, turn: 0 },
  westBooks: { x: -7.19, z: .23, w: 4.45, d: .42, turn: 1 },
  eastBooks: { x: 7.19, z: .16, w: 3.26, d: .42, turn: -1 },
  assignments: { x: -7.18, z: 3.18, w: .90, d: .44, turn: 1 },
  westCupboard: { x: -6.22, z: 4.575, w: 1.90, d: .65, turn: 2 },
  eastCupboard: { x: 6.22, z: 4.58, w: 1.90, d: .64, turn: 2 },
};

// Cabinet dimensions are local to their fronts. Turn the side units for navigation.
export const A1_FIXTURES = [
  ...A1_CHAIRS, A1_TEACHER_DESK, A1_TEACHER_CHAIR,
  ...Object.values(A1_FURNITURE).map(item => Math.abs(item.turn) === 1
    ? { ...item, w: item.d, d: item.w }
    : item),
].map(a1World);
