import test from 'node:test';
import assert from 'node:assert/strict';
import {PLANT_LAB,PLANT_CLEAR,PLANT_TABLES,PLANT_SUPPORT,PLANT_CARTS,PLANT_APPROACHES,plantWorld} from '../src/lib/plant-lab-layout.ts';
import {canWalkCampus,canWalkSegment,findCampusPath,MAP_OBSTACLES} from '../src/lib/campus-map.ts';
import {demonstrationBays,nearbyEquipment} from '../src/lib/campus-detail-layout.ts';

test('greenhouse matches the approved 16-table plan, four crop families and fitted inward-facing counters',()=>{
  assert.deepEqual([PLANT_LAB.w,PLANT_LAB.d,PLANT_CLEAR.w,PLANT_CLEAR.d],[50,29,49.8,28.8]);
  assert.equal(PLANT_TABLES.length,16);assert.equal(new Set(PLANT_TABLES.map(s=>s.x)).size,4);assert.equal(new Set(PLANT_TABLES.map(s=>s.z)).size,4);assert.equal(new Set(PLANT_TABLES.map(s=>s.role)).size,4);
  assert.equal(PLANT_SUPPORT.filter(s=>s.id.startsWith('side-island')).length,8);
  const items=[...PLANT_TABLES,...PLANT_SUPPORT,...PLANT_CARTS];
  for(const a of items){
    assert.ok(Math.abs(a.x)+a.w/2<=24.9+1e-8,a.id);assert.ok(Math.abs(a.z)+a.d/2<=14.4+1e-8,a.id);
    for(const b of items)if(a!==b)assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2-1e-8||Math.abs(a.z-b.z)>=(a.d+b.d)/2-1e-8,`${a.id} / ${b.id}`);
  }
  for(const s of PLANT_SUPPORT.filter(s=>s.id.startsWith('entry-counter')||s.id.startsWith('corner-storage')))assert.equal(s.yaw,Math.PI);
  for(const s of PLANT_SUPPORT.filter(s=>s.id.startsWith('wall-counter')))assert.equal(s.yaw,-Math.sign(s.x)*Math.PI/2);
});

test('all 64 crop working positions and greenhouse support aisles connect safely through the south door',()=>{
  const entrance=plantWorld({x:0,z:15.6});
  for(const p of PLANT_APPROACHES){
    assert.ok(canWalkCampus(p.x,p.z),JSON.stringify(p));
    for(const [from,to] of [[entrance,p],[p,entrance]]){
      const path=findCampusPath(from,to);assert.deepEqual(path.at(-1),to,JSON.stringify(to));path.forEach((step,i)=>assert.ok(canWalkSegment(path[i-1]??from,step)));
    }
  }
  for(const dx of [-.8,0,.8])assert.ok(canWalkSegment(plantWorld({x:dx,z:15.6}),plantWorld({x:dx,z:-9.1})));
});

test('seed nursery and growth lessons share the new physical demonstration footprints',()=>{
  const stations=demonstrationBays.filter(s=>s.room==='plant-lab');assert.equal(stations.length,2);
  for(const s of stations){
    const model=PLANT_SUPPORT.map(plantWorld).find(f=>f.x===s.x&&f.z===s.z);assert.ok(model);assert.equal(model.w,s.w);assert.equal(model.d,s.d);assert.equal(nearbyEquipment(s.approach),s);assert.ok(MAP_OBSTACLES.includes(s));
  }
});
