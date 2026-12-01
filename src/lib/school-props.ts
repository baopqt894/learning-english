import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

type Prop = 'watering-can'|'barrow'|'basket'|'planter'|'bookshelf'|'chair'|'bench'|'hob'|'pot'|'tray'|'bucket'|'projector';

// The export is normalised to one metre wide, with the origin at floor level.
export function placeSchoolProp(parent:THREE.Object3D, type:Prop, x:number,y:number,z:number,width:number,yaw=0) {
  const marker=new THREE.Object3D();
  marker.userData.schoolProp=type;
  marker.position.set(x,y,z);
  marker.rotation.y=yaw;
  marker.scale.setScalar(width);
  parent.add(marker);
}

export function loadSchoolProps(scene:THREE.Scene, onReady?: () => void) {
  let disposed = false;
  const waiting: THREE.Object3D[] = [];
  let library: THREE.Group | undefined;
  const batches: THREE.InstancedMesh[] = [];
  function populate(root: THREE.Object3D) {
    if (!library) {
      waiting.push(root);
      return;
    }
    const mounts = new Map<THREE.Object3D, Map<Prop, THREE.Object3D[]>>();
    root.traverse(marker => {
      const type = marker.userData.schoolProp as Prop | undefined, parent = marker.parent;
      if (!type || !parent) return;
      const groups = mounts.get(parent) ?? new Map<Prop, THREE.Object3D[]>();
      const markers = groups.get(type) ?? [];
      markers.push(marker);
      groups.set(type, markers);
      mounts.set(parent, groups);
    });
    for (const [parent,groups] of mounts) for (const [type,markers] of groups) {
      const prop = library.children.find(o => o.userData.name === type || o.name === type);
      if (!(prop instanceof THREE.Mesh)) continue;
      const batch = new THREE.InstancedMesh(prop.geometry,prop.material,markers.length);
      batch.name = type;
      batch.castShadow = batch.receiveShadow = true;
      markers.forEach((marker,i) => {
        marker.updateMatrix();
        batch.setMatrixAt(i,marker.matrix);
        parent.remove(marker);
      });
      batch.computeBoundingSphere();
      parent.add(batch);
      batches.push(batch);
    }
  }
  function disposeLibrary(group: THREE.Group) {
    const materials = new Set<THREE.MeshStandardMaterial>();
    group.traverse(o => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
      }
    });
    for (const m of materials) { m.map?.dispose(); m.dispose(); }
  }
  new GLTFLoader().load('/models/environment/school-props.glb', gltf => {
    if (disposed) { disposeLibrary(gltf.scene); return; }
    library = gltf.scene;
    for (const root of waiting) populate(root);
    waiting.length = 0;
    onReady?.();
  });
  populate(scene);
  return {populate, dispose() {
    disposed = true;
    waiting.length = 0;
    for (const batch of batches) { batch.removeFromParent(); batch.dispose(); }
    batches.length = 0;
    if (library) disposeLibrary(library);
    library = undefined;
  }};
}
