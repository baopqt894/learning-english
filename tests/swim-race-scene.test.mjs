import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createSwimRaceScene } from '../src/lib/swim-race-scene.ts';

test('pool batches only the swimmers without a character clip and keeps their lane colours', () => {
  const previous = globalThis.document;
  globalThis.document = {createElement: () => ({getContext: () => ({fillRect() {}, fillText() {}})})};
  try {
    const scene = new THREE.Scene();
    const pool = createSwimRaceScene(scene);
    const batch = scene.getObjectByProperty('isInstancedMesh', true);
    const frame = lanes => pool.update(true, [0, 0, 0, 0], .016, false, lanes.length, 'round', lanes);
    const colour = i => batch.getColorAt(i, new THREE.Color()).getHex();
    frame([false, false]);
    const perLane = batch.count / 2;
    const first = colour(0), second = colour(perLane);
    assert.notEqual(first, second);
    frame([true, false]);
    assert.equal(batch.count, perLane);
    assert.equal(colour(0), second);
    frame([true, true]);
    assert.equal(batch.count, 0);
    assert.equal(batch.visible, false);
    frame([false, true]);
    assert.equal(batch.visible, true);
    assert.equal(colour(0), first);
    pool.dispose();
  } finally {
    if(previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
});
