import test from 'node:test';
import assert from 'node:assert/strict';
import {KITCHEN,KITCHEN_CLEAR,KITCHEN_ISLANDS,KITCHEN_SUPPORT,KITCHEN_CARTS,KITCHEN_APPROACHES,kitchenWorld} from '../src/lib/kitchen-layout.ts';
import {findCampusPath,canWalkSegment,canWalkCampus} from '../src/lib/campus-map.ts';
import {demonstrationBays,nearbyEquipment} from '../src/lib/campus-detail-layout.ts';

test('the teaching kitchen preserves the approved clear room, 24 islands and support zones',()=>{
  assert.deepEqual([KITCHEN.w,KITCHEN.d],[48,29]);assert.deepEqual([KITCHEN_CLEAR.w,KITCHEN_CLEAR.d],[47.8,28.8]);
  assert.equal(KITCHEN_ISLANDS.length,24);
  assert.equal(new Set(KITCHEN_ISLANDS.map(s=>s.x)).size,6);assert.equal(new Set(KITCHEN_ISLANDS.map(s=>s.z)).size,4);
  const furniture=[...KITCHEN_ISLANDS,...KITCHEN_SUPPORT,...KITCHEN_CARTS];
  for(const a of furniture){
    assert.ok(Math.abs(a.x)+a.w/2<=23.9+1e-8);assert.ok(Math.abs(a.z)+a.d/2<=14.4+1e-8);
    for(const b of furniture)if(a!==b)assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2-1e-8||Math.abs(a.z-b.z)>=(a.d+b.d)/2-1e-8,JSON.stringify(a)+' / '+JSON.stringify(b));
  }
  for(const s of KITCHEN_SUPPORT.filter(s=>s.role==='handwash'||s.role==='dishwash'||s.role==='aprons'||s.role==='draining'))assert.equal(s.yaw,Math.PI);
});

test('all 96 standing places and support counters have safe bidirectional routes through the kitchen door',()=>{
  const entrance=kitchenWorld({x:0,z:15.6});
  for(const to of KITCHEN_APPROACHES){
    assert.ok(canWalkCampus(to.x,to.z),JSON.stringify(to));
    for(const [from,target] of [[entrance,to],[to,entrance]]){
      const route=findCampusPath(from,target);assert.deepEqual(route.at(-1),target,JSON.stringify(target));
      route.forEach((p,i)=>assert.ok(canWalkSegment(route[i-1]??from,p)));
    }
  }
  for(const dx of [-.8,0,.8])assert.ok(canWalkSegment(kitchenWorld({x:dx,z:15.6}),kitchenWorld({x:dx,z:-9.1})));
});

test('bread oven and soup activities stay attached to visible kitchen equipment',()=>{
  const stations=demonstrationBays.filter(s=>s.room==='kitchen');assert.equal(stations.length,2);
  for(const s of stations){
    const furniture=KITCHEN_SUPPORT.map(kitchenWorld).find(f=>f.x===s.x&&f.z===s.z);
    assert.ok(furniture,s.name);assert.equal(furniture.w,s.w);assert.equal(furniture.d,s.d);
    assert.equal(nearbyEquipment(s.approach),s);
  }
});
