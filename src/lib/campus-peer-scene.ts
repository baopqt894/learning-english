import * as THREE from 'three';
import { createCampusCharacter, animateCharacter, updateCharacterDetail, type CampusCharacter } from './campus-character';
import { playAnMotion } from './an-game-motion';
import { campusFloorHeight, EXPANSION_BUILDINGS, isOpenRoom } from './campus-map';
import { roomContainsPlayer } from './campus-room-shell';
import { nextPeerTravel, peerTravelFraction, type PeerTravel, type CampusPeer } from './campus-presence';

type Visitor = { rig: CampusCharacter; label: HTMLSpanElement; target: CampusPeer; room?: string; overlapAngle: number; travel: PeerTravel; stride: number };

export function createCampusPeerScene(scene: THREE.Scene, host: HTMLElement) {
  const geometryPool = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  const rooms = EXPANSION_BUILDINGS.filter(isOpenRoom);
  const visitors = new Map<string, Visitor>();
  const anchor = new THREE.Vector3();
  function remove(id: string, visitor: Visitor) {
    visitor.label.remove();
    const group = visitor.rig.group;
    group.removeFromParent();
    const materials = new Set<THREE.Material>();
    group.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      if (!group.userData.pooledGeometry) object.geometry.dispose();
      if (object instanceof THREE.SkinnedMesh) object.skeleton.dispose();
      for (const mat of Array.isArray(object.material) ? object.material : [object.material]) materials.add(mat);
    });
    materials.forEach(mat => mat.dispose());
    visitors.delete(id);
  }

  function sync(peers: CampusPeer[]) {
    const now = performance.now();
    const ids = new Set(peers.map(peer => peer.id));
    for (const [id, visitor] of visitors) if (!ids.has(id)) remove(id, visitor);
    for (const peer of peers) {
      let visitor = visitors.get(peer.id);
      const kind = peer.avatar === 1 ? 'linh' : 'cadet';
      if (visitor && visitor.rig.kind !== kind) {
        remove(peer.id, visitor);
        visitor = undefined;
      }
      const room = rooms.find(b => roomContainsPlayer(b, peer, visitor?.room === b.name))?.name;
      if (!visitor) {
        const rig = createCampusCharacter(kind, true, geometryPool);
        rig.group.scale.setScalar(1.16);
        rig.group.position.set(peer.x, campusFloorHeight(peer), peer.z);
        rig.group.rotation.y = peer.heading;
        scene.add(rig.group);
        const label = document.createElement('span');
        label.className = 'campus-peer-name';
        label.textContent = peer.name;
        label.hidden = true;
        host.append(label);
        visitor = { rig, label, target: peer, room, travel:nextPeerTravel(undefined, peer.x, peer.z, now), stride:0, overlapAngle: parseInt(peer.id.slice(0,4),16) / 65536 * Math.PI * 2 };
        visitors.set(peer.id, visitor);
      }
      const travel = nextPeerTravel(visitor.travel, peer.x, peer.z, now, room !== visitor.room, peer.gait);
      visitor.travel = travel;
      if (visitor.target.name !== peer.name) visitor.label.textContent = peer.name;
      visitor.target = peer;
      visitor.room = room;
    }
    if (!visitors.size) {
      for (const geometry of geometryPool.values()) geometry.dispose();
      geometryPool.clear();
    }
  }

  return {
    sync,
    hide() {
      for (const {rig,label} of visitors.values()) { rig.group.visible = false; label.hidden = true; }
    },
    draw(camera: THREE.Camera, player: THREE.Vector3, interior: string, time: number, dt: number, reduced: boolean, labels: boolean) {
      if (!visitors.size) return;
      const width = host.clientWidth, height = host.clientHeight;
      camera.updateMatrixWorld();
      for (const visitor of visitors.values()) {
        const {rig,label,target,travel,room,overlapAngle} = visitor;
        const pos = rig.group.position;
        const fraction = peerTravelFraction(travel, time);
        const x = travel.fromX + (travel.x - travel.fromX) * fraction;
        const z = travel.fromZ + (travel.z - travel.fromZ) * fraction;
        // Separate overlapping avatars without advancing their walking cycle.
        const spread = Math.max(0, 1 - Math.hypot(x-player.x, z-player.z));
        pos.x = x + Math.cos(overlapAngle)*spread;
        pos.z = z + Math.sin(overlapAngle)*spread;
        const blend = 1 - Math.exp(-dt*10);
        pos.y = campusFloorHeight(pos);
        rig.group.rotation.y += Math.atan2(Math.sin(target.heading-rig.group.rotation.y),Math.cos(target.heading-rig.group.rotation.y))*blend;
        rig.group.visible = (room ?? 'outside') === interior;
        anchor.copy(pos); anchor.y += 2.85; anchor.project(camera);
        const onScreen = Math.abs(anchor.x)<1.08 && Math.abs(anchor.y)<1.1 && Math.abs(anchor.z)<=1 && rig.group.visible;
        label.hidden = !onScreen || !labels;
        if (!onScreen) continue;
        updateCharacterDetail(rig,pos.distanceToSquared(player));
        animateCharacter(rig,time/1000 + overlapAngle,false,reduced);
        const travelled = travel.distance * (fraction - peerTravelFraction(travel, time - dt * 1000));
        const moving = travelled > .001;
        const running = moving && (target.gait ? target.gait === 'run' : travel.duration > 0 && travel.distance * 1000 / travel.duration > 7);
        visitor.stride += travelled;
        const stride = moving && !reduced ? Math.sin(visitor.stride * (running ? 1.7 : 2)) : 0;
        rig.leftLeg.rotation.x = stride * (running ? .74 : .47);
        rig.rightLeg.rotation.x = -rig.leftLeg.rotation.x;
        rig.knees[0].rotation.x = Math.max(0,-stride) * .56;
        rig.knees[1].rotation.x = Math.max(0,stride) * .56;
        rig.leftArm.rotation.x -= stride * .45;
        rig.rightArm.rotation.x += stride * .45;
        playAnMotion(rig, moving ? (running ? 'Running' : 'Standard Walk') : null,
          dt, reduced, undefined, moving ? travelled / (running ? 9 : 5) : dt);
        if (!label.hidden) label.style.transform = `translate(${Math.round((anchor.x+1)*width/2)}px,${Math.round((1-anchor.y)*height/2)}px) translate(-50%,-100%)`;
      }
    },
    dispose() {
      sync([]);
    },
  };
}
