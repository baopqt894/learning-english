import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createCampusSurfaces,createContactMaterial,seededRandom,worldAlignedUV} from './campus-surfaces';
import {sceneryKit} from './campus-scenery-kit';
import {KITCHEN as B,KITCHEN_FLOOR as F,KITCHEN_REAR_HEIGHT,KITCHEN_ISLANDS,KITCHEN_SUPPORT,KITCHEN_CARTS} from './kitchen-layout';

/** A navigable, dimensioned teaching kitchen; ceiling services leave with the cutaway roof. */
export function createTeachingKitchen(finish:ReturnType<typeof createCampusSurfaces>){
  const structure=new THREE.Group();structure.name='Teaching kitchen · 47.8 × 28.8 m clear floor';structure.position.set(B.x,0,B.z);
  function paint(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
  const material=(color:number,roughness=.75,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const green=material(0x70805a,.64),edgeGreen=material(0x4b6041),steel=material(0xd0d7d0,.34,.18),dark=material(0x35403a),glassBlack=material(0x26332f,.27),cream=material(0xf3e7d0,.65),brass=material(0xb9a376,.4,.35),rubber=material(0x303a31,.96);
  steel.map=paint(256,128,c=>{c.fillStyle='#ffffff';c.fillRect(0,0,256,128);const r=seededRandom(8273);for(let i=0;i<260;i++){c.strokeStyle='rgba(95,105,90,.055)';const y=r()*128;c.beginPath();c.moveTo(0,y);c.lineTo(256,y+.25);c.stroke();}});
  const jarGlass=new THREE.MeshStandardMaterial({color:0xebf0df,transparent:true,opacity:.24,roughness:.3,depthWrite:false});
  const spices=[material(0xa77b48),material(0xc6b06c),material(0x8d9c58),material(0xc78d54)];
  const grain=paint(512,128,c=>{c.fillStyle='#ba9a6d';c.fillRect(0,0,512,128);const rnd=seededRandom(7411);for(let i=0;i<290;i++){const y=rnd()*128;c.strokeStyle=i%2?'rgba(255,240,190,.13)':'rgba(80,49,23,.07)';c.lineWidth=.5;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(120,y+rnd()*8,340,y-rnd()*8,512,y);c.stroke();}});
  const wood=material(0xf2d9b0,.71);wood.map=grain;
  const tileMap=paint(192,192,c=>{c.fillStyle='#c6c3b5';c.fillRect(0,0,192,192);c.fillStyle='#ecebe3';c.fillRect(1,1,190,190);const rnd=seededRandom(3192);for(let i=0;i<1800;i++){c.fillStyle=i%2?'#bdb5a52c':'#ffffff50';c.fillRect(rnd()*192,rnd()*192,1,1);}});tileMap.wrapS=tileMap.wrapT=THREE.RepeatWrapping;
  const tiles=material(0xf8f6ed,.93);tiles.map=tileMap;
  const plaster=finish('stucco',0xf0dfbf),stone=finish('stone',0xe2cfaf),glazed=material(0x81906b,.54);
  function wall(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material){const g=new THREE.BoxGeometry(w,h,d);worldAlignedUV(g,new THREE.Vector3(x,y,z),m===tiles?.6:1.2);const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=false;structure.add(mesh);}
  wall(0,F-.045,0,48,.09,29,tiles);wall(0,F+KITCHEN_REAR_HEIGHT/2,-14.5,48,KITCHEN_REAR_HEIGHT,.2,plaster);
  wall(0,F+KITCHEN_REAR_HEIGHT+.025,-14.5,48.1,.07,.24,stone);
  for(const side of [-1,1]){
    wall(side*24,F+.75,0,.2,1.50,29,plaster);wall(side*24,F+1.51,0,.24,.07,29,stone);
    wall(side*23.88,F+.6,0,.035,1.2,28.8,glazed);
    const w=24-2.65,x=side*(12+1.325);wall(x,F+.34,14.5,w,.68,.2,plaster);wall(x,F+.70,14.5,w,.07,.24,stone);
    wall(side*2.65,F+.43,14.5,.18,.86,.24,stone);
  }
  wall(0,F+.80,-14.38,47.8,1.60,.035,glazed);
  for(let x=-23.8;x<23.9;x+=.4)wall(x,F+.8,-14.355,.009,1.6,.009,edgeGreen);
  for(const y of [.4,.8,1.2])wall(0,F+y,-14.355,47.8,.009,.009,edgeGreen);
  wall(0,.19,14.8,5.8,.15,.6,stone);wall(0,.11,15.2,6.1,.10,.25,stone);
  const recipe=paint(1536,384,c=>{
    c.fillStyle='#e8e4d3';c.fillRect(0,0,1536,384);c.fillStyle='#3e5c47';c.fillRect(10,10,1516,364);c.fillStyle='#f2e8cd';c.textAlign='center';c.font='bold 69px Georgia';c.fillText('PREPARE · COOK · SHARE',768,88);
    ['Wash vegetables','Measure ingredients','Cook together','Clean your station'].forEach((s,i)=>{const x=206+i*375;c.fillStyle='#d2bd83';c.beginPath();c.ellipse(x,207,99,50,0,0,Math.PI*2);c.fill();c.fillStyle=['#86a454','#dbba6a','#b48558','#a9bdac'][i];c.beginPath();c.ellipse(x,197,75,30,0,0,Math.PI*2);c.fill();c.fillStyle='#f3ebd3';c.font='34px Georgia';c.fillText(s,x,315);});
  });
  const board=new THREE.Mesh(new THREE.PlaneGeometry(8.0,2.0),new THREE.MeshBasicMaterial({map:recipe,toneMapped:false}));board.position.set(0,F+2.08,-14.34);structure.add(board);

  function furnish(){
    const interior=new THREE.Group();interior.name='Teaching kitchen · 24 equipped islands and 96 standing places';interior.position.copy(structure.position);
    const kit=sceneryKit('Kitchen · produce, ingredients, cookware and fittings');
    const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();let pose=new THREE.Matrix4();
    const contact=createContactMaterial();contact.opacity=.85;
    function at(x:number,z:number,yaw:number,draw:()=>void){const previous=pose;pose=new THREE.Matrix4().makeRotationY(yaw).setPosition(x,0,z);try{draw();}finally{pose=previous;}}
    function part(g:THREE.BufferGeometry,m:THREE.Material){const a=g.index?g.toNonIndexed():g;if(a!==g)g.dispose();a.applyMatrix4(pose);const list=batches.get(m)??[];list.push(a);batches.set(m,list);}
    function box(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material,r=.009){part(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/4,h/4,d/4)).translate(x,y,z),m);}
    function drum(x:number,y:number,z:number,r:number,h:number,m:THREE.Material){part(new THREE.CylinderGeometry(r,r,h,20).translate(x,y,z),m);}
    function tube(points:THREE.Vector3[],r=.018,m=steel){part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),14,r,8,false),m);}
    function shade(x:number,y:number,z:number,w:number,d:number){part(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,y+.005,z),contact);}
    function cabinet(w:number,d:number,both=false,m=green,h=.90){
      box(0,F+.06,0,w-.09,.12,d-.08,dark);box(0,F+h/2,0,w,h-.12,d-.04,m,.018);box(0,F+h,0,w+.012,.075,d+.012,steel,.033);
      for(const side of both?[-1,1]:[1]){
        const n=Math.max(1,Math.round(w/.90));for(let i=0;i<n;i++){const x=-w/2+(i+.5)*w/n,z=side*(d/2+.007);
          box(x,F+.40,z,w/n-.035,.53,.025,edgeGreen);box(x,F+.40,z+side*.014,w/n-.075,.49,.014,m);
          box(x,F+.73,z,w/n-.035,.14,.025,m);box(x,F+.73,z+side*.024,Math.min(.25,w/n*.45),.02,.025,steel);
          box(x,F+.49,z+side*.024,.10,.022,.025,steel);
        }
      }
      shade(0,F,0,w+.18,d+.18);
    }
    function sink(x:number,y:number,z:number,w=1.0,d=.68){
      box(x,y+.045,z,w,.025,d,steel,.04);box(x,y+.063,z,w-.12,.02,d-.12,dark,.035);box(x,y+.048,z,w-.20,.035,d-.20,steel,.035);
      drum(x,y+.067,z,.036,.008,dark);
      for(const side of [-1,1]){box(x+side*(w/2-.025),y+.073,z,.05,.025,d,steel);box(x,y+.073,z+side*(d/2-.025),w,.025,.05,steel);}
      tube([new THREE.Vector3(x,y+.05,z-d/2-.09),new THREE.Vector3(x,y+.36,z-d/2-.09),new THREE.Vector3(x,y+.43,z-.06),new THREE.Vector3(x,y+.29,z+.04)]);
      for(const side of [-1,1])drum(x+side*.13,y+.09,z-d/2-.09,.025,.045,steel);
    }
    function pot(x:number,y:number,z:number,r=.30,lid=true){
      drum(x,y+.20,z,r,.38,steel);drum(x,y+.405,z,r*1.025,.035,lid?steel:dark);
      if(lid)drum(x,y+.45,z,.048,.06,dark);
      for(const side of [-1,1])box(x+side*(r+.06),y+.25,z,.17,.035,.07,dark);
      shade(x,y,z,r*2.4,r*2.4);
    }
    function hob(x:number,y:number,z:number,w=1.30){
      box(x,y+.027,z,w,.045,.80,glassBlack,.025);
      for(const dx of [-.29,.29])part(new THREE.TorusGeometry(.19,.008,5,28).rotateX(-Math.PI/2).translate(x+dx,y+.053,z),steel);
      for(const dx of [-.22,0,.22])drum(x+dx,y+.058,z+.30,.021,.008,brass);
      box(x,y+.055,z-.34,w-.12,.018,.065,dark);
      for(let i=0;i<16;i++)box(x+(i-7.5)*(w-.18)/16,y+.068,z-.34,.024,.008,.052,steel);
    }
    const bowlPoints=[new THREE.Vector2(0,.02),new THREE.Vector2(.07,.02),new THREE.Vector2(.15,.13),new THREE.Vector2(.16,.12),new THREE.Vector2(.09,0),new THREE.Vector2(0,0)];
    function bowl(x:number,y:number,z:number){part(new THREE.LatheGeometry(bowlPoints,20).translate(x,y,z),cream);shade(x,y,z,.34,.34);}
    function jug(x:number,y:number,z:number){drum(x,y+.16,z,.10,.30,cream);part(new THREE.TorusGeometry(.075,.014,6,18).translate(x+.13,y+.16,z),steel);box(x-.06,y+.32,z,.08,.02,.08,cream);}
    function mixer(x:number,y:number,z:number){box(x,y+.02,z,.40,.05,.33,cream,.03);box(x-.12,y+.28,z-.06,.12,.50,.21,cream,.03);box(x+.04,y+.49,z-.06,.39,.12,.22,cream,.04);bowl(x+.10,y+.05,z+.04);drum(x+.11,y+.35,z+.03,.012,.19,steel);}
    function prepBoard(x:number,y:number,z:number,w=.95,d=.50){box(x,y+.022,z,w,.04,d,wood,.035);shade(x,y,z,w+.06,d+.06);box(x+w*.22,y+.05,z,.022,.018,d*.65,steel);box(x+w*.22,y+.05,z+d*.39,.026,.025,d*.20,dark);}
    function ingredients(x:number,y:number,z:number,variant=0){
      bowl(x,y,z);
      const colors=[0x8eaa54,0xc98149,0xd8b35d,0x819d52];
      // Instance placements must inherit the current workstation transform.
      const p=new THREE.Vector3(),q=new THREE.Quaternion().setFromRotationMatrix(pose),yaw=new THREE.Euler().setFromQuaternion(q).y;
      for(let i=0;i<7;i++){p.set(x+Math.sin(i*2.4)*.09,y+.13+(i%2)*.025,z+Math.cos(i*2.4)*.09).applyMatrix4(pose);kit.globe(p.x,p.y,p.z,.10,.09,.08,colors[variant%4],0,yaw);}
    }
    function knives(x:number,y:number,z:number){box(x,y+.13,z,.22,.26,.17,wood,.015);for(let i=0;i<4;i++){box(x+(i-1.5)*.043,y+.32,z,.025,.16,.035,dark);box(x+(i-1.5)*.043,y+.21,z,.028,.09,.009,steel);}}
    function produce(x:number,y:number,z:number,variant:number,count=10){
      const p=new THREE.Vector3();
      for(let i=0;i<count;i++){p.set(x+(i%4-1.5)*.18,y+.08+(i%3)*.015,z+(Math.floor(i/4)-1)*.17).applyMatrix4(pose);kit.globe(p.x,p.y,p.z,.17,.13,.15,[0x85a24e,0xc58346,0xd1b25c,0xa86a49][variant%4],0,i*.6);}
    }
    function crate(x:number,y:number,z:number,variant:number){
      box(x,y+.025,z,1.03,.05,.65,wood);for(const side of [-1,1]){box(x+side*.50,y+.12,z,.035,.20,.65,wood);box(x,y+.12,z+side*.31,1.03,.20,.035,wood);}
      produce(x,y+.04,z,variant);
    }
    function herb(x:number,y:number,z:number){
      const p=new THREE.Vector3(x,y+.12,z).applyMatrix4(pose);kit.pot(p.x,p.y,p.z,.28,.24,.28,0xc4ab7a);
      for(let i=0;i<15;i++){p.set(x+Math.sin(i*2.4)*.15,y+.29+(i%4)*.04,z+Math.cos(i*2.4)*.15).applyMatrix4(pose);kit.leaf(p.x,p.y,p.z,.23,.06,.14,i%2?0x8caa54:0x668d41,.3,i*.6);}
    }
    for(const [i,s] of KITCHEN_ISLANDS.entries())at(s.x,s.z,0,()=>{
      cabinet(s.w,s.d,true);sink(-1.97,F+.94,0,1.04,.79);hob(.40,F+.94,0,1.38);pot(.22,F+.98,0,.30);
      for(const side of [-1,1]){prepBoard(-.75,F+.944,side*.73,.94,.46);prepBoard(1.80,F+.944,side*.73,.96,.46);}
      knives(2.35,F+.945,.08);ingredients(1.87,F+.95,-.03,i);ingredients(-.70,F+.95,0,i+1);jug(1.23,F+.95,.02);
      produce(1.80,F+1.00,.73,i,4);produce(-.75,F+1.00,-.73,i+1,4);
      for(const side of [-1,1]){
        box(side*2.71,F+.68,0,.025,.035,.65,steel);box(side*2.73,F+.49,.18,.016,.32,.23,cream);
      }
    });
    // Instructor bench is a working island rather than a wall counter.
    at(0,-11.2,0,()=>{cabinet(10,1.2,true);hob(-2.5,F+.94,0);pot(-2.5,F+.98,0,.24);prepBoard(0,F+.94,0,1.8,.75);ingredients(1.8,F+.94,0,0);jug(3.0,F+.94,.1);mixer(4.15,F+.94,0);});
    for(const s of KITCHEN_SUPPORT.filter(s=>s.role!=='teacher'))at(s.x,s.z,s.yaw,()=>{
      if(s.role==='cold'){
        cabinet(s.w,s.d,false,steel,2.30);
        for(const side of [-1,1]){box(side*.59,F+1.22,.57,1.13,2.09,.035,dark);box(side*.59,F+1.22,.60,1.09,2.05,.035,steel);box(side*.12,F+1.1,.65,.025,.69,.04,edgeGreen);}
        for(let i=0;i<5;i++)box(0,F+.12+i*.04,.64,2.12,.018,.018,dark);
      }else if(s.role==='oven'){
        cabinet(s.w,s.d,false,steel,2.30);
        for(const y of [.77,1.65]){
          box(0,F+y,.575,2.10,.68,.04,dark,.025);box(0,F+y,.60,1.86,.48,.025,glassBlack);
          for(const side of [-1,1])box(side*.82,F+y+.23,.64,.05,.03,.09,steel);
          box(0,F+y+.25,.69,1.69,.035,.035,steel);
          for(const line of [-.14,0,.14])box(0,F+y+line,.62,1.65,.018,.016,brass);
          for(const x of [-.70,.70])part(new THREE.CylinderGeometry(.035,.035,.025,16).rotateX(Math.PI/2).translate(x,F+y+.37,.65),dark);
        }
      }else if(s.role==='side'){
        cabinet(s.d,s.w);
        for(const x of [-9.4,-4.7,0,4.7,9.4])box(x,F+1.48,-.37,.04,1.10,.045,steel);
        for(const y of [1.40,1.95]){
          box(0,F+y,-.32,20.25,.045,.30,wood);
          for(let i=0;i<23;i++){const x=(i-11)*.84;if(i%3===0)bowl(x,F+y+.04,-.32);else{drum(x,F+y+.16,-.32,.12,.23,spices[i%4]);drum(x,F+y+.16,-.32,.135,.27,jarGlass);drum(x,F+y+.30,-.32,.135,.02,wood);}}
        }
        for(let n=0;n<7;n++){const x=(n-3)*2.7;
          if(n%3===0)sink(x,F+.94,0,1.5,.58);
          else if(n%3===1){prepBoard(x,F+.94,0,1.4,.55);ingredients(x+.35,F+.98,0,n);}
          else{mixer(x-.25,F+.94,0);jug(x+.45,F+.94,0);}
        }
      }else if(s.role==='handwash'||s.role==='dishwash'){
        cabinet(s.w,s.d);for(const x of [-4.3,-2.15,0,2.15,4.3])sink(x,F+.94,0,1.65,.85);
        box(-5.3,F+1.0,.05,.3,.14,.18,cream);box(-5.3,F+1.10,.05,.12,.03,.08,dark);
        for(let i=0;i<12;i++)box(5.25,F+.96+i*.025,0,.68,.02,.45,steel,.025);
      }else if(s.role==='aprons'){
        cabinet(s.w,s.d,false,green,1.80);for(let i=0;i<6;i++)box(-2.5+i,F+1.50,.68,.14,.08,.015,cream);
      }else if(s.role==='draining'){
        cabinet(s.w,s.d,false,steel,.90);
        for(const x of [-2,0,2])for(let i=0;i<10;i++){box(x,F+.97+i*.04,0,1.65,.025,.95,steel,.03);}
      }else if(s.role==='staging'){
        cabinet(s.w,s.d,true);
        for(let i=0;i<7;i++){const x=(i-3)*1.35;
          if(i%3===0){for(let j=0;j<5;j++)box(x,F+.96+j*.023,0,.92,.02,.65,steel,.02);}
          else if(i%3===1)crate(x,F+.94,0,i);else{jug(x-.25,F+.94,0);ingredients(x+.25,F+.94,0,i);}
        }
      }else{
        cabinet(s.w,s.d);
        const n=Math.round(s.w/.65);
        for(let i=0;i<n;i++){const x=-s.w/2+(i+.5)*s.w/n;drum(x,F+1.07,0,.12,.21,spices[i%4]);drum(x,F+1.07,0,.14,.25,jarGlass);drum(x,F+1.205,0,.145,.025,wood);}
        for(const y of [1.5,2.0]){
          box(0,F+y,-.37,s.w,.045,.38,wood);
          for(let i=0;i<n;i++){const x=-s.w/2+(i+.5)*s.w/n;drum(x,F+y+.16,-.37,.10,.26,cream);box(x,F+y+.16,-.255,.10,.055,.012,green);}
        }
        if(s.role==='tools'){herb(-4.4,F+2.03,-.37);herb(4.4,F+2.03,-.37);}
      }
    });
    for(const c of KITCHEN_CARTS)at(c.x,c.z,0,()=>{
      for(const side of [-1,1])for(const end of [-1,1]){part(new THREE.CylinderGeometry(.065,.065,.035,16).rotateZ(Math.PI/2).translate(side*.36,F+.07,end*.30),rubber);box(side*.36,F+.50,end*.30,.025,.88,.025,steel);}
      for(const y of [.20,.60,1.0])box(0,F+y,0,.88,.035,.76,steel);
      jug(-.20,F+1.04,0);ingredients(.19,F+1.04,0,2);shade(0,F,0,1.0,.92);
    });
    for(const side of [-1,1]){
      for(const x of [side*6.0,side*13.5]){
        box(x,F+.008,12.5,5.8,.012,.12,steel);for(let i=0;i<45;i++)box(x+(i-22)*.12,F+.017,12.5,.025,.01,.10,dark);
      }
    }
    // No exterior sun/tree shadows fall through the removed roof: local contact planes anchor the equipment.
    interior.add(kit.finish());for(const [m,geos] of batches){const g=mergeGeometries(geos,false)!;geos.forEach(g=>g.dispose());const mesh=new THREE.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=false;interior.add(mesh);}
    interior.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=false;o.receiveShadow=false;}});
    return interior;
  }
  return {structure,furnish};
}
