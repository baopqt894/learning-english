import assert from 'node:assert/strict';
import test from 'node:test';
import { diningLayout } from '../src/lib/dining-layout.ts';
import { EXPANSION_BUILDINGS, canWalkCampus, canWalkSegment, findCampusPath } from '../src/lib/campus-map.ts';

test('a cadet can reach the serving line, each bench and tray return from the dining hall entrance', () => {
  const room = EXPANSION_BUILDINGS.find(b => b.kind === 'dining');
  const entrance = {x:room.x, z:room.z+room.d/2+1};
  const {tables,seats,stations,approaches} = diningLayout(room);
  assert.equal(tables.length,12);
  assert.equal(seats.length,72);
  for (const solid of [...tables,...Object.values(stations)]) assert.equal(canWalkCampus(solid.x,solid.z), false);
  const stops=[...approaches,entrance];
  let from = entrance;
  for (const stop of stops) {
    const route = findCampusPath(from, stop);
    assert.deepEqual(route.at(-1),stop);
    for (const point of route) { assert.ok(canWalkSegment(from,point)); from=point; }
  }
});

test('approved dining furniture fits the clear room, faces inward and leaves measured aisles',()=>{
  const {tables,stations}=diningLayout({x:0,z:0,w:19,d:13});
  const furniture=[...tables,...Object.values(stations)];
  for(const a of furniture){
    assert.ok(Math.abs(a.x)+a.w/2<=9.4+1e-8);
    assert.ok(Math.abs(a.z)+a.d/2<=6.4+1e-8);
    for(const b of furniture)if(a!==b)assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2-1e-8||Math.abs(a.z-b.z)>=(a.d+b.d)/2-1e-8);
  }
  assert.ok(Math.abs(tables[2].x-tables[1].x-tables[0].w-2.6)<1e-8);
  assert.ok(Math.abs(tables[4].z-tables[0].z-tables[0].d-1.05)<1e-8);
  assert.equal(stations.returns.yaw,Math.PI);assert.equal(stations.clean.yaw,Math.PI);
  assert.equal(stations.wash.yaw,Math.PI/2);assert.equal(stations.water.yaw,-Math.PI/2);
  for(const s of [stations.trays,stations.counter,stations.fridge])assert.ok(Math.abs(s.z-s.d/2+6.4)<1e-8,'rear units must meet north wall');
});
