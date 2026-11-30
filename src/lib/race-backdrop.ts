import * as THREE from 'three';

/** A race has a fixed camera. Keep the venue's colour and depth so the live
 * swimmers, water and runners can still pass behind rails and starting blocks. */
export function createRaceBackdrop(renderer: THREE.WebGLRenderer, campus: THREE.Scene,
  hemisphere: THREE.HemisphereLight, sun: THREE.DirectionalLight, liveObjects: THREE.Object3D[]) {
  const live = new THREE.Scene();
  live.fog = campus.fog;
  const fill = hemisphere.clone(), key = sun.clone();
  key.shadow.autoUpdate = false;
  key.shadow.needsUpdate = false;
  live.add(fill, key, key.target);
  const parents = liveObjects.map(object => object.parent!);
  const size = new THREE.Vector2();
  const vertices = new THREE.BufferGeometry();
  vertices.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
  const material = new THREE.ShaderMaterial({
    uniforms: { picture: {value:null}, depth: {value:null} },
    vertexShader: 'varying vec2 coord; void main(){ coord=position.xy*0.5+0.5; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'uniform sampler2D picture,depth; varying vec2 coord; void main(){ gl_FragColor=texture2D(picture,coord); gl_FragDepth=texture2D(depth,coord).r; }',
    depthFunc:THREE.AlwaysDepth, depthWrite:true, toneMapped:false,
  });
  const backdrop = new THREE.Mesh(vertices,material);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -Infinity;
  live.add(backdrop);
  let picture: THREE.FramebufferTexture | undefined;
  let target: THREE.WebGLRenderTarget | undefined;
  let active = false, captured = false;
  const restored = () => { captured = false; };
  renderer.domElement.addEventListener('webglcontextrestored', restored);
  function freeBuffers() {
    picture?.dispose();
    target?.dispose();
    picture = undefined;
    target = undefined;
    material.uniforms.picture.value = material.uniforms.depth.value = null;
    captured = false;
  }
  function leave() {
    if (!active) return;
    liveObjects.forEach((object,i)=>parents[i].attach(object));
    key.shadow.map = null;
    freeBuffers();
    active = false;
  }
  return {
    scene:live,
    prepare(camera:THREE.Camera, renderCampus:()=>void, changed:boolean) {
      renderer.getDrawingBufferSize(size);
      if (!active) {
        for (const object of liveObjects) live.attach(object);
        active = true;
      }
      if (target && (target.width !== size.x || target.height !== size.y)) freeBuffers();
      if (captured && !changed && !(renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate)) return;
      if (!target) {
        target = new THREE.WebGLRenderTarget(size.x,size.y);
        target.depthTexture = new THREE.DepthTexture(size.x,size.y,THREE.UnsignedIntType);
        picture = new THREE.FramebufferTexture(size.x,size.y);
        material.uniforms.picture.value = picture;
        material.uniforms.depth.value = target.depthTexture;
      }
      // Capture the displayed colour after the renderer's normal tone mapping.
      renderCampus();
      renderer.copyFramebufferToTexture(picture!);
      renderer.setRenderTarget(target);
      try { renderer.render(campus,camera); }
      finally { renderer.setRenderTarget(null); }
      fill.color.copy(hemisphere.color);
      fill.groundColor.copy(hemisphere.groundColor);
      fill.intensity = hemisphere.intensity;
      key.color.copy(sun.color);
      key.intensity = sun.intensity;
      key.position.copy(sun.position);
      key.target.position.copy(sun.target.position);
      key.shadow.map = sun.shadow.map;
      key.shadow.matrix.copy(sun.shadow.matrix);
      captured = true;
    },
    leave,
    dispose() {
      renderer.domElement.removeEventListener('webglcontextrestored', restored);
      leave();
      vertices.dispose();
      material.dispose();
    },
  };
}
