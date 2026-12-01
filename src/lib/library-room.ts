import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCampusSurfaces, createContactMaterial, seededRandom, worldAlignedUV } from './campus-surfaces';
import { sceneryKit } from './campus-scenery-kit';
import {LIBRARY,LIBRARY_FLOOR as F,LIBRARY_SHELVES,LIBRARY_TABLES,LIBRARY_CHAIRS,LIBRARY_CABINETS,LIBRARY_DOOR} from './library-layout';

/** Real room geometry, sharing the approved plan with collisions; furniture is built on first approach. */
export function createLibraryRoom(finish:ReturnType<typeof createCampusSurfaces>){
  const structure=new THREE.Group();structure.name='Library · 7.50 × 5.50 m architecture';structure.position.set(LIBRARY.x,0,LIBRARY.z);
  function painted(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;draw(canvas.getContext('2d')!);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
  }
  const oakMap=painted(512,128,c=>{
    c.fillStyle='#bb9b70';c.fillRect(0,0,512,128);const rand=seededRandom(4831);
    for(let i=0;i<380;i++){const y=rand()*128;c.strokeStyle=i%3?'rgba(82,54,25,.06)':'rgba(255,236,192,.12)';c.lineWidth=.3+rand()*.6;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(120,y+rand()*9,320,y-rand()*9,512,y);c.stroke();}
  });
  const oak=new THREE.MeshStandardMaterial({color:0xefd9b5,map:oakMap,roughness:.72});
  const edge=new THREE.MeshStandardMaterial({color:0xa16d37,map:oakMap,roughness:.78});
  const dark=new THREE.MeshStandardMaterial({color:0x5d432d,roughness:.86});
  const brass=new THREE.MeshStandardMaterial({color:0xc9a458,roughness:.32,metalness:.65});
  const tileMap=painted(192,192,c=>{
    c.fillStyle='#c5c4bb';c.fillRect(0,0,192,192);c.fillStyle='#edece6';c.fillRect(1,1,190,190);
    const rand=seededRandom(4532);for(let i=0;i<1800;i++){c.fillStyle=i%2?'#bcb8ac40':'#ffffff60';c.fillRect(rand()*192,rand()*192,1,1);}
  });tileMap.wrapS=tileMap.wrapT=THREE.RepeatWrapping;
  const tile=new THREE.MeshStandardMaterial({color:0xf7f8f4,map:tileMap,roughness:.92});
  function wall(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material){
    const g=new THREE.BoxGeometry(w,h,d);worldAlignedUV(g,new THREE.Vector3(x,y,z),m===tile?.45:1.4);
    const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=false;mesh.receiveShadow=false;structure.add(mesh);
  }
  const plaster=finish('stucco',0xf0dfc0),cap=finish('stone',0xe4ceb0);
  wall(0,F-.04,0,7.5,.08,5.5,tile);
  wall(0,F+1.28,-2.65,7.5,2.56,.2,plaster);
  wall(0,F+2.58,-2.65,7.5,.08,.22,cap);
  for(const side of [-1,1]){
    wall(side*3.65,F+.75,0,.2,1.5,5.5,plaster);wall(side*3.65,F+1.51,0,.23,.065,5.5,cap);
    const w=(7.5-LIBRARY_DOOR)/2,x=side*(7.5/4+LIBRARY_DOOR/4);
    wall(x,F+.30,2.65,w,.60,.2,plaster);wall(x,F+.62,2.65,w,.07,.23,cap);
    wall(side*.6,F+.38,2.65,.12,.76,.23,cap);
    wall(side*3.52,F+.07,0,.045,.14,5.1,edge);
  }
  wall(0,F+.07,-2.53,7.1,.14,.045,edge);
  wall(0,.18,2.93,1.7,.12,.45,cap);wall(0,.10,3.20,1.9,.10,.20,cap);

  function furnish(){
    const interior=new THREE.Group();interior.name='Library · five fitted shelves, eight reading seats, inward-facing entrance cabinets';interior.position.copy(structure.position);
    const kit=sceneryKit('Library · brasswork, pages and botany'),batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
    const contact=createContactMaterial();contact.opacity=.86;
    const rng=seededRandom(7193),covers=[0x466357,0x706c44,0x9f6344,0xc4975c,0x586b70,0xa2936e,0x796348];
    function part(g:THREE.BufferGeometry,m:THREE.Material){
      const list=batches.get(m)??[];list.push(g.index?g.toNonIndexed():g);if(g.index)g.dispose();batches.set(m,list);
    }
    function box(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material,r=.006){part(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/4,h/4,d/4)).translate(x,y,z),m);}
    function contactAt(x:number,y:number,z:number,w:number,d:number){part(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,y+.006,z),contact);}
    function mark(x:number,z:number,w:number,d:number){contactAt(x,F,z,w,d);}
    function plant(x:number,y:number,z:number,size=.18){
      kit.pot(x,y+size*.45,z,size,size*.9,size,0xbcab79);kit.drum(x,y+size*.9,z,size*.87,.012,size*.87,0x514331);
      for(let i=0;i<12;i++){const a=i*2.4,r=size*(.2+(i%3)*.19);kit.leaf(x+Math.sin(a)*r,y+size*(1.08+i%4*.13),z+Math.cos(a)*r,size*.66,size*.20,size*.41,[0x537333,0x769344,0x899f47][i%3],.2,a,.25);}
    }
    // Every shelf is drawn locally facing +z, then the whole assembly is rotated inward.
    for(const s of LIBRARY_SHELVES){
      const group=new THREE.Group();group.position.set(s.x,0,s.z);group.rotation.y=s.yaw;interior.add(group);
      const local=new Map<THREE.Material,THREE.BufferGeometry[]>();
      function sb(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material,r=.007){
        const g=new RoundedBoxGeometry(w,h,d,2,Math.min(r,h/4,w/4,d/4)).translate(x,y,z);const list=local.get(m)??[];list.push(g.toNonIndexed());g.dispose();local.set(m,list);
      }
      const W=s.length,D=s.depth,H=1.92;
      sb(0,F+.055,0,W,.11,D,edge);sb(0,F+H/2,-D/2+.025,W,H,.05,dark);
      for(const sign of [-1,1]){sb(sign*(W/2-.035),F+H/2,0,.07,H,D,oak);sb(sign*(W/2-.04),F+H/2,D/2-.018,.035,H+.04,.045,edge);}
      sb(0,F+H+.02,0,W+.035,.09,D+.025,oak);sb(0,F+H-.045,D/2-.005,W,.038,.046,edge);
      for(let row=0;row<4;row++){
        const y=F+.13+row*.435;sb(0,y,0,W-.12,.048,D-.03,oak);
        let x=-W/2+.12;let i=0;
        while(x<W/2-.16){
          const w=.055+rng()*.045,h=.245+rng()*.103,d=D*.63;
          const col=covers[(row*3+i)%covers.length];
          // Instance details are transformed to the shelf's world-local pose.
          kit.at(s.x,s.z,s.yaw,()=>{
            kit.block(x+w/2,y+.04+h/2,.035,w,h,d,col);
            kit.block(x+w/2,y+.04+h/2,.035+d/2+.003,w*.68,h*.84,.009,col);
            for(const dy of [h*.18,h*.76])kit.block(x+w/2,y+.04+dy,.035+d/2+.010,w*.76,.006,.005,0xcdb582);
            kit.block(x+w/2,y+.045+h*.46,.035+d/2+.012,w*.48,.026,.005,0xddd1a9);
          });x+=w+.012;i++;
        }
        sb(0,y-.035,D/2+.004,.28,.035,.01,brass);
      }
      for(const [m,geos] of local){const g=mergeGeometries(geos,false)!;geos.forEach(g=>g.dispose());const mesh=new THREE.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=false;group.add(mesh);}
      mark(s.x,s.z,s.w+.07,s.d+.07);
    }
    function book(x:number,y:number,z:number,w=.20,d=.27,open=false,col=0x466357){
      contactAt(x,y,z,w+.025,d+.025);
      if(!open){kit.block(x,y+.018,z,w,.036,d,col);kit.block(x+.003,y+.02,z,w-.014,.022,d-.015,0xe9d9b7);kit.block(x,y+.039,z,w+.004,.008,d+.005,col);return;}
      for(const side of [-1,1]){
        kit.block(x+side*w*.245,y+.008,z,w*.5,.016,d,0x6e6745,side*-.04);
        kit.block(x+side*w*.24,y+.020,z,w*.47,.012,d-.012,0xf5e8cb,side*-.04);
        for(let line=0;line<10;line++)kit.block(x+side*w*.24,y+.028,z-d*.37+line*d*.075,w*.35,.0015,.0019,0x99896e);
      }
      kit.block(x,y+.026,z,.008,.012,d-.005,0xbfae87);
    }
    function lamp(x:number,z:number,y:number){
      contactAt(x,y,z,.19,.19);
      kit.drum(x,y+.015,z,.14,.03,.14,0x98753b);kit.drum(x,y+.038,z,.105,.015,.105,0xb49a56);
      const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(x,y+.04,z),new THREE.Vector3(x-.03,y+.18,z-.025),new THREE.Vector3(x+.025,y+.30,z),new THREE.Vector3(x+.055,y+.30,z+.035)]);
      part(new THREE.TubeGeometry(curve,12,.009,8,false),brass);
      const shade=new THREE.SphereGeometry(.10,20,10,0,Math.PI*2,0,Math.PI/2).scale(1.40,.85,1.10).rotateX(-.22).translate(x+.055,y+.28,z+.035);
      part(shade,new THREE.MeshStandardMaterial({color:0x52603c,roughness:.48,side:THREE.DoubleSide}));
      kit.drum(x+.055,y+.265,z+.035,.23,.008,.17,0xe5cf8b,0,0,-.22);
    }
    for(const t of LIBRARY_TABLES){
      const y=F+.75;
      box(t.x,y-.035,t.z,t.w,.07,t.d,oak,.035);box(t.x,y-.083,t.z,t.w-.05,.025,t.d-.03,edge);
      for(const side of [-1,1])for(const end of [-1,1]){
        box(t.x+side*.58,F+.34,t.z+end*.33,.065,.68,.065,edge);
        mark(t.x+side*.58,t.z+end*.33,.19,.19);
      }
      box(t.x,F+.60,t.z+.30,t.w-.14,.12,.04,edge);box(t.x,F+.60,t.z-.30,t.w-.14,.12,.04,edge);
      book(t.x-.24,y+.009,t.z-.17,.35,.245,true);book(t.x+.25,y+.009,t.z+.18,.35,.245,true);
      book(t.x+.29,y+.008,t.z-.20,.18,.25,false,0x625f38);book(t.x-.32,y+.008,t.z+.19,.18,.25,false,0x9e6045);
      for(const side of [-1,1])lamp(t.x+side*.53,t.z-side*.27,y+.004);
      kit.drum(t.x,y+.063,t.z,.075,.12,.075,0x566443);
      for(let i=0;i<7;i++)kit.drum(t.x+Math.sin(i*2.4)*.021,y+.16+(i%3)*.008,t.z+Math.cos(i*2.4)*.021,.006,.15,.006,0xc69c4d);
      for(const sign of [-1,1])kit.block(t.x+sign*.11,y+.014,t.z+sign*.27,.009,.009,.16,0xd3aa54,0,sign*.15);
      mark(t.x,t.z,t.w+.18,t.d+.16);
    }
    for(const c of LIBRARY_CHAIRS){
      const seat=new RoundedBoxGeometry(.44,.075,.43,3,.03).rotateY(c.yaw).translate(c.x,F+.42,c.z);
      const back=new RoundedBoxGeometry(.43,.26,.045,3,.018).rotateY(c.yaw).translate(c.x+Math.sin(c.yaw)*.20,F+.78,c.z+Math.cos(c.yaw)*.20);
      const chairPaint=new THREE.MeshStandardMaterial({color:0x526845,roughness:.72});
      part(seat,chairPaint);part(back,chairPaint);
      contactAt(c.x,F+.40,c.z,.42,.40);
      kit.at(c.x,c.z,c.yaw,()=>{
        for(const side of [-1,1])for(const end of [-1,1])kit.drum(side*.175,F+.20,end*.175,.025,.40,.025,0x4e5741,0,0,end*.025);
        for(const side of [-1,1])kit.drum(side*.19,F+.62,.20,.022,.42,.022,0x555b40);
        for(const side of [-1,1])kit.globe(side*.175,F+.78,.229,.015,.015,.009,0xbfa769);
      });mark(c.x,c.z,.48,.48);
    }
    for(const c of LIBRARY_CABINETS){
      const base=new THREE.Group();base.position.set(c.x,0,c.z);base.rotation.y=c.yaw;base.name='Entrance cabinet · functional front points north';interior.add(base);
      function cb(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material){const mesh=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(.012,h/4,w/4,d/4)),m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=false;base.add(mesh);}
      cb(0,F+.05,0,c.w-.04,.10,c.d-.03,edge);cb(0,F+.41,-.275,c.w,.72,.05,oak);
      cb(0,F+.79,0,c.w+.02,.075,c.d+.02,oak);
      for(const side of [-1,1])cb(side*(c.w/2-.035),F+.42,0,.07,.74,c.d,oak);
      cb(0,F+.10,0,c.w-.08,.04,c.d,edge);
      for(const x of [-.70,0,.70]){
        cb(x,F+.42,.265,.66,.59,.055,oak);cb(x,F+.42,.298,.58,.49,.012,edge);cb(x,F+.42,.308,.55,.46,.012,oak);
        cb(x+.20,F+.47,.329,.027,.035,.022,brass);
      }
      // Accessories use the exact same half turn; their service faces also point inward.
      kit.at(c.x,c.z,c.yaw,()=>{
        if(c.role==='returns'){
          kit.block(.25,F+.94,0,.55,.23,.26,0x9f7849);kit.block(.25,F+.94,-.125,.55,.23,.025,0xa77f4b);
          for(const x of [.08,.25,.42])for(const y of [F+.89,F+.96,F+1.03]){
            kit.block(x,y,.133,.14,.055,.016,0xc49a5c);kit.block(x,y,.146,.055,.013,.008,0xc4af78);
          }
          kit.block(-.55,F+.85,0,.38,.06,.26,0xa57a42);kit.block(-.55,F+.89,0,.32,.03,.21,0xe3d8b9);
        }else{
          kit.block(.55,F+.84,0,.27,.04,.18,0x5d5b43);kit.block(.55,F+.98,-.035,.32,.23,.025,0x4b5447,.0,0,-.25);
          kit.block(.55,F+.98,-.014,.28,.19,.006,0xe2dcc5,0,0,-.25);
          for(let i=0;i<9;i++)kit.block(-.12-i*.065,F+.94,0,.052,.24+(i%3)*.025,.18,covers[i%7],0,0,.03);
        }
      });
      plant(c.x+(c.x<0?-.80:.80),F+.84,c.z,.20);mark(c.x,c.z,c.w+.07,c.d+.06);
    }
    plant(-2.93,F+1.99,-2.28,.22);plant(2.93,F+1.99,-2.28,.22);
    kit.drum(0,F+2.005,-2.25,.20,.02,.15,0x937743);kit.drum(0,F+2.08,-2.25,.016,.14,.016,0xad9154);
    kit.globe(0,F+2.24,-2.25,.26,.26,.26,0x789e9c);
    for(let i=0;i<9;i++)kit.leaf(Math.sin(i*1.7)*.116,F+2.24+Math.cos(i*1.3)*.08,-2.25+Math.cos(i*1.7)*.09,.09,.035,.07,0xc8b379,.1,i*.8);
    interior.add(kit.finish());
    for(const [m,parts] of batches){const g=mergeGeometries(parts,false)!;parts.forEach(p=>p.dispose());const mesh=new THREE.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=false;interior.add(mesh);}
    interior.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=false;o.receiveShadow=false;}});
    return interior;
  }
  return {structure,furnish};
}
