export const CLASSROOM_A2 = {
  x: 11, z: -25, w: 15, d: 10, h: 3.6, roof: 0xa5553e,
  name: 'PHÒNG HỌC A2', kind: 'classroom',
} as const;

export const A2_FLOOR = .31;
export const A2_WALL = .20;
export const A2_REAR_HEIGHT = 2.52;

export type A2Footprint = { x: number; z: number; w: number; d: number };

export const A2_TABLES = [-1.41, 1.85].flatMap((z, row) =>
  [-4.95, -1.86, 1.86, 4.95].map((x, column) => ({
    x, z, w: 1.92, d: 1.08, row, column,
    chairs: [-1, 1].flatMap(side => [-.49, .49].map(offset => ({
      x: x + offset, z: z + side * .91, w: .58, d: .54,
      yaw: side < 0 ? Math.PI : 0,
    }))),
  })),
);

export const A2_TEACHER_DESK = { x: -4.26, z: -3.77, w: 2.12, d: .78 };
export const A2_TEACHER_CHAIR = { x: -4.26, z: -4.55, w: .58, d: .54, yaw: Math.PI };

// Width runs along the front of each unit. Positive local z points into the room.
export const A2_STORAGE = {
  maps: { x: 5.50, z: -4.56, w: 3.20, d: .68, yaw: 0, h: .83 },
  westBooks: { x: -7.19, z: .50, w: 4.72, d: .42, yaw: Math.PI / 2, h: .79 },
  eastBooks: { x: 7.19, z: .97, w: 3.62, d: .42, yaw: -Math.PI / 2, h: .79 },
  westCupboard: { x: -4.96, z: 4.58, w: 2.90, d: .64, yaw: Math.PI, h: .68 },
  eastCupboard: { x: 4.96, z: 4.565, w: 2.90, d: .67, yaw: Math.PI, h: .68 },
};

export const a2World = <T extends { x: number; z: number }>(item: T): T => ({
  ...item, x: CLASSROOM_A2.x + item.x, z: CLASSROOM_A2.z + item.z,
});

export const A2_FIXTURES = [
  A2_TEACHER_DESK, A2_TEACHER_CHAIR, ...A2_TABLES.flatMap(table => table.chairs),
  ...Object.values(A2_STORAGE).map(({ x, z, w, d, yaw }) =>
    Math.abs(yaw) === Math.PI / 2 ? { x, z, w: d, d: w } : { x, z, w, d }),
].map(a2World);
