import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextPeerTravel,peerTravelFraction,samplePeerTravel,restorePresencePoint} from '../src/lib/campus-presence.ts';
import {canWalkSegment} from '../src/lib/campus-map.ts';
import {examStations} from '../src/lib/learning-room-layout.ts';

test('a new network sample continues from the displayed position, including after a duplicate',()=>{
  const z=-93; // An open part of the pitch.
  const start=nextPeerTravel(undefined,0,z,100);
  const walking=nextPeerTravel(start,4,z,900);
  assert.equal(peerTravelFraction(walking,900),0);
  assert.equal(peerTravelFraction(walking,1300),.5);
  assert.equal(nextPeerTravel(walking,4,z,1200),walking);
  const turning=nextPeerTravel(walking,6,z+2,1300);
  assert.equal(turning.fromX,2);
  assert.equal(turning.fromZ,z);
  assert.equal(peerTravelFraction(turning,8000),1);
});
test('a teleport or doorway displays the new position without animating through walls',()=>{
  const outside=nextPeerTravel(undefined,0,0,0);
  for(const next of [nextPeerTravel(outside,13,0,400),nextPeerTravel(outside,2,0,400,true)]){
    assert.equal(next.distance,0);
    assert.equal(next.fromX,next.x);
    assert.equal(peerTravelFraction(next,400),1);
  }
});

test('longer gaps between presence packets preserve a plausible run without interpolating a teleport',()=>{
  const start=nextPeerTravel(undefined,0,0,0);
  assert.ok(nextPeerTravel(start,14,0,1550,false,'run').duration>0);
  assert.equal(nextPeerTravel(start,24,0,1550,false,'run').duration,0);
});
test('presence accepts recognised travel gaits and preserves older position-only messages',()=>{
  const point={x:0,z:6,heading:0};
  assert.deepEqual(restorePresencePoint(point),point);
  assert.deepEqual(restorePresencePoint({...point,gait:'run'}),{...point,gait:'run'});
  assert.deepEqual(restorePresencePoint({...point,gait:'other'}),point);
  assert.equal(restorePresencePoint({gait:'walk'}),undefined);
});

test('a remote student rounds the PC-04 chair and can turn back mid-stride',()=>{
  const start = examStations[3].approach;
  const end = {x:start.x+1.7,z:start.z-2};
  assert.equal(canWalkSegment(start,end),false);
  const standing = nextPeerTravel(undefined,start.x,start.z,0);
  const path = nextPeerTravel(standing,end.x,end.z,800);
  assert.ok(path.distance > Math.hypot(1.7,2));
  let last = start;
  for (let frame=1; frame<=80; frame++) {
    const point = {x:0,z:0};
    samplePeerTravel(path,frame/80,point);
    assert.ok(canWalkSegment(last,point));
    last = point;
  }
  assert.deepEqual(last,end);
  const midway = {x:0,z:0};
  samplePeerTravel(path,.5,midway);
  const back = nextPeerTravel(path,start.x,start.z,1200);
  assert.ok(back.duration > 0);
  assert.deepEqual({x:back.fromX,z:back.fromZ},midway);
});
