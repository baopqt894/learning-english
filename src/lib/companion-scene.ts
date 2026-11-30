import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canWalkCampus, campusFloorHeight } from './campus-map';
import type { CompanionSpecies } from './campus-companion';

function companionModel(species: CompanionSpecies, level: number) {
  const coat = {
    dog: 0xd6a26a,
    cat: 0xd88d4a,
    rabbit: 0xf4ddbe,
    fox: 0xc96c38,
    duck: 0xf3c942,
    tortoise: 0x9aab69,
  }[species];
  const cream = 0xffe8bf,
    dark = 0x392e28;
  const parts: THREE.BufferGeometry[] = [];
  function piece(
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    colour: number,
    tilt = 0,
    point = false,
  ) {
    const shape = point ? new THREE.ConeGeometry(1, 2, 8) : new THREE.SphereGeometry(1, 12, 9);
    const geo = shape.toNonIndexed();
    shape.dispose();
    geo.scale(sx, sy, sz);
    geo.rotateZ(tilt);
    geo.translate(x, y, z);
    const tint = new THREE.Color(colour),
      count = geo.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) tint.toArray(colors, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(geo);
  }
  const turtle = species === 'tortoise',
    duck = species === 'duck',
    rabbit = species === 'rabbit',
    fox = species === 'fox';
  const headY = turtle ? 0.39 : 0.67,
    headZ = turtle ? 0.31 : 0.27;
  piece(0, turtle ? 0.25 : 0.34, 0, 0.22, turtle ? 0.16 : 0.23, 0.33, coat);
  if (turtle) {
    piece(0, 0.31, -0.05, 0.255, 0.19, 0.32, 0x876643);
    for (const side of [-1, 1])
      for (const z of [-0.17, 0.015, 0.16])
        piece(0.126 * side, 0.435, z - 0.05, 0.083, 0.052, 0.084, 0xb08951);
  }
  piece(0, headY, headZ, turtle ? 0.155 : 0.24, turtle ? 0.145 : 0.215, turtle ? 0.155 : 0.21, coat);
  for (const side of [-1, 1]) {
    if (duck) {
      piece(side * 0.1, 0.085, 0.055, 0.074, 0.065, 0.12, 0xe49335);
      piece(side * 0.19, 0.36, -0.04, 0.07, 0.125, 0.19, 0xeaba3b, -side * 0.18);
    } else
      for (const z of [-0.19, 0.17])
        piece(
          side * 0.14,
          turtle ? 0.085 : 0.14,
          z,
          0.085,
          turtle ? 0.08 : 0.145,
          0.092,
          turtle ? coat : cream,
        );
    if (!turtle && !duck) {
      const pointed = species === 'cat' || fox;
      piece(
        side * 0.17,
        pointed ? 0.855 : rabbit ? 0.69 : 0.68,
        0.23,
        pointed ? 0.098 : rabbit ? 0.085 : 0.095,
        rabbit ? 0.245 : pointed ? 0.15 : 0.19,
        0.072,
        pointed ? coat : rabbit ? cream : 0xb8834f,
        -side * (rabbit ? 0.39 : 0.22),
        pointed,
      );
      if (pointed || rabbit)
        piece(
          side * 0.18,
          pointed ? 0.86 : 0.675,
          0.27,
          0.048,
          rabbit ? 0.164 : 0.073,
          0.037,
          rabbit ? 0xe4b4a2 : 0xebbb98,
          -side * 0.26,
          pointed,
        );
    }
    piece(
      side * (turtle ? 0.066 : 0.09),
      headY + 0.027,
      headZ + (turtle ? 0.132 : 0.184),
      0.033,
      0.04,
      0.028,
      dark,
    );
    piece(
      side * (turtle ? 0.066 : 0.09) - 0.009,
      headY + 0.039,
      headZ + (turtle ? 0.156 : 0.207),
      0.011,
      0.011,
      0.008,
      0xffffff,
    );
    if (!turtle && !duck) piece(side * 0.05, 0.608, 0.452, 0.074, 0.053, 0.06, cream);
  }
  if (duck) piece(0, 0.617, 0.478, 0.108, 0.046, 0.096, 0xe9922c);
  else if (!turtle) piece(0, 0.635, 0.51, 0.032, 0.024, 0.019, rabbit || species === 'cat' ? 0xbf7771 : dark);
  if (!turtle) {
    const puffy = fox || species === 'dog';
    piece(
      0.05,
      duck ? 0.39 : rabbit ? 0.32 : 0.46,
      -0.3,
      rabbit ? 0.095 : puffy ? 0.088 : 0.055,
      duck || rabbit ? 0.1 : puffy ? 0.21 : 0.25,
      0.085,
      rabbit ? cream : coat,
      -0.37,
    );
    if (fox) piece(0.1, 0.62, -0.3, 0.068, 0.09, 0.073, cream, -0.42);
  }
  if (level >= 2) {
    const y = turtle ? 0.32 : 0.51,
      z = turtle ? 0.22 : 0.24;
    piece(0, y, z, 0.18, 0.066, 0.157, 0x32827d);
    piece(-0.07, y - 0.07, z + 0.11, 0.05, 0.1, 0.05, 0x286f6a, -0.43);
  }
  if (level >= 3)
    piece(0.195, turtle ? 0.29 : 0.33, -0.02, 0.073, 0.103, 0.126, level === 4 ? 0x627646 : 0xbe8846);
  if (level >= 4) {
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.029 : 0.061,
        a = Math.PI / 2 + (i * Math.PI) / 5;
      const x = r * Math.cos(a),
        y = r * Math.sin(a);
      if (i === 0) star.moveTo(x, y);
      else star.lineTo(x, y);
    }
    star.closePath();
    const badge = new THREE.ExtrudeGeometry(star, { depth: 0.014, bevelEnabled: false });
    badge.translate(0, turtle ? 0.32 : 0.5, turtle ? 0.373 : 0.39);
    const tint = new THREE.Color(0xf4c34f),
      colors = new Float32Array(badge.attributes.position.count * 3);
    for (let i = 0; i < badge.attributes.position.count; i++) tint.toArray(colors, i * 3);
    badge.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(badge);
  }
  const geometry = mergeGeometries(parts)!;
  parts.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
  );
  mesh.name = 'campus-companion-' + species;
  mesh.castShadow = true;
  return mesh;
}

