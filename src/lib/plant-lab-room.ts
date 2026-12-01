import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createCampusSurfaces,createContactMaterial,seededRandom,worldAlignedUV} from './campus-surfaces';
import {PLANT_LAB as B,PLANT_FLOOR as F,PLANT_REAR_HEIGHT,PLANT_TABLES,PLANT_SUPPORT,PLANT_CARTS} from './plant-lab-layout';

/** Measured teaching greenhouse. Crop leaves are curved, instanced geometry, not a room-image backdrop. */
export function createPlantLaboratory(finish:ReturnType<typeof createCampusSurfaces>){
  const structure=new THREE.Group();structure.name='Plant science · 49.8 × 28.8 m clear';structure.position.set(B.x,0,B.z);
  const paint=(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
  const mat=(color:number,roughness=.78,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const sage=mat(0x839174),edge=mat(0x52664d),steel=mat(0xd7ddd0,.26,.24),dark=mat(0x394b3e),clay=mat(0xb88461),rim=mat(0xe0b58a,.67),ivory=mat(0xf1e9d5),paper=mat(0xf8f1de),brass=mat(0xbca26c,.40,.30),blue=mat(0x6b9297),black=mat(0x39433e),soil=mat(0x67503b,.97);
  const seeds=[mat(0xbca16d),mat(0x97885a),mat(0xc8aa73)],fruit=[mat(0xbb6550),mat(0xd28851),mat(0x9daa54)];
  const glass=new THREE.MeshStandardMaterial({color:0xc7ded3,transparent:true,opacity:.17,roughness:.24,depthWrite:false,side:THREE.DoubleSide});
  const wood=mat(0xf4dcb4);wood.map=paint(512,128,c=>{c.fillStyle='#bba079';c.fillRect(0,0,512,128);const r=seededRandom(4921);for(let i=0;i<250;i++){const y=r()*128;c.strokeStyle=i%2?'#fff3c527':'#55351c17';c.beginPath();c.moveTo(0,y);c.bezierCurveTo(140,y+r()*6,350,y-r()*8,512,y);c.stroke();}});
  soil.map=paint(128,128,c=>{c.fillStyle='#ffffff';c.fillRect(0,0,128,128);const r=seededRandom(3721);for(let i=0;i<2200;i++){c.fillStyle=i%3?'#73573b65':'#fff4cb58';c.fillRect(r()*128,r()*128,1+r()*2,1+r()*2);}});soil.map.wrapS=soil.map.wrapT=THREE.RepeatWrapping;soil.bumpMap=soil.map;soil.bumpScale=.016;
  const tileMap=paint(192,192,c=>{c.fillStyle='#c7c3b8';c.fillRect(0,0,192,192);c.fillStyle='#edede5';c.fillRect(1,1,190,190);const r=seededRandom(3817);for(let i=0;i<1400;i++){c.fillStyle=i%2?'#ffffff40':'#a59c8520';c.fillRect(r()*192,r()*192,1,1);}});tileMap.wrapS=tileMap.wrapT=THREE.RepeatWrapping;
  const tiles=mat(0xf9f8ee,.94);tiles.map=tileMap;
  const plaster=finish('stucco',0xece0c7),stone=finish('stone',0xe5d4b4);
  function wall(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material){const g=new THREE.BoxGeometry(w,h,d);worldAlignedUV(g,new THREE.Vector3(x,y,z),m===tiles?.6:1.2);const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=false;structure.add(mesh);}
  wall(0,F-.045,0,50,.09,29,tiles);wall(0,F+.42,-14.5,50,.84,.2,plaster);wall(0,F+PLANT_REAR_HEIGHT+.025,-14.5,50.1,.07,.25,stone);
  wall(0,F+2.04,-14.5,49.8,2.25,.045,glass);
  for(const y of [.88,1.95,3.15])wall(0,F+y,-14.5,50,.075,.16,edge);
  for(let x=-24.7;x<24.9;x+=1.25)wall(x,F+2.02,-14.5,.055,2.30,.15,edge);
  for(const side of [-1,1]){
    wall(side*25,F+.35,0,.2,.70,29,plaster);wall(side*25,F+1.12,0,.045,.79,29,glass);
    for(const y of [.73,1.52])wall(side*25,F+y,0,.16,.07,29,edge);
    for(let z=-13.9;z<14.3;z+=1.4)wall(side*25,F+1.12,z,.14,.80,.05,edge);
    const w=25-2.65,x=side*(12.5+1.325);wall(x,F+.34,14.5,w,.68,.2,plaster);wall(x,F+.70,14.5,w,.07,.24,stone);wall(side*2.65,F+.43,14.5,.18,.86,.24,edge);
  }
  wall(0,.19,14.8,5.8,.15,.6,stone);
  const chart=paint(1280,340,c=>{
    c.fillStyle='#c2a16e';c.fillRect(0,0,1280,340);c.fillStyle='#f1e9d2';c.fillRect(12,12,1256,316);c.fillStyle='#385a42';c.textAlign='center';c.font='bold 54px Georgia';c.fillText('Plant Growth',640,73);
    ['Seed','Sprout','Seedling','Leaves','Mature plant'].forEach((s,i)=>{const x=140+i*250;c.fillStyle='#b49866';c.beginPath();c.ellipse(x,240,23,7,0,0,Math.PI*2);c.fill();if(i===0){c.fillStyle='#a37a47';c.beginPath();c.ellipse(x,214,10,15,-.4,0,Math.PI*2);c.fill();}else{c.strokeStyle='#527749';c.lineWidth=6;c.beginPath();c.moveTo(x,238);c.lineTo(x,215-i*20);c.stroke();for(let j=0;j<i+1;j++){c.fillStyle=j%2?'#79944d':'#567b45';c.beginPath();c.ellipse(x+(j%2?14:-14),225-j*15,21,9,j%2?-.7:.7,0,Math.PI*2);c.fill();}}c.fillStyle='#36523d';c.font='28px Georgia';c.fillText(s,x,298);});
  });
  const board=new THREE.Mesh(new THREE.PlaneGeometry(6.8,1.81),new THREE.MeshBasicMaterial({map:chart,toneMapped:false}));board.position.set(0,F+2.40,-14.37);structure.add(board);
  function furnish(){
    const interior=new THREE.Group();interior.name='Plant lab · 16 crop tables, 8 specialist islands and two lessons';interior.position.copy(structure.position);
    const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();let pose=new THREE.Matrix4();
    const contact=createContactMaterial();contact.opacity=.92;const canopyContact=createContactMaterial();canopyContact.opacity=.44;
    function part(g:THREE.BufferGeometry,m:THREE.Material){const a=g.index?g.toNonIndexed():g;if(a!==g)g.dispose();a.applyMatrix4(pose);const list=batches.get(m)??[];list.push(a);batches.set(m,list);}
    const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material,r=.009)=>part(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/4,h/4,d/4)).translate(x,y,z),m);
    const drum=(x:number,y:number,z:number,r:number,h:number,m:THREE.Material)=>part(new THREE.CylinderGeometry(r,r,h,16).translate(x,y,z),m);
    const globe=(x:number,y:number,z:number,r:number,m:THREE.Material)=>part(new THREE.SphereGeometry(r,12,8).translate(x,y,z),m);
    const shade=(x:number,y:number,z:number,w:number,d:number,m:THREE.Material=contact)=>part(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,y+.005,z),m);
    const tube=(p:THREE.Vector3[],r=.018,m=steel)=>part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),12,r,7,false),m);
    function at(x:number,z:number,yaw:number,draw:()=>void){const prev=pose;pose=new THREE.Matrix4().makeRotationY(yaw).setPosition(x,0,z);try{draw();}finally{pose=prev;}}
    // Curled leaf surface: an actual tapered mesh with a raised midrib and a procedural vein map.
    const verts:number[]=[],uv:number[]=[],indices:number[]=[],colors:number[]=[];
    for(let j=0;j<=8;j++)for(let i=0;i<=4;i++){const t=j/8,s=(i/4-.5)*2;verts.push(s*.5*Math.sin(Math.PI*t),.10*Math.sin(Math.PI*t)*(1-s*s)+.024*Math.sin(t*13)*s*s,t);uv.push(i/4,t);const ao=.55+.40*Math.sin(t*Math.PI/2)+.05*Math.abs(s);colors.push(ao,ao,ao);}
    for(let j=0;j<8;j++)for(let i=0;i<4;i++){const a=j*5+i;indices.push(a,a+5,a+1,a+1,a+5,a+6);}
    const leafGeometry=new THREE.BufferGeometry();leafGeometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));leafGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));leafGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));leafGeometry.setIndex(indices);leafGeometry.computeVertexNormals();
    const roundLeafGeometry=leafGeometry.clone();const roundVertices=roundLeafGeometry.getAttribute('position');for(let j=0;j<=8;j++)for(let i=0;i<=4;i++){const t=j/8,s=(i/4-.5)*2;roundVertices.setX(j*5+i,s*.5*Math.pow(Math.sin(Math.PI*t),.52));}roundLeafGeometry.computeVertexNormals();
    const leafMaterial=mat(0xffffff,.75);leafMaterial.vertexColors=true;leafMaterial.side=THREE.DoubleSide;leafMaterial.map=paint(128,256,c=>{c.fillStyle='#ffffff';c.fillRect(0,0,128,256);c.strokeStyle='#d8e4bd';c.lineWidth=2;c.beginPath();c.moveTo(64,0);c.lineTo(64,256);c.stroke();c.lineWidth=1;for(let y=24;y<246;y+=24)for(const side of [-1,1]){c.beginPath();c.moveTo(64,y-9);c.quadraticCurveTo(64+side*24,y+14,64+side*60,y+31);c.stroke();}});
    const leaves:{matrix:THREE.Matrix4;color:number;round:boolean}[]=[],transform=new THREE.Object3D();
    function leaf(x:number,y:number,z:number,w:number,length:number,yaw:number,pitch:number,color:number,round=false){transform.position.set(x,y,z);transform.rotation.set(pitch,yaw,0);transform.scale.set(w,1,length);transform.updateMatrix();leaves.push({matrix:pose.clone().multiply(transform.matrix),color,round});}
    function lettuce(x:number,y:number,z:number,size=.58,variant=0){
      for(let ring=0;ring<3;ring++){const n=ring===0?12:ring===1?8:5;for(let i=0;i<n;i++){const a=i*Math.PI*2/n+ring*.8;leaf(x,y+ring*.045,z,size*(.60-ring*.10),size*(.62-ring*.14),a,-.12-ring*.33,[0x6e944c,0x90a957,0x5c8646,0x879853,0xa1b86a][(i+ring+variant)%5]);}}
    }
    function herb(x:number,y:number,z:number,size=.55,variant=0){
      drum(x,y+size*.40,z,.012,size*.80,edge);
      for(let j=0;j<4;j++)for(let k=0;k<4;k++){
        const a=k*Math.PI/2+j*1.4+variant*.27,r=size*(.07+(j%2)*.035),px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r,py=y+size*(.14+j*.15);
        tube([new THREE.Vector3(x,py-.04,z),new THREE.Vector3(px,py+.035,pz)],.007,edge);
        const variation=.92+((j+k+variant)%4)*.04;
        leaf(px,py,pz,size*.34,size*.32*variation,a,-.12-((j+k)%3)*.10,[0x588046,0x75954d,0x8da961,0x638846][(j+k+variant)%4],true);
        if(j<2)leaf(px,py+.035,pz,size*.23,size*.25,a+1.8,-.48,0x7b9e53,true);
      }
      for(let i=0;i<3;i++)leaf(x,y+size*.71,z,size*.23,size*.27,i*2.1,-.58,0x96ad67,true);
    }
    function pot(x:number,y:number,z:number,r=.25,h=.33,planted=false){
      const p=[new THREE.Vector2(r*.64,0),new THREE.Vector2(r,.88*h),new THREE.Vector2(r,.99*h),new THREE.Vector2(r*.86,h),new THREE.Vector2(r*.79,.86*h),new THREE.Vector2(r*.60,.08*h)];part(new THREE.LatheGeometry(p,16).translate(x,y,z),clay);part(new THREE.TorusGeometry(r*.94,r*.055,6,20).rotateX(-Math.PI/2).translate(x,y+h*.94,z),rim);drum(x,y+h*.84,z,r*.80,.025,soil);shade(x+.04,y,z+.035,r*2.8,r*2.8);if(planted)herb(x,y+h*.87,z,.55);
    }
    function tag(x:number,y:number,z:number){box(x,y+.10,z,.018,.20,.018,ivory);box(x,y+.21,z,.16,.11,.012,ivory);box(x,y+.22,z+.009,.095,.012,.005,edge);}
    function tray(x:number,y:number,z:number,w:number,d:number,stage=0){
      box(x,y+.035,z,w,.07,d,dark);const nx=Math.max(3,Math.round(w/.24)),nz=Math.max(3,Math.round(d/.24));
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const px=x-w/2+(i+.5)*w/nx,pz=z-d/2+(j+.5)*d/nz;box(px,y+.075,pz,w/nx-.025,.025,d/nz-.025,soil,.005);if(stage>0){const h=.025+stage*.035;drum(px,y+.09+h/2,pz,.007,h,edge);for(const side of [-1,1])leaf(px,y+.09+h,pz,.035+stage*.02,.06+stage*.04,side*Math.PI/2,-.25,stage>1?0x89a74f:0x9bb860);}}
      shade(x,y,z,w+.12,d+.12);for(const side of [-1,1]){box(x+side*(w/2-.025),y+.087,z,.018,.016,d-.05,black);box(x,y+.087,z+side*(d/2-.025),w-.05,.016,.018,black);}
    }
    function dome(x:number,y:number,z:number,w:number,d:number,h=.52){
      part(new RoundedBoxGeometry(w,h,d,4,.09).translate(x,y+h/2,z),glass);
      for(const side of [-1,1]){
        box(x+side*w/2,y,z,.025,.035,d,ivory);box(x,y,z+side*d/2,w,.035,.025,ivory);
        for(const end of [-1,1])tube([new THREE.Vector3(x+side*w/2,y+.02,z+end*(d/2-.02)),new THREE.Vector3(x+side*w/2,y+h-.09,z+end*(d/2-.02)),new THREE.Vector3(x+side*(w/2-.09),y+h,z+end*(d/2-.02))],.009,steel);
        box(x,y+h,z+side*(d/2-.08),w-.14,.012,.012,steel);
      }
      box(x,y+h+.025,z,.18,.045,.07,ivory);
    }
    function table(w:number,d:number){
      for(const x of [-w/2+.17,w/2-.17])for(const z of [-d/2+.14,d/2-.14]){box(x,F+.43,z,.075,.86,.075,sage);drum(x,F+.04,z,.06,.05,dark);shade(x,F,z,.25,.25);}
      for(const z of [-d/2+.12,d/2-.12])box(0,F+.20,z,w-.20,.05,.045,sage);
      box(0,F+.23,0,w-.24,.035,d-.24,steel);box(0,F+.86,0,w,.09,d,wood,.026);box(0,F+.922,0,w-.10,.035,d-.10,steel);
      for(const side of [-1,1]){box(side*(w/2-.06),F+.97,0,.065,.10,d-.08,wood);box(0,F+.97,side*(d/2-.06),w-.08,.10,.065,wood);}
      for(let i=0;i<Math.floor(w/.38);i++)box(-w/2+.22+i*.38,F+.255,0,.04,.012,d-.26,edge);
      shade(0,F,0,w+.12,d+.12);
    }
    function cabinet(w:number,d:number,h=.85,both=false){
      box(0,F+.065,0,w-.08,.13,d-.08,edge);box(0,F+h/2,0,w,h-.14,d-.02,sage,.02);box(0,F+h,0,w+.01,.075,d+.01,wood,.025);
      const n=Math.max(1,Math.round(w/.85));for(const side of both?[-1,1]:[1])for(let i=0;i<n;i++){const x=-w/2+(i+.5)*w/n,z=side*d/2;box(x,F+h*.52,z,w/n-.03,h-.23,.025,edge);box(x,F+h*.52,z+side*.018,w/n-.07,h-.27,.025,sage);box(x,F+h*.70,z+side*.045,.14,.025,.025,steel);}
      shade(0,F,0,w+.13,d+.13);
    }
    function wateringCan(x:number,y:number,z:number){
      drum(x,y+.20,z,.17,.35,steel);drum(x,y+.38,z,.13,.024,black);part(new THREE.TorusGeometry(.18,.023,7,24).translate(x-.08,y+.29,z),steel);
      tube([new THREE.Vector3(x+.13,y+.13,z),new THREE.Vector3(x+.32,y+.23,z),new THREE.Vector3(x+.47,y+.47,z)],.025,steel);part(new THREE.CylinderGeometry(.065,.035,.04,12).rotateZ(-.7).translate(x+.48,y+.48,z),steel);shade(x,y,z,.44,.44);
    }
    function notebook(x:number,y:number,z:number){for(const side of [-1,1]){box(x+side*.19,y+.012,z,.37,.025,.49,paper);for(let i=0;i<9;i++)box(x+side*.19,y+.027,z+(i-4)*.047,.28,.002,.003,edge);}box(x+.46,y+.02,z,.016,.016,.47,brass);}
    function tools(x:number,y:number,z:number){
      box(x,y+.02,z,.80,.04,.55,dark);for(let i=0;i<4;i++){const dx=x+(i-1.5)*.18;box(dx,y+.07,z+.07,.04,.06,.23,wood);box(dx,y+.075,z-.11,.08,.018,.15,steel);if(i===2)for(const side of [-1,1])box(dx+side*.027,y+.075,z-.23,.012,.018,.14,steel);}
    }
    function jar(x:number,y:number,z:number,v=0){drum(x,y+.17,z,.13,.31,seeds[v%3]);drum(x,y+.17,z,.145,.34,glass);drum(x,y+.35,z,.15,.035,steel);box(x,y+.18,z+.148,.12,.08,.012,ivory);}
    function stockItem(x:number,y:number,z:number,i:number){
      if(i%4===0)jar(x,y,z,i);
      else if(i%4===1){box(x,y+.07,z,.56,.14,.26,wood);for(let j=0;j<4;j++){box(x+(j-1.5)*.115,y+.22,z,.09,.29,.035,ivory);box(x+(j-1.5)*.115,y+.24,z+.023,.065,.08,.008,sage);}}
      else if(i%4===2){for(let j=0;j<3;j++)pot(x,y+j*.055,z,.13,.19);}
      else{box(x,y+.12,z,.48,.24,.27,sage);box(x,y+.25,z,.50,.035,.29,edge);box(x,y+.13,z+.14,.22,.09,.009,ivory);box(x,y+.13,z+.15,.07,.016,.012,steel);}
    }
    function gloves(x:number,y:number,z:number){
      for(const side of [-1,1]){
        box(x+side*.16,y+.04,z,.21,.07,.27,side<0?brass:sage,.04);box(x+side*.16,y+.035,z+.20,.21,.055,.16,ivory,.025);
        for(let i=0;i<4;i++)box(x+side*.16+(i-1.5)*.045,y+.04,z-.20-(i===1?.025:0),.038,.055,.20,side<0?brass:sage,.018);
        box(x+side*.30,y+.04,z-.035,.12,.055,.065,side<0?brass:sage,.025);
      }
    }
    function goggles(x:number,y:number,z:number){
      for(const side of [-1,1]){part(new THREE.TorusGeometry(.13,.022,8,24).rotateX(-Math.PI/2).scale(1,1,.82).translate(x+side*.145,y+.05,z),ivory);drum(x+side*.145,y+.049,z,.11,.012,glass);}
      box(x,y+.05,z,.065,.025,.035,steel);tube([new THREE.Vector3(x-.29,y+.04,z),new THREE.Vector3(x-.18,y+.04,z+.23),new THREE.Vector3(x+.18,y+.04,z+.23),new THREE.Vector3(x+.29,y+.04,z)],.014,black);
    }
    function mask(x:number,y:number,z:number){
      part(new THREE.SphereGeometry(.19,20,10,0,Math.PI*2,0,Math.PI/2).scale(1,.65,1.1).translate(x,y+.02,z),black);
      for(const side of [-1,1]){drum(x+side*.17,y+.085,z+.04,.082,.08,steel);drum(x+side*.17,y+.13,z+.04,.064,.012,dark);}
      tube([new THREE.Vector3(x-.21,y+.03,z-.05),new THREE.Vector3(x,y+.03,z-.30),new THREE.Vector3(x+.21,y+.03,z-.05)],.012,edge);
    }
    function carryCase(x:number,y:number,z:number,medical=false){
      box(x,y+.12,z,.75,.24,.54,medical?edge:brass,.035);box(x,y+.25,z,.77,.035,.56,medical?sage:wood,.025);
      for(const side of [-1,1])box(x+side*.24,y+.15,z+.28,.07,.08,.025,steel);
      box(x,y+.29,z-.29,.25,.035,.035,black);
      if(medical){box(x,y+.272,z,.08,.008,.28,ivory);box(x,y+.272,z,.28,.008,.08,ivory);}
      shade(x,y,z,.84,.65);
    }
    function ruler(x:number,y:number,z:number){box(x,y+.018,z,1.30,.035,.16,ivory);for(let i=0;i<26;i++)box(x+(i-12.5)*.048,y+.039,z,.007,.004,i%5===0?.13:.065,dark);}
    function bin(x:number,y:number,z:number,w=.75,d=.60,m=soil){box(x,y+.06,z,w,.12,d,steel);box(x,y+.13,z,w-.07,.04,d-.07,m);for(const side of [-1,1]){box(x+side*(w/2-.02),y+.14,z,.035,.15,d,steel);box(x,y+.14,z+side*(d/2-.02),w,.15,.035,steel);}}
    function scale(x:number,y:number,z:number){box(x,y+.08,z,.57,.16,.49,ivory,.025);box(x,y+.18,z,.63,.06,.47,steel);box(x,y+.11,z+.26,.26,.085,.012,dark);box(x,y+.11,z+.27,.17,.025,.005,blue);}
    function microscope(x:number,y:number,z:number){
      box(x,y+.03,z,.38,.06,.47,ivory);box(x,y+.22,z-.12,.08,.36,.12,black);box(x,y+.29,z+.03,.35,.035,.27,black);drum(x,y+.15,z+.06,.07,.12,steel);tube([new THREE.Vector3(x,y+.23,z-.12),new THREE.Vector3(x,y+.58,z-.10),new THREE.Vector3(x,y+.65,z+.05)],.052,ivory);part(new THREE.CylinderGeometry(.045,.045,.22,14).rotateX(.45).translate(x,y+.58,z+.14),black);box(x,y+.37,z+.05,.09,.13,.09,steel);
    }
    function sink(x:number,y:number,z:number){
      box(x,y+.04,z,1.80,.04,.84,steel,.035);box(x,y+.062,z,1.56,.015,.66,dark,.035);box(x,y+.063,z,1.41,.01,.51,steel,.035);drum(x,y+.075,z,.04,.008,dark);
      tube([new THREE.Vector3(x,y+.05,z-.43),new THREE.Vector3(x,y+.45,z-.43),new THREE.Vector3(x,y+.50,z-.08),new THREE.Vector3(x,y+.34,z+.03)]);
      for(const side of [-1,1])drum(x+side*.22,y+.09,z-.42,.025,.06,steel);
    }
    function climbers(){
      for(const x of [-2.85,-.25,.25,2.85])for(const z of [-.86,.86]){box(x,F+1.70,z,.035,1.50,.035,sage);drum(x,F+.97,z,.052,.035,steel);}
      for(const x of [-1.55,1.55])for(const z of [-.86,.86])box(x,F+2.47,z,2.64,.045,.045,sage);
      for(const z of [-.86,.86])for(const y of [1.30,1.66,2.02,2.40])box(0,F+y,z,5.72,.012,.012,steel);
      for(let i=0;i<8;i++)for(const side of [-1,1]){
        const x=(i-3.5)*.72,z=side*.48;pot(x,F+.95,z,.23,.30);drum(x,F+1.82,z,.016,1.40,edge);
        for(let j=0;j<8;j++){const a=j*2.3+i*.4;leaf(x,F+1.20+j*.14,z,.27,.48+(j%3)*.02,a,-.12-((i+j)%3)*.10,[0x5c8144,0x72964b,0x87a65b][(i+j)%3]);leaf(x,F+1.25+j*.14,z,.22,.40,a+2.5,-.35-(i%2)*.1,0x85a651);if(i>=4&&j%2===0)globe(x+Math.sin(a)*.22,F+1.23+j*.14,z+Math.cos(a)*.20,.095,fruit[j%3]);}
        const curl=[];for(let j=0;j<12;j++){const a=j*.65;curl.push(new THREE.Vector3(x+.035+j*.006,F+2.05+Math.sin(a)*.045,z+Math.cos(a)*.045));}tube(curl,.006,edge);
        shade(x+.06,F+.95,z+.04,.68,.66,canopyContact);
        tag(x,F+1.0,side*.88);
      }
    }
    for(const s of PLANT_TABLES)at(s.x,s.z,0,()=>{
      table(s.w,s.d);
      if(s.role==='lettuce'){
        box(0,F+.98,0,6.10,.065,1.91,soil);
        for(let i=0;i<10;i++)for(let j=0;j<3;j++){const x=(i-4.5)*.60,z=(j-1)*.64;shade(x+.03,F+1.015,z+.03,.55,.55,canopyContact);lettuce(x,F+1.015,z,.60,(i+j+s.row)%5);}
      }else if(s.role==='seedlings'){
        for(let i=0;i<4;i++)tray((i-1.5)*1.49,F+.95,0,1.35,1.84,i);
      }else if(s.role==='herbs'){
        for(let i=0;i<8;i++)for(let j=0;j<3;j++){const x=(i-3.5)*.76,z=(j-1)*.67;shade(x+.05,F+.95,z+.04,.74,.66,canopyContact);pot(x,F+.95,z,.235,.32);herb(x,F+1.23,z,.88,(i+j)%3);}
      }else climbers();
      for(const x of [-2.6,0,2.6])tag(x,F+.96,.93);
      for(const side of [-1,1])box(0,F+.99,side*.97,6.08,.018,.018,edge);
    });
    for(const s of PLANT_SUPPORT)at(s.x,s.z,s.yaw,()=>{
      if(['germination','cuttings','transplant','acclimatise'].includes(s.role)){
        table(s.w,s.d);
        if(s.role==='germination')for(const x of [-.55,.55])for(const z of [-.92,.92]){tray(x,F+.95,z,.94,1.60,2);dome(x,F+1.05,z,1.0,1.68);}
        else if(s.role==='cuttings')for(const x of [-.65,0,.65])for(const z of [-1.2,-.4,.4,1.2]){drum(x,F+1.12,z,.13,.30,glass);herb(x,F+1.17,z,.60);}
        else if(s.role==='transplant'){for(const z of [-1.18,0,1.18])tray(0,F+.95,z,2.08,.98,2);}
        else{for(const x of [-.65,0,.65])for(const z of [-1.2,-.4,.4,1.2])pot(x,F+.95,z,.24,.30,true);dome(0,F+.98,0,2.12,3.42,1.14);}
      }else if(['potting','measure','soil-tests','observe'].includes(s.role)){
        table(s.w,s.d);
        if(s.role==='potting'){for(const z of [-1.1,0,1.1]){bin(-.42,F+.96,z,.95,.78);pot(.63,F+.96,z,.25,.30);tools(.05,F+.98,z+.45);}}
        else if(s.role==='measure'){for(const z of [-1.2,0,1.2]){pot(-.60,F+.95,z,.23,.28,true);box(-.96,F+1.60,z,.13,1.25,.035,ivory);for(let j=0;j<12;j++)box(-.96,F+1.05+j*.095,z+.025,j%5===0?.11:.06,.008,.008,edge);ruler(.15,F+.96,z+.35);notebook(.35,F+.96,z-.18);}}
        else if(s.role==='soil-tests'){for(const z of [-1.2,0,1.2]){for(const x of [-.65,-.2,.25]){drum(x,F+1.06,z,.12,.20,soil);drum(x,F+1.06,z,.14,.24,glass);}box(.75,F+1.0,z,.26,.10,.38,blue);box(.75,F+1.2,z-.25,.02,.33,.02,steel);for(let j=0;j<6;j++)box((j-2.5)*.22,F+.99,z+.48,.17,.02,.24,[ivory,sage,edge,brass,clay,blue][j]);}}
        else{microscope(-.55,F+.95,-1.13);microscope(.55,F+.95,-1.13);notebook(0,F+.96,.04);for(const x of [-.45,.45]){box(x,F+.99,1.15,.64,.045,.78,paper);leaf(x,F+1.02,1.05,.24,.45,x,0,0x70914e);}tools(0,F+.98,1.5);}
      }else if(s.role==='nursery-demo'){
        cabinet(s.w,s.d,.85);for(let i=0;i<4;i++)tray(-3.1+i*1.60,F+.90,.15,1.38,1.74,i);for(let i=0;i<8;i++)jar(-3.4+i*.92,F+.90,-.99,i);notebook(3.35,F+.90,.45);
      }else if(s.role==='growth-demo'){
        cabinet(s.w,s.d,.85);for(let i=0;i<5;i++){const x=(i-2)*1.40;pot(x,F+.90,0,.35,.45);herb(x,F+1.29,0,.62+i*.07,i);box(x+.48,F+1.62,0,.13,1.42,.035,ivory);for(let j=0;j<13;j++)box(x+.48,F+1.05+j*.09,.025,j%5===0?.11:.06,.009,.009,edge);}
        for(const x of [-3.5,3.5]){box(x,F+2.11,-.9,.045,2.45,.045,steel);}box(0,F+3.32,-.9,7.04,.045,.045,steel);
        for(const x of [-1.8,1.8])box(x,F+3.24,-.7,1.15,.075,.42,ivory);wateringCan(3.7,F+.90,.60);box(2.8,F+2.23,-.55,1.55,.035,1.15,edge);
      }else if(s.role==='teacher'){
        cabinet(s.w,s.d,.85,true);tray(-4.6,F+.90,0,1.75,.99,1);tray(-2.3,F+.90,0,1.75,.99,3);tools(-.55,F+.90,0);wateringCan(.65,F+.90,0);notebook(2.3,F+.90,0);for(const x of [3.7,4.7,5.5])pot(x,F+.90,0,.28,.34,true);
      }else if(s.role==='watering'||s.role==='equipment'){
        cabinet(s.d,s.w);for(let i=0;i<22;i++){const x=(i-10.5)*.78;if(s.role==='equipment')stockItem(x,F+.90,0,i);else if(i%3===0)wateringCan(x,F+.90,0);else if(i%3===1)pot(x,F+.90,0,.18,.25);else tools(x,F+.90,0);}
        if(s.role==='equipment'){
          for(const x of [-8.4,-4.2,0,4.2,8.4])box(x,F+1.48,-.47,.035,1.30,.035,steel);
          for(const y of [1.45,2.0]){box(0,F+y,-.34,17.8,.035,.32,wood);for(let i=0;i<23;i++){stockItem((i-11)*.74,F+y+.03,-.34,i);}}
        }
        else for(const x of [-6,-2,2,6]){box(x,F+1.5,-.42,.9,.7,.025,wood);for(let i=0;i<4;i++){box(x+(i-1.5)*.18,F+1.52,-.39,.025,.40,.025,steel);box(x+(i-1.5)*.18,F+1.74,-.39,.06,.12,.04,wood);}}
      }else if(s.role==='wash'){
        cabinet(s.w,s.d);for(const x of [-1.8,1.0])sink(x,F+.90,0);for(let j=0;j<10;j++)box(3.6+(j-4.5)*.09,F+.96,0,.03,.025,.72,steel);wateringCan(-4.4,F+.90,0);
      }else if(s.role==='mixing'){
        cabinet(s.w,s.d);bin(-3.7,F+.90,0,1.6,.82);bin(-1.6,F+.90,0,1.6,.82,seeds[0]);scale(.65,F+.90,0);tools(2.3,F+.90,0);pot(4.1,F+.90,0,.28,.30);
      }else if(s.role==='ppe'||s.role==='stock'){
        cabinet(s.w,s.d,1.05);
        if(s.role==='ppe'){gloves(-2.8,F+1.10,0);goggles(-1.5,F+1.10,0);mask(-.35,F+1.10,0);carryCase(1.0,F+1.10,0,true);carryCase(2.3,F+1.10,0);box(3.2,F+1.15,0,.52,.10,.90,ivory);box(3.2,F+1.21,0,.08,.02,.7,edge);}
        else for(let i=0;i<7;i++){const x=(i-3)*.98;for(let j=0;j<3;j++){if(i<3)box(x,F+1.14+j*.075,0,.76,.065,1.28,ivory,.04);else pot(x,F+1.09+j*.075,0,.30,.36);}}
      }else if(s.role==='checkout'||s.role==='records'){
        cabinet(s.w,s.d,.85,true);for(let i=0;i<8;i++){const x=(i-3.5)*1.4;if(s.role==='records'&&i%2===0)notebook(x,F+.90,0);else if(i%3===0)for(let j=0;j<3;j++)pot(x,F+.90+j*.065,0,.20,.27);else if(i%3===1)tools(x,F+.90,0);else{box(x,F+.94,0,.85,.08,.67,ivory);leaf(x,F+.99,-.16,.20,.35,.3,0,0x729448);}}
      }else{
        cabinet(s.w,s.d);for(let i=0;i<15;i++)stockItem((i-7)*.72,F+.90,0,i);for(const x of [-5.4,5.4])pot(x,F+.90,0,.28,.30,true);
      }
    });
    for(const s of PLANT_CARTS)at(s.x,s.z,0,()=>{
      for(const x of [-.36,.36])for(const z of [-.31,.31]){box(x,F+.48,z,.025,.83,.025,steel);part(new THREE.CylinderGeometry(.065,.065,.035,16).rotateZ(Math.PI/2).translate(x,F+.07,z),black);}
      for(const y of [.20,.62,1.04])box(0,F+y,0,.88,.03,.76,wood);for(const x of [-.22,.22])pot(x,F+1.06,0,.16,.22,true);pot(0,F+.24,0,.18,.25);shade(0,F,0,1,.90);
    });
    for(const x of [-22.7,22.7])at(x,-12.7,0,()=>{pot(0,F,0,.47,.60);herb(0,F+.54,0,1.25);});
    for(const [m,geos] of batches){const g=mergeGeometries(geos,false)!;geos.forEach(g=>g.dispose());const mesh=new THREE.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=false;interior.add(mesh);}
    for(const round of [false,true]){const items=leaves.filter(p=>p.round===round);const foliage=new THREE.InstancedMesh(round?roundLeafGeometry:leafGeometry,leafMaterial,items.length);items.forEach((p,i)=>{foliage.setMatrixAt(i,p.matrix);foliage.setColorAt(i,new THREE.Color(p.color));});foliage.computeBoundingSphere();foliage.castShadow=foliage.receiveShadow=false;interior.add(foliage);}
    return interior;
  }
  return {structure,furnish};
}
