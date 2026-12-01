import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Keep the original normals and UV seams. Only unindexed pieces need new element indices. */
export function mergeCampusParts(parts: THREE.BufferGeometry[]) {
  if (parts.some(part => part.index)) {
    for (const part of parts) {
      if (part.index) continue;
      const count = part.attributes.position.count;
      const indices = count < 65536 ? new Uint16Array(count) : new Uint32Array(count);
      for (let i=0; i<count; i++) indices[i]=i;
      part.setIndex(new THREE.BufferAttribute(indices,1));
    }
  }
  return mergeGeometries(parts,false);
}

/** Coordinates in each batch are local to its parent, including transformed district footprints. */
export function batchStaticMeshes(parent: THREE.Object3D, meshes: THREE.Mesh[]) {
  const buckets = new Map<string, THREE.Mesh[]>();
  const parentInverse = parent.matrixWorld.clone().invert();
  const centre = new THREE.Vector3();
  const transform = new THREE.Matrix4();
  for (const mesh of meshes) {
    const geometry = mesh.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    transform.multiplyMatrices(parentInverse, mesh.matrixWorld);
    geometry.boundingBox!.getCenter(centre).applyMatrix4(transform);
    const material = mesh.material as THREE.Material;
    const cell = [Math.floor(centre.x / 24), Math.floor(centre.z / 24)];
    const key = [material.uuid, mesh.castShadow, mesh.receiveShadow, ...cell,
      Object.keys(geometry.attributes).sort().join(',')].join('/');
    const batch = buckets.get(key);
    if (batch) batch.push(mesh);
    else buckets.set(key, [mesh]);
  }

  for (const batch of buckets.values()) {
    if (batch.length < 2) continue;
    const parts = batch.map(mesh => mesh.geometry.clone().applyMatrix4(
      transform.multiplyMatrices(parentInverse, mesh.matrixWorld),
    ));
    const geometry = mergeCampusParts(parts);
    parts.forEach(part => part.dispose());
    if (!geometry) continue;

    const first = batch[0];
    const result = new THREE.Mesh(geometry, first.material);
    result.castShadow = first.castShadow;
    result.receiveShadow = first.receiveShadow;
    parent.add(result);
    for (const mesh of batch) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
  }
}
