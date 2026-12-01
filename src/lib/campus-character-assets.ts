import { Texture, TextureLoader, SRGBColorSpace } from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { installCharacterAsset, type CharacterKind } from './campus-character.ts';
import manifest from '../../public/models/tripo-h31/manifest.json';

import { compactCharacterTexture } from './campus-character-textures.ts';

const textures = new Map<string, Texture>();
const installed = new Set<string>();

async function loadAtlas(url: string, index: number, signal: AbortSignal) {
  const cached = textures.get(url);
  if (cached) return cached;
  const response = await fetch(url, {signal});
  if (!response.ok) throw new Error(`Texture HTTP ${response.status}`);
  const objectUrl = URL.createObjectURL(await response.blob());
  try {
    const texture = await new TextureLoader().loadAsync(objectUrl);
    signal.throwIfAborted();
    if (index === 0) texture.colorSpace = SRGBColorSpace;
    texture.flipY = false;
    texture.userData.sharedCharacterAtlas = true;
    textures.set(url, texture);
    return texture;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function loadCast(signal: AbortSignal) {
  const queue = manifest.characters.filter(asset => !installed.has(asset.kind));
  if (!queue.length) return;
  const connection = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection;
  const compact = matchMedia('(pointer: coarse)').matches || connection?.saveData;
  const atlases = manifest.textures.map((texture, index) => {
    const pending = loadAtlas(compact ? compactCharacterTexture(texture.url) : texture.url, index, signal);
    // A cancelled fetch can settle before the first GLB asks for this texture.
    void pending.catch(() => undefined);
    return pending;
  });
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({name: 'CAMPUS_original_textures', loadTexture: (index: number) => atlases[index]}));
  async function worker() {
    while (!signal.aborted) {
      const asset = queue.shift();
      if (!asset) return;
      try {
        const compressed = typeof DecompressionStream !== 'undefined';
        const url = compressed ? asset.url.replace('.glb?', '.glb.gz?') : asset.url;
        const response = await fetch(url, {signal});
        if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
        const buffer = compressed
          ? await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
          : await response.arrayBuffer();
        signal.throwIfAborted();
        const gltf = await loader.parseAsync(buffer, '/models/tripo-h31/');
        signal.throwIfAborted();
        const root = gltf.scene.children[0];
        if (!root?.isObject3D) throw new Error('Missing character root');
        installCharacterAsset(asset.kind as CharacterKind, root, gltf.animations);
        installed.add(asset.kind);
      } catch (error) {
        if (!signal.aborted) console.warn(`Using local character for ${asset.kind}`, error);
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
}

type CastLoad = {controller: AbortController; ready: Promise<void>; viewers: number};
let loading: CastLoad | undefined;

/** The campus and the character gallery can share a load until the last viewer leaves. */
export function acquireCampusCharacters() {
  if (!loading) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 45_000);
    const ready = loadCast(controller.signal).catch(error => {
      if (!controller.signal.aborted) console.warn('Character assets could not be loaded', error);
    }).finally(() => {
      window.clearTimeout(timeout);
      if (loading?.controller === controller) loading = undefined;
    });
    loading = {controller, ready, viewers: 0};
  }
  const batch = loading;
  batch.viewers++;
  let released = false;
  function release() {
    if (released) return;
    released = true;
    batch.viewers--;
    // React can immediately reacquire the same scene during an effect remount.
    queueMicrotask(() => {
      if (batch.viewers === 0 && loading === batch) {
        loading = undefined;
        batch.controller.abort();
      }
    });
  }
  return {ready: batch.ready, release};
}