export function createCompanionFollower(scene: THREE.Scene) {
  let pet: ReturnType<typeof companionModel> | undefined,
    current: CompanionSpecies | undefined,
    stage = 0;
  // Follow the player's actual footsteps through gates and around desks.
  const trail: THREE.Vector3[] = [];
  const target = new THREE.Vector3();
  function clear() {
    if (pet) {
      scene.remove(pet);
      pet.geometry.dispose();
      pet.material.dispose();
      pet = undefined;
    }
    trail.length = 0;
  }
  return {
    update(
      species: CompanionSpecies | undefined,
      level: number,
      pos: THREE.Vector3,
      heading: number,
      dt: number,
      time: number,
      reduced: boolean,
      hidden: boolean,
    ) {
      if (species !== current || level !== stage) {
        clear();
        current = species;
        stage = level;
        if (species) {
          pet = companionModel(species, level);
          scene.add(pet);
        }
      }
      if (!pet) return;
      pet.visible = !hidden;
      const last = trail.at(-1);
      if (!last || last.distanceToSquared(pos) > 16) {
        trail.length = 0;
        const start = pos.clone();
        start.x -= Math.sin(heading) * 0.9;
        start.z -= Math.cos(heading) * 0.9;
        if (!canWalkCampus(start.x, start.z)) start.copy(pos);
        start.y = campusFloorHeight(start);
        trail.push(start, pos.clone());
        pet.position.copy(start);
        pet.rotation.y = heading;
      } else if (last.distanceToSquared(pos) > 0.0225) {
        trail.push(pos.clone());
        if (trail.length > 12) trail.shift();
      }
      target.copy(pos);
      let remaining = 0.9;
      for (let i = trail.length - 1; i >= 0; i--) {
        const length = target.distanceTo(trail[i]);
        if (length > remaining) {
          target.lerp(trail[i], remaining / length);
          break;
        }
        target.copy(trail[i]);
        remaining -= length;
      }
      const dx = target.x - pet.position.x,
        dz = target.z - pet.position.z;
      if (dx * dx + dz * dz > 0.002)
        pet.rotation.y +=
          Math.atan2(
            Math.sin(Math.atan2(dx, dz) - pet.rotation.y),
            Math.cos(Math.atan2(dx, dz) - pet.rotation.y),
          ) *
          (1 - Math.exp(-dt * 12));
      pet.position.lerp(target, 1 - Math.exp(-dt * 13));
      pet.position.y =
        target.y +
        (reduced ? 0 : Math.min(0.035, Math.hypot(dx, dz) * 0.08) * Math.abs(Math.sin(time * 0.011)));
      pet.scale.setScalar(0.8 + Math.min(level - 1, 8) * 0.035);
    },
    dispose: clear,
  };
}
