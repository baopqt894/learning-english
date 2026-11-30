import test from 'node:test';
import assert from 'node:assert/strict';
import { canWalkCampus, canWalkSegment, findCampusPath } from '../src/lib/campus-map.ts';
import { A2_FIXTURES, A2_TABLES, A2_WALL, CLASSROOM_A2, a2World } from '../src/lib/classroom-a2-layout.ts';

test('A2 has eight four-seat group tables with reachable approaches from its doorway', () => {
  assert.equal(A2_TABLES.length, 8);
  assert.equal(new Set(A2_TABLES.map(table => table.x)).size, 4);
  assert.equal(new Set(A2_TABLES.map(table => table.z)).size, 2);
  const { x, z, w, d } = CLASSROOM_A2;
  for (const piece of [...A2_TABLES.map(a2World), ...A2_FIXTURES]) {
    assert.ok(Math.abs(piece.x - x) + piece.w / 2 <= (w - A2_WALL) / 2 + .001);
    assert.ok(Math.abs(piece.z - z) + piece.d / 2 <= (d - A2_WALL) / 2 + .001);
    assert.equal(canWalkCampus(piece.x, piece.z), false);
  }
  const porch = a2World({ x: 0, z: d / 2 + .75 });
  const aisleStart = a2World({ x: 0, z: .22 });
  assert.ok(canWalkSegment(porch, aisleStart));
  assert.ok(canWalkSegment(a2World({ x: -6.48, z: .22 }), a2World({ x: 6.48, z: .22 })));
  for (const table of A2_TABLES) {
    assert.equal(table.chairs.length, 4);
    assert.deepEqual(table.chairs.map(chair => chair.yaw), [Math.PI, Math.PI, 0, 0]);
    for (const chair of table.chairs) {
      const x = table.x + Math.sign(chair.x - table.x) * 1.49;
      const approach = a2World({ x, z: chair.z });
      for (const [from, to] of [[porch, approach], [approach, porch]]) {
        const route = findCampusPath(from, to);
        assert.deepEqual(route.at(-1), to);
        assert.ok(route.every((point, index) => canWalkSegment(route[index - 1] ?? from, point)));
      }
    }
  }
});
