import test from 'node:test';
import assert from 'node:assert/strict';
import {LIGHT_LAB,LIGHT_CLEAR,LIGHT_BENCHES,LIGHT_SUPPORT,LIGHT_CARTS,LIGHT_APPROACHES,lightWorld} from '../src/lib/light-lab-layout.ts';
import {findCampusPath,canWalkSegment,canWalkCampus} from '../src/lib/campus-map.ts';
import {demonstrationBays,nearbyEquipment} from '../src/lib/campus-detail-layout.ts';

test('optics room preserves measured footprint, four apparatus columns and inward-facing storage',()=>{
  assert.deepEqual([LIGHT_LAB.w,LIGHT_LAB.d,LIGHT_CLEAR.w,LIGHT_CLEAR.d],[50,30,49.8,29.8]);
  assert.equal(LIGHT_BENCHES.length,16);assert.equal(new Set(LIGHT_BENCHES.map(s=>s.x)).size,4);assert.equal(new Set(LIGHT_BENCHES.map(s=>s.z)).size,4);
  assert.equal(LIGHT_SUPPORT.filter(s=>s.role==='booth').length,4);
  const furniture=[...LIGHT_BENCHES,...LIGHT_SUPPORT,...LIGHT_CARTS];
  for(const a of furniture){
    assert.ok(Math.abs(a.x)+a.w/2<=24.9+1e-8);assert.ok(Math.abs(a.z)+a.d/2<=14.9+1e-8);
    for(const b of furniture)if(a!==b)assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2-1e-8||Math.abs(a.z-b.z)>=(a.d+b.d)/2-1e-8,`${a.id} / ${b.id}`);
  }
  for(const s of LIGHT_SUPPORT.filter(s=>s.role==='returns'||s.role==='protective-storage'))assert.equal(s.yaw,Math.PI);
  assert.equal(LIGHT_SUPPORT.find(s=>s.role==='east-counter').yaw,-Math.PI/2);
  assert.ok(LIGHT_SUPPORT.filter(s=>s.role==='booth').every(s=>s.yaw===Math.PI/2));
});

test('64 optics work positions, open dark booths and support areas have safe return routes',()=>{
  const entrance=lightWorld({x:0,z:16.1});
  for(const target of LIGHT_APPROACHES){
    assert.ok(canWalkCampus(target.x,target.z),JSON.stringify(target));
    for(const [from,to] of [[entrance,target],[target,entrance]]){
      const path=findCampusPath(from,to);assert.deepEqual(path.at(-1),to,JSON.stringify(to));
      path.forEach((p,i)=>assert.ok(canWalkSegment(path[i-1]??from,p)));
    }
  }
  for(const dx of [-.8,0,.8])assert.ok(canWalkSegment(lightWorld({x:dx,z:16.1}),lightWorld({x:dx,z:-9.1})));
});

test('optical bench and prism lesson footprints match the two built demonstrations',()=>{
  const stations=demonstrationBays.filter(s=>s.room==='light-lab');assert.equal(stations.length,2);
  for(const s of stations){
    const built=LIGHT_SUPPORT.map(lightWorld).find(p=>p.x===s.x&&p.z===s.z);assert.ok(built);
    assert.equal(built.w,s.w);assert.equal(built.d,s.d);assert.equal(nearbyEquipment(s.approach),s);
  }
});
