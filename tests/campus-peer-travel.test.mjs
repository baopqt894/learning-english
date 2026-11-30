import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextPeerTravel,peerTravelFraction, restorePresencePoint} from '../src/lib/campus-presence.ts';

test('a new network sample continues from the displayed position, including after a duplicate',()=>{
  const start=nextPeerTravel(undefined,0,4,100);
  const walking=nextPeerTravel(start,4,4,900);
  assert.equal(peerTravelFraction(walking,900),0);
  assert.equal(peerTravelFraction(walking,1300),.5);
  assert.equal(nextPeerTravel(walking,4,4,1200),walking);
  const turning=nextPeerTravel(walking,6,6,1300);
  assert.equal(turning.fromX,2);
  assert.equal(turning.fromZ,4);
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
