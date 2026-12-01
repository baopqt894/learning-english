import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {batchStaticMeshes,mergeCampusParts} from '../src/lib/static-campus-batches.ts';

test('district scenery retains indices, movable parent coordinates and distant culling bounds',()=>{
  const district=new THREE.Group(), painted=new THREE.MeshStandardMaterial();
  district.rotation.y=.4;
  district.position.set(70,2,-40);
  const originals=[];
  for (const x of [1,4,51,54]) {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,2,1).translate(x,0,0),painted);
    mesh.position.z=3;
    mesh.castShadow=mesh.receiveShadow=true;
    originals.push(mesh);
    district.add(mesh);
  }
  district.updateWorldMatrix(true,true);
  const before=new THREE.Box3().setFromObject(district,true);
  batchStaticMeshes(district,originals);
  assert.equal(district.children.length,2);
  for (const mesh of district.children) {
    assert.equal(mesh.geometry.index.count,72);
    assert.equal(mesh.geometry.attributes.position.count,48);
    mesh.geometry.computeBoundingSphere();
    assert.ok(mesh.geometry.boundingSphere.radius<4);
    assert.ok(mesh.castShadow && mesh.receiveShadow);
  }
  const after=new THREE.Box3().setFromObject(district,true);
  assert.ok(before.min.distanceTo(after.min)<1e-5 && before.max.distanceTo(after.max)<1e-5);
  district.position.x+=4;
  const moved=new THREE.Box3().setFromObject(district,true);
  assert.ok(Math.abs(moved.min.x-before.min.x-4)<1e-5);
});

test('mixing indexed and unindexed details retains every triangle and UV corner in order',()=>{
  const indexed=new THREE.BoxGeometry(), flat=new THREE.SphereGeometry(1,8,4).toNonIndexed();
  const original=indexed.toNonIndexed(), combined=mergeCampusParts([indexed,flat]).toNonIndexed();
  for(const field of ['position','normal','uv']) {
    const expected=[...original.attributes[field].array,...flat.attributes[field].array];
    assert.deepEqual([...combined.attributes[field].array],expected);
  }
});
