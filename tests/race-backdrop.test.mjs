import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createRaceBackdrop } from '../src/lib/race-backdrop.ts';

test('fixed race view refreshes on resize and context restore and gives actors back on exit', () => {
  const campus = new THREE.Scene();
  const parent = new THREE.Group();
  parent.position.set(3, 1, 8);
  const athlete = new THREE.Group();
  parent.add(athlete);
  campus.add(parent);
  const canvas = new EventTarget();
  const shadowMap = { enabled: false, needsUpdate: true };
  let width = 400;
  let copies = 0;
  let depthPasses = 0;
  let bound = null;
  const renderer = {
    domElement: canvas, shadowMap,
    getDrawingBufferSize: size => size.set(width, 800),
    copyFramebufferToTexture: () => { copies++; },
    setRenderTarget: target => { bound = target; },
    render(scene) { assert.equal(scene, campus); assert.ok(bound.depthTexture); depthPasses++; },
  };
  const race = createRaceBackdrop(renderer, campus, new THREE.HemisphereLight(), new THREE.DirectionalLight(), [athlete]);
  const camera = new THREE.OrthographicCamera();
  let captures = 0;
  function prepare(changed = false) {
    race.prepare(camera, () => { assert.equal(athlete.parent, race.scene); captures++; }, changed);
    assert.equal(bound, null);
    assert.equal(depthPasses, captures);
    assert.equal(copies, captures);
  }
  prepare();
  const uniforms = race.scene.children.find(child => child.material?.uniforms?.picture).material.uniforms;
  let freed = 0;
  uniforms.picture.value.addEventListener('dispose', () => freed++);
  prepare();
  assert.equal(captures, 1);
  assert.deepEqual(athlete.getWorldPosition(new THREE.Vector3()).toArray(), [3, 1, 8]);
  prepare(true);
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  prepare();
  width = 800;
  prepare();
  assert.equal(captures, 4);
  assert.equal(freed, 1);
  race.leave();
  assert.equal(athlete.parent, parent);
  assert.deepEqual(athlete.position.toArray(), [0, 0, 0]);
  assert.equal(uniforms.picture.value, null);
  assert.equal(uniforms.depth.value, null);
  prepare();
  assert.equal(captures, 5);
  race.dispose();
  assert.equal(athlete.parent, parent);
});
