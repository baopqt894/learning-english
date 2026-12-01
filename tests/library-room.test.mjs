import test from 'node:test';
import assert from 'node:assert/strict';
import {LIBRARY,LIBRARY_CLEAR,LIBRARY_TABLES,LIBRARY_CHAIRS,LIBRARY_SHELVES,LIBRARY_CABINETS,LIBRARY_FURNITURE,LIBRARY_ENTRANCE,LIBRARY_APPROACHES,libraryWorld} from '../src/lib/library-layout.ts';
import {canWalkCampus,canWalkSegment,findCampusPath,campusFloorHeight,campusAreaName} from '../src/lib/campus-map.ts';

test('library retains the approved footprint, seats and wall-facing furniture without overlaps',()=>{
  assert.deepEqual([LIBRARY.w,LIBRARY.d],[7.5,5.5]);
  assert.deepEqual([LIBRARY_CLEAR.w,LIBRARY_CLEAR.d],[7.1,5.1]);
  assert.equal(LIBRARY_TABLES.length,2);assert.equal(LIBRARY_CHAIRS.length,8);assert.equal(LIBRARY_SHELVES.length,5);
  assert.equal(LIBRARY_TABLES[1].x-LIBRARY_TABLES[0].x-LIBRARY_TABLES[0].w,1.6);
  for(const a of LIBRARY_FURNITURE){
    assert.ok(Math.abs(a.x)+a.w/2<=LIBRARY_CLEAR.w/2+1e-8);
    assert.ok(Math.abs(a.z)+a.d/2<=LIBRARY_CLEAR.d/2+1e-8);
    for(const b of LIBRARY_FURNITURE)if(a!==b)assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2-1e-8 || Math.abs(a.z-b.z)>=(a.d+b.d)/2-1e-8);
  }
  for(const c of LIBRARY_CABINETS){assert.equal(c.yaw,Math.PI);assert.ok(Math.cos(c.yaw)<0,'usable +z front must face north into room');}
});

test('cadets can enter, reach the reading aisles and both inward-facing cabinets, and leave',()=>{
  assert.ok(canWalkSegment(LIBRARY_ENTRANCE,libraryWorld({x:0,z:0})));
  assert.equal(campusFloorHeight(libraryWorld({x:0,z:0})),.31);
  assert.equal(campusAreaName(libraryWorld({x:0,z:0})),'Thư viện');
  for(const to of LIBRARY_APPROACHES){
    assert.ok(canWalkCampus(to.x,to.z),JSON.stringify(to));
    for(const [from,destination] of [[LIBRARY_ENTRANCE,to],[to,LIBRARY_ENTRANCE]]){
      const route=findCampusPath(from,destination);assert.deepEqual(route.at(-1),destination);
      route.forEach((p,i)=>assert.ok(canWalkSegment(route[i-1]??from,p)));
    }
  }
  for(const p of [{x:3.65,z:0},{x:0,z:-2.65},{x:1,z:2.65},{x:-1.5,z:-.15}]){
    const q=libraryWorld(p);assert.equal(canWalkCampus(q.x,q.z),false);
  }
});
