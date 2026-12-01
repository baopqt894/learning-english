import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createCampusSurfaces,createContactMaterial,seededRandom,worldAlignedUV} from './campus-surfaces';
import {sceneryKit} from './campus-scenery-kit';
import {DINING_FLOOR as F,DINING_REAR_HEIGHT,DINING_TABLETOP,diningLayout} from './dining-layout';

type Room=Parameters<typeof diningLayout>[0];
/** The approved dining room is real geometry; its measured footprints also drive navigation. */
export function createDiningRoom(b:Room,finish:ReturnType<typeof createCampusSurfaces>){
  const structure=new THREE.Group();structure.name='Dining hall · measured 18.8 × 12.8 m clear interior';structure.position.set(b.x,0,b.z);
  const layout=diningLayout({x:0,z:0,w:b.w,d:b.d});
  const palette={cream:0xf4e7cd,green:0x626b3e,steel:0xa5b0a8,dark:0x33413b,oak:0xc49a61};
  const mat=(color:number,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  function texture(w:number,h:number,paint:(ctx:CanvasRenderingContext2D)=>void){
    const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d')!);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
  }
  const grain=texture(512,128,c=>{
    c.fillStyle='#bc9864';c.fillRect(0,0,512,128);const rand=seededRandom(1943);
    for(let i=0;i<370;i++){const y=rand()*128;c.strokeStyle=i%3?'rgba(87,56,24,.08)':'rgba(255,239,191,.16)';c.lineWidth=.35+rand()*.6;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(160,y+rand()*9,320,y-rand()*9,512,y);c.stroke();}
  });
  const oak=mat(0xf5d7a3,.68),edge=mat(0xb6905c,.74);oak.map=edge.map=grain;
  const green=mat(palette.green,.7),steel=mat(0xd1d6cd,.34,.18),dark=mat(palette.dark,.82),cream=mat(palette.cream,.63),brass=mat(0xb39b68,.39,.5),rubber=mat(0x303b33,.95);
  const tileMap=texture(192,192,c=>{
    c.fillStyle='#c9c4b8';c.fillRect(0,0,192,192);c.fillStyle='#eeebe2';c.fillRect(1,1,190,190);const rand=seededRandom(8921);
    for(let i=0;i<1600;i++){c.fillStyle=i%2?'#bdb6a830':'#ffffff60';c.fillRect(rand()*192,rand()*192,1,1);}
  });tileMap.wrapS=tileMap.wrapT=THREE.RepeatWrapping;
  const tiles=mat(0xf7f5ee,.92);tiles.map=tileMap;
  const glazed=mat(0x79805b,.54),grout=mat(0x696d4e,.95),plaster=finish('stucco',0xf0dfbf),stone=finish('stone',0xe4d0af);
  function arch(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material){
    const g=new THREE.BoxGeometry(w,h,d);worldAlignedUV(g,new THREE.Vector3(x,y,z),m===tiles?.5:1.2);
    const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=false;structure.add(mesh);
  }
  arch(0,F-.045,0,b.w,.09,b.d,tiles);
  arch(0,F+DINING_REAR_HEIGHT/2,-b.d/2,b.w,DINING_REAR_HEIGHT,.2,plaster);
  arch(0,F+DINING_REAR_HEIGHT+.035,-b.d/2,b.w+.08,.07,.24,stone);
  for(const side of [-1,1]){
    arch(side*b.w/2,F+.625,0,.2,1.25,b.d,plaster);arch(side*b.w/2,F+1.26,0,.24,.07,b.d,stone);
    const width=b.w/2-1.3,x=side*(b.w/4+.65);
    arch(x,F+.325,b.d/2,width,.65,.2,plaster);arch(x,F+.67,b.d/2,width,.07,.24,stone);
    arch(side*1.3,F+.42,b.d/2,.18,.84,.24,stone);
    arch(side*(b.w/2-.11),F+.08,0,.035,.16,b.d-.2,green);
  }
  arch(0,.20,b.d/2+.28,3.0,.15,.56,stone);arch(0,.12,b.d/2+.62,3.25,.10,.26,stone);
  // Glazed dado and grout remain actual geometry at the rear service wall.
  arch(-.7,F+.78,-6.365,17.4,1.56,.035,glazed);
  for(let x=-9.35;x<7.95;x+=.30)arch(x,F+.78,-6.34,.009,1.56,.009,grout);
  for(let y=.3;y<1.58;y+=.3)arch(-.7,F+y,-6.34,17.4,.009,.009,grout);
  for(const side of [-1,1])arch(side*9.365,F+.56,0,.035,1.12,12.8,glazed);
  // Closed kitchen service door, with its frame contained in the north wall.
  arch(8.1,F+1.07,-6.33,1.3,2.14,.06,edge);arch(8.1,F+1.07,-6.29,1.17,2.05,.035,green);
  arch(8.1,F+1.10,-6.265,.022,2.04,.02,edge);arch(7.67,F+1.03,-6.235,.035,.14,.035,steel);
  for(const x of [-5.45,5.0]){
    arch(x,F+2.23,-6.33,1.15,.42,.07,steel);
    for(let row=0;row<7;row++)arch(x,F+2.08+row*.046,-6.28,.98,.018,.014,dark);
  }
  const menu=texture(1024,256,c=>{
    c.fillStyle='#365445';c.fillRect(0,0,1024,256);c.strokeStyle='#c4a268';c.lineWidth=10;c.strokeRect(7,7,1010,242);
    c.fillStyle='#f3e5c5';c.textAlign='center';c.font='bold 49px Georgia';c.fillText('TODAY’S MENU',512,62);
    ['Rice','Fish','Vegetables','Soup'].forEach((s,i)=>{const x=140+i*250;c.fillStyle='#cdb478';c.beginPath();c.ellipse(x,123,77,26,0,0,Math.PI*2);c.fill();c.fillStyle=['#f4e9ca','#b88c48','#7e9b4a','#d1b371'][i];c.beginPath();c.ellipse(x,117,62,19,0,0,Math.PI*2);c.fill();c.fillStyle='#f2e6c8';c.font='30px Georgia';c.fillText(s,x,199);});
  });
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(4.1,1.025),new THREE.MeshBasicMaterial({map:menu,toneMapped:false}));sign.position.set(.1,F+2.18,-6.31);structure.add(sign);

  function furnish(){
    const interior=new THREE.Group();interior.name='Dining hall · 12 tables / 24 benches / 72 places';interior.position.copy(structure.position);
    const kit=sceneryKit('Dining detail · meals, fittings and greenery');
    const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();let pose=new THREE.Matrix4();
    const contact=createContactMaterial();contact.opacity=.85;
    function at(x:number,z:number,yaw:number,draw:()=>void){const previous=pose;pose=new THREE.Matrix4().makeRotationY(yaw).setPosition(x,0,z);try{draw();}finally{pose=previous;}}
    function part(g:THREE.BufferGeometry,m:THREE.Material){const flat=g.index?g.toNonIndexed():g;if(flat!==g)g.dispose();flat.applyMatrix4(pose);const list=batches.get(m)??[];list.push(flat);batches.set(m,list);}
    function box(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material,r=.008){part(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/4,h/4,d/4)).translate(x,y,z),m);}
    function drum(x:number,y:number,z:number,rt:number,rb:number,h:number,m:THREE.Material){part(new THREE.CylinderGeometry(rt,rb,h,20).translate(x,y,z),m);}
    function tube(points:THREE.Vector3[],radius:number,m=steel){part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),14,radius,8,false),m);}
    function shadow(x:number,y:number,z:number,w:number,d:number){part(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,y+.005,z),contact);}
    function plant(x:number,y:number,z:number){
      kit.pot(x,y+.10,z,.23,.20,.23,0xc7b189);kit.drum(x,y+.2,z,.20,.012,.20,0x574a31);
      for(let i=0;i<14;i++){const a=i*2.4;kit.leaf(x+Math.sin(a)*.13,y+.24+(i%3)*.045,z+Math.cos(a)*.13,.20,.06,.12,[0x789a4c,0x608338,0x91a957][i%3],.3,a,.2);}
    }
    const bowlShape=[new THREE.Vector2(.032,0),new THREE.Vector2(.058,.008),new THREE.Vector2(.11,.066),new THREE.Vector2(.13,.095),new THREE.Vector2(.125,.103),new THREE.Vector2(.11,.087),new THREE.Vector2(.045,.026),new THREE.Vector2(0,.026)];
    function bowl(x:number,y:number,z:number){part(new THREE.LatheGeometry(bowlShape,24).translate(x,y,z),cream);shadow(x,y,z,.27,.27);}
    function cup(x:number,y:number,z:number){
      part(new THREE.LatheGeometry([new THREE.Vector2(.035,0),new THREE.Vector2(.046,.12),new THREE.Vector2(.052,.12),new THREE.Vector2(.044,0)],18).translate(x,y,z),cream);
      const ring=new THREE.TorusGeometry(.026,.007,6,14).translate(x+.055,y+.068,z);part(ring,cream);
    }
    function tray(x:number,y:number,z:number,filled=false){
      box(x,y+.012,z,.49,.024,.34,steel,.028);shadow(x,y-.006,z,.53,.38);
      for(const [dx,dz,w,d] of [[-.085,0,.27,.27],[.155,-.073,.13,.12],[.155,.073,.13,.12]]){
        box(x+dx,y+.027,z+dz,w,.009,d,dark,.018);box(x+dx,y+.031,z+dz,w-.018,.008,d-.018,steel,.014);
      }
      if(filled){
        for(let i=0;i<17;i++)kit.globe(x-.085+Math.sin(i*2.4)*(.025+i*.004),y+.056+(i%3)*.006,z+Math.cos(i*2.4)*(.023+i*.003),.032,.014,.019,0xefe5c7,0,i);
        for(let i=0;i<5;i++)kit.leaf(x+.15+(i%2)*.025-.012,y+.053,z-.072+(i-2)*.015,.065,.02,.026,0x7a913d,.2,i);
        for(let i=0;i<3;i++)kit.globe(x+.15,y+.053,z+.04+i*.026,.070,.025,.030,0xb77c45,0,.3);
      }
    }
    // Rounded dining tops, structural aprons, braced legs and two slatted benches per table.
    for(const [index,t] of layout.tables.entries()){
      const y=F+DINING_TABLETOP.h;
      box(t.x,y-.04,t.z,2.8,.08,.90,oak,.035);box(t.x,y-.095,t.z,2.73,.035,.85,edge);
      for(const side of [-1,1]){
        box(t.x,F+.57,t.z+side*.345,2.59,.14,.035,green);
        for(const dx of [-1.15,1.15]){
          box(t.x+dx,F+.35,t.z+side*.33,.055,.70,.055,green);box(t.x+dx,F+.023,t.z+side*.33,.075,.046,.075,rubber);
          shadow(t.x+dx,F,t.z+side*.33,.22,.22);
        }
        for(const offset of [-.085,.085])box(t.x,F+.465,t.z+side*.80+offset,2.65,.065,.16,oak,.018);
        for(const dx of [-1.12,1.12]){
          box(t.x+dx,F+.24,t.z+side*.80,.055,.45,.055,green);box(t.x+dx,F+.035,t.z+side*.80,.11,.05,.30,green);
          box(t.x+dx,F+.29,t.z+side*.59,.045,.045,.48,green);shadow(t.x+dx,F,t.z+side*.80,.25,.33);
        }
        box(t.x,F+.24,t.z+side*.80,2.28,.035,.035,green);
        for(const [i,dx] of [-.84,0,.84].entries()){
          tray(t.x+dx,y+.003,t.z+side*.245,(index+i)%3===0);
          bowl(t.x+dx-.13,y+.043,t.z+side*.245);
          cup(t.x+dx+.28,y+.004,t.z+side*.29);
          for(const gap of [0,.028])box(t.x+dx+.21+gap,y+.045,t.z+side*.20,.008,.008,.29,edge,.002);
        }
      }
      drum(t.x-.18,y+.075,t.z,.065,.065,.15,green);
      for(let i=0;i<9;i++)kit.drum(t.x-.18+Math.sin(i*2.4)*.035,y+.21,t.z+Math.cos(i*2.4)*.035,.009,.25,.009,0xa57540);
      box(t.x+.18,y+.067,t.z,.18,.13,.12,steel);box(t.x+.18,y+.13,t.z,.13,.008,.05,dark);box(t.x+.18,y+.16,t.z,.09,.07,.012,cream);
      shadow(t.x,F,t.z,2.9,1.05);
    }
    function cabinet(w:number,d:number,height=.90,material:THREE.Material=green){
      box(0,F+.04,0,w-.07,.08,d-.05,dark);box(0,F+height/2,0,w,height-.08,d-.04,material);
      box(0,F+height,0,w+.015,.065,d+.015,material===oak?oak:steel,.012);
      const panels=Math.max(1,Math.round(w/.85));
      for(let i=0;i<panels;i++){const x=-w/2+(i+.5)*w/panels;box(x,F+height*.48,d/2-.003,w/panels-.035,height-.18,.025,material);box(x,F+height*.73,d/2+.020,.16,.022,.03,steel);}
      shadow(0,F,0,w+.12,d+.14);
    }
    // Each station has one local access face (+z), rotated from the shared layout.
    const {wash,trays,counter,fridge,water,returns,trolley,clean,utility}=layout.stations;
    at(wash.x,wash.z,wash.yaw,()=>{
      cabinet(2.90,.95,.87);
      for(const x of [-.95,0,.95]){
        box(x,F+.912,.03,.76,.012,.61,dark,.04);box(x,F+.884,.03,.65,.035,.50,steel,.04);
        for(const side of [-1,1]){box(x+side*.345,F+.915,.03,.045,.016,.61,steel);box(x,F+.915,.03+side*.283,.70,.016,.045,steel);}
        drum(x,F+.908,.03,.032,.032,.012,dark);
        tube([new THREE.Vector3(x,F+.9,-.32),new THREE.Vector3(x,F+1.18,-.32),new THREE.Vector3(x,F+1.25,-.18),new THREE.Vector3(x,F+1.13,-.08)],.019);
        for(const side of [-1,1])drum(x+side*.1,F+.94,-.33,.03,.03,.04,steel);
      }
      box(-1.20,F+1.52,-.435,.34,.37,.14,cream);box(-1.20,F+1.31,-.35,.22,.03,.08,dark);
      box(.2,F+1.45,-.435,.18,.25,.10,cream);box(.2,F+1.3,-.36,.04,.04,.07,steel);
    });
    at(trays.x,trays.z,0,()=>{
      cabinet(trays.w,trays.d);
      for(let i=0;i<10;i++)box(-.38,F+.95+i*.024,0,.67,.021,.47,steel,.035);
      for(const x of [.10,.42,.71]){for(let i=0;i<6;i++)bowl(x,F+.935+i*.035,-.13);}
      for(const x of [.25,.62]){drum(x,F+1.02,.27,.075,.075,.17,steel);for(let i=0;i<9;i++)kit.drum(trays.x+x+Math.sin(i*2.4)*.04,F+1.23,trays.z+.27+Math.cos(i*2.4)*.04,.011,.27,.011,0x8c673e);}
    });
    at(counter.x,counter.z,0,()=>{
      cabinet(counter.w,counter.d);
      for(let x=-counter.w/2+.16;x<counter.w/2;x+=.30)box(x,F+.43,.495,.009,.71,.009,grout);
      for(const y of [.18,.48,.78])box(0,F+y,.495,counter.w,.009,.009,grout);
      const wellX=[-2.9,-.95,1.0];
      for(const [i,x] of wellX.entries()){
        box(x,F+.95,0,1.76,.04,.78,steel,.04);box(x,F+.976,0,1.61,.025,.63,dark,.03);box(x,F+.986,0,1.48,.025,.52,steel,.025);
        if(i===0){for(let j=0;j<130;j++)kit.globe(counter.x+x+Math.sin(j*2.4)*Math.sqrt(j/130)*.65,F+1.02+(j%5)*.005,counter.z+Math.cos(j*2.4)*Math.sqrt(j/130)*.21,.064,.027,.035,0xeee2bc,0,j);}
        else for(let j=0;j<32;j++)kit.leaf(counter.x+x+(j%8-3.5)*.17,F+1.025,counter.z+(Math.floor(j/8)-1.5)*.12,.19,.045,.08,i===1?0xb78045:0x7e9845,.1,j*.3);
      }
      for(const x of [-3.95,2.03]){drum(x,F+1.22,.38,.025,.025,.62,steel);box(x,F+1.52,.1,.045,.035,.60,steel);}
      for(const z of [-.19,.39])box(-.96,F+1.52,z,6.03,.035,.035,steel);
      const glass=new THREE.MeshStandardMaterial({color:0xd9e3d6,transparent:true,opacity:.17,roughness:.25,depthWrite:false,side:THREE.DoubleSide});
      part(new THREE.PlaneGeometry(5.95,.48).rotateX(-.13).translate(-.96,F+1.27,.36),glass);
      function pot(x:number,r:number,h:number){
        drum(x,F+.95+h/2,0,r,r*.94,h,steel);drum(x,F+.95+h+.02,0,r*1.025,r*1.025,.04,steel);drum(x,F+.95+h+.065,0,.06,.06,.07,dark);
        for(const side of [-1,1])box(x+side*(r+.06),F+.95+h*.67,0,.17,.04,.07,dark);
        shadow(x,F+.94,0,r*2.3,r*2.3);
      }
      pot(2.75,.37,.37);pot(3.65,.31,.38);
      drum(4.65,F+1.30,0,.22,.24,.70,brass);drum(4.65,F+1.67,0,.24,.24,.04,steel);drum(4.65,F+1.72,0,.05,.05,.07,dark);
      box(4.65,F+1.13,.25,.05,.05,.15,dark);box(4.65,F+.99,.29,.31,.025,.23,steel);
    });
    at(fridge.x,fridge.z,0,()=>{
      box(0,F+1.05,0,1.6,2.10,1.05,steel,.035);shadow(0,F,0,1.75,1.20);
      for(const side of [-1,1]){
        box(side*.40,F+1.10,.535,.76,1.95,.035,dark);box(side*.40,F+1.10,.56,.73,1.91,.035,steel,.018);
        box(side*.11,F+1.07,.60,.022,.55,.028,edge);
        for(const end of [-1,1])box(side*.11,F+1.07+end*.26,.58,.05,.03,.075,steel);
      }
      for(let i=0;i<5;i++)box(0,F+.10+i*.037,.58,1.38,.014,.012,dark);
    });
    at(water.x,water.z,water.yaw,()=>{
      cabinet(1.40,.90,.62,steel);
      box(-.25,F+1.07,0,.51,.83,.50,cream,.03);box(-.25,F+1.06,.26,.34,.28,.018,dark);
      for(const side of [-1,1]){drum(-.25+side*.09,F+1.15,.29,.022,.022,.05,steel);box(-.25+side*.09,F+1.20,.29,.04,.04,.04,side<0?green:edge);}
      box(-.25,F+.90,.31,.36,.025,.16,steel);drum(-.25,F+1.69,0,.18,.17,.41,new THREE.MeshStandardMaterial({color:0x8faeb1,transparent:true,opacity:.65,roughness:.3}));
      drum(-.25,F+1.90,0,.12,.12,.025,cream);for(let i=0;i<9;i++)cup(.35,F+.67+i*.025,0);
    });
    for(const c of [clean,utility,returns])at(c.x,c.z,c.yaw,()=>{
      cabinet(c.w,c.d,.86,c===utility?green:oak);
      if(c===returns){for(const [i,x] of [-1.02,0,1.02].entries()){
        box(x,F+.906,0,.75,.025,.56,steel,.025);box(x,F+.92,0,.64,.018,.44,dark,.02);
        if(i===1)for(let j=0;j<5;j++)bowl(x+(j%2-.5)*.21,F+.94+Math.floor(j/2)*.035,0);
      }}
    });
    at(trolley.x,trolley.z,Math.PI,()=>{
      for(const side of [-1,1])for(const end of [-1,1]){
        part(new THREE.CylinderGeometry(.065,.065,.035,16).rotateZ(Math.PI/2).translate(side*.55,F+.075,end*.40),rubber);
        box(side*.55,F+.57,end*.40,.025,.98,.025,steel);
      }
      for(const y of [.23,.58,1.0])box(0,F+y,0,1.23,.035,.90,steel);
      for(let i=0;i<8;i++)box(-.25,F+1.03+i*.02,0,.60,.018,.46,steel,.025);
      for(let i=0;i<6;i++)bowl(.38,F+1.025+i*.035,0);
      shadow(0,F,0,1.42,1.12);
    });
    plant(-6.10,F+.93,6.0);plant(-8.90,F+.93,6.0);
    for(const x of [-7.6,8.5]){box(x,F+2.09,-6.18,.8,.045,.35,oak);plant(x,F+2.12,-6.18);}
    interior.add(kit.finish());
    for(const [material,parts] of batches){const geometry=mergeGeometries(parts,false)!;parts.forEach(g=>g.dispose());const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=false;interior.add(mesh);}
    interior.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=false;o.receiveShadow=false;}});
    return interior;
  }
  return {structure,furnish};
}
