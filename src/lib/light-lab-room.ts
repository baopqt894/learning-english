import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createCampusSurfaces,createContactMaterial,seededRandom,worldAlignedUV} from './campus-surfaces';
import {LIGHT_LAB as B,LIGHT_FLOOR as F,LIGHT_REAR_HEIGHT,LIGHT_BENCHES,LIGHT_SUPPORT,LIGHT_CARTS} from './light-lab-layout';

/** Physical, roofless optics apparatus: shared footprints, no picture pasted onto the room. */
export function createLightLaboratory(finish:ReturnType<typeof createCampusSurfaces>){
  const structure=new THREE.Group();structure.name='Light laboratory · 49.8 × 29.8 m clear';structure.position.set(B.x,0,B.z);
  const paint=(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
  const mat=(color:number,roughness=.72,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const teal=mat(0x536f66),edge=mat(0x354b44),steel=mat(0xc4cbc3,.34,.18),black=mat(0x343a38,.83),rubber=mat(0x252b29),brass=mat(0xc0a366,.40,.32),ivory=mat(0xf0ead8),paper=mat(0xf5f1e3),blue=mat(0x6e9aa0),clay=mat(0xa77854);
  const glass=new THREE.MeshStandardMaterial({color:0xc2e4df,transparent:true,opacity:.34,roughness:.12,metalness:.06,depthWrite:false,side:THREE.DoubleSide});
  const mirror=mat(0xd6e5dd,.16,.36),lit=new THREE.MeshStandardMaterial({color:0xffe5ad,emissive:0xffc35e,emissiveIntensity:.48,roughness:.42});
  const spectrum=[0xb26878,0x8c78b2,0x6d98b7,0x80a76d,0xd6bb6d,0xd29b67,0xbb7565].map(c=>mat(c,.55));
  const wood=mat(0xf1d7ab);wood.map=paint(512,128,c=>{c.fillStyle='#b59a73';c.fillRect(0,0,512,128);const r=seededRandom(7292);for(let i=0;i<220;i++){const y=r()*128;c.strokeStyle=i%2?'#fff4cc26':'#5d392412';c.beginPath();c.moveTo(0,y);c.bezierCurveTo(170,y+r()*6,320,y-r()*6,512,y);c.stroke();}});
  const tileMap=paint(192,192,c=>{c.fillStyle='#c9c6ba';c.fillRect(0,0,192,192);c.fillStyle='#eeece4';c.fillRect(1,1,190,190);const r=seededRandom(5127);for(let i=0;i<1100;i++){c.fillStyle=i%2?'#ffffff40':'#958b711a';c.fillRect(r()*192,r()*192,1,1);}});tileMap.wrapS=tileMap.wrapT=THREE.RepeatWrapping;
  const tiles=mat(0xf8f6ef,.94);tiles.map=tileMap;
  // Neutral tint avoids multiplying a charcoal map into an unreadable black slab.
  const breadboard=mat(0xffffff,.80);breadboard.map=paint(128,128,c=>{c.fillStyle='#59635c';c.fillRect(0,0,128,128);const r=seededRandom(8394);for(let i=0;i<1600;i++){c.fillStyle=i%2?'#ffffff09':'#111a160d';c.fillRect(r()*128,r()*128,1,1);}for(let y=8;y<128;y+=16)for(let x=8;x<128;x+=16){c.fillStyle='#28352f';c.beginPath();c.arc(x,y,1.65,0,Math.PI*2);c.fill();c.strokeStyle='#78837a';c.lineWidth=.65;c.beginPath();c.arc(x,y,1.9,.1,2.9);c.stroke();}});breadboard.map.wrapS=breadboard.map.wrapT=THREE.RepeatWrapping;breadboard.bumpMap=breadboard.map;breadboard.bumpScale=.004;
  const plaster=finish('stucco',0xeadfc6),stone=finish('stone',0xe5d7bb);
  function wall(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material){const g=new THREE.BoxGeometry(w,h,d);worldAlignedUV(g,new THREE.Vector3(x,y,z),m===tiles?.6:1.2);const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=false;structure.add(mesh);}
  wall(0,F-.045,0,50,.09,30,tiles);wall(0,F+LIGHT_REAR_HEIGHT/2,-15,50,LIGHT_REAR_HEIGHT,.2,plaster);
  wall(0,F+LIGHT_REAR_HEIGHT+.025,-15,50.1,.07,.25,stone);
  for(const side of [-1,1]){
    wall(side*25,F+.75,0,.2,1.5,30,plaster);wall(side*25,F+1.51,0,.24,.07,30,stone);
    wall(side*24.875,F+.12,0,.035,.22,29.8,teal);
    const w=25-2.65,x=side*(12.5+1.325);wall(x,F+.34,15,w,.68,.2,plaster);wall(x,F+.70,15,w,.07,.24,stone);wall(side*2.65,F+.43,15,.18,.86,.24,stone);
  }
  wall(0,F+.12,-14.875,49.8,.22,.035,teal);wall(0,.19,15.3,5.8,.15,.6,stone);
  const diagram=paint(1800,330,c=>{
    c.fillStyle='#e9e7dc';c.fillRect(0,0,1800,330);c.strokeStyle='#557067';c.lineWidth=12;c.strokeRect(8,8,1784,314);c.fillStyle='#304c46';c.textAlign='center';c.font='bold 55px Georgia';c.fillText('EXPLORE LIGHT',900,72);
    c.fillStyle='#48534e';c.fillRect(160,132,70,91);c.fillStyle='#e5b857';c.fillRect(215,150,28,52);c.strokeStyle='#d0ad53';c.lineWidth=5;c.beginPath();c.moveTo(243,177);c.lineTo(1110,177);c.stroke();
    c.fillStyle='#c2dddd';c.strokeStyle='#4c7171';c.beginPath();c.ellipse(650,177,14,60,0,0,Math.PI*2);c.fill();c.stroke();c.beginPath();c.moveTo(1110,117);c.lineTo(1060,223);c.lineTo(1170,223);c.closePath();c.fill();c.stroke();
    ['#bc7780','#d8ab62','#96b772','#699caf','#8b78a7'].forEach((s,i)=>{c.strokeStyle=s;c.beginPath();c.moveTo(1110,177);c.lineTo(1510,130+i*24);c.stroke();});c.fillStyle='#faf8f0';c.fillRect(1510,107,43,139);c.strokeStyle='#52625a';c.strokeRect(1510,107,43,139);
    c.fillStyle='#435d51';c.font='29px Georgia';['Light source','Lens','Prism','Screen'].forEach((s,i)=>c.fillText(s,[199,650,1110,1530][i],290));
  });
  const board=new THREE.Mesh(new THREE.PlaneGeometry(14.6,2.68),new THREE.MeshBasicMaterial({map:diagram,toneMapped:false}));board.position.set(0,F+2.0,-14.87);structure.add(board);
  for(const side of [-1,1]){
    const chart=paint(960,230,c=>{
      c.fillStyle='#eeeade';c.fillRect(0,0,960,230);c.strokeStyle='#718378';c.lineWidth=7;c.strokeRect(4,4,952,222);
      c.fillStyle='#39574d';c.textAlign='center';c.font='bold 31px Georgia';c.fillText(side<0?'SHADOW · TRANSMISSION':'PRISM · COLOUR',480,46);
      c.fillStyle='#38423d';c.fillRect(70,95,45,70);c.fillStyle='#e6bb62';c.fillRect(107,110,16,35);
      c.strokeStyle='#cea35a';c.lineWidth=3;c.beginPath();c.moveTo(123,126);c.lineTo(745,126);c.stroke();
      if(side<0){[310,470,630].forEach((x,i)=>{c.fillStyle=i===1?'#b0d2ce':'#47584e';c.fillRect(x,83,16,90);});c.fillStyle='#faf7ee';c.fillRect(770,73,80,110);c.fillStyle='#657066';c.beginPath();c.ellipse(810,130,19,32,0,0,Math.PI*2);c.fill();}
      else{c.fillStyle='#c8ddd6';c.strokeStyle='#52766e';c.beginPath();c.moveTo(430,77);c.lineTo(380,174);c.lineTo(480,174);c.closePath();c.fill();c.stroke();['#be7c83','#c79b61','#b8b769','#86aa72','#719db0','#9881b7'].forEach((s,i)=>{c.strokeStyle=s;c.beginPath();c.moveTo(430,126);c.lineTo(790,86+i*16);c.stroke();});}
    });
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(9.8,2.35),new THREE.MeshBasicMaterial({map:chart,toneMapped:false}));panel.position.set(side*16.5,F+2.15,-14.87);structure.add(panel);
  }
  function furnish(){
    const interior=new THREE.Group();interior.name='Optics · 16 breadboards, 64 standing places, 4 dark booths';interior.position.copy(structure.position);
    const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();let pose=new THREE.Matrix4();
    const contact=createContactMaterial();contact.opacity=.85;
    const part=(g:THREE.BufferGeometry,m:THREE.Material)=>{const a=g.index?g.toNonIndexed():g;if(a!==g)g.dispose();a.applyMatrix4(pose);const list=batches.get(m)??[];list.push(a);batches.set(m,list);};
    const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material,r=.009)=>part(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/4,h/4,d/4)).translate(x,y,z),m);
    const drum=(x:number,y:number,z:number,r:number,h:number,m:THREE.Material)=>part(new THREE.CylinderGeometry(r,r,h,20).translate(x,y,z),m);
    const shade=(x:number,y:number,z:number,w:number,d:number)=>part(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,y+.005,z),contact);
    function at(x:number,z:number,yaw:number,draw:()=>void){const prev=pose;pose=new THREE.Matrix4().makeRotationY(yaw).setPosition(x,0,z);try{draw();}finally{pose=prev;}}
    function cabinet(w:number,d:number,h=.84,both=false){
      box(0,F+.065,0,w-.08,.13,d-.08,edge);box(0,F+h/2,0,w,h-.14,d-.03,teal,.02);box(0,F+h,0,w+.01,.075,d+.01,wood,.025);
      for(const side of both?[-1,1]:[1]){const n=Math.max(1,Math.round(w/.85));for(let i=0;i<n;i++){const x=-w/2+(i+.5)*w/n,z=side*d/2;box(x,F+h*.53,z,w/n-.035,h-.22,.027,edge);box(x,F+h*.53,z+side*.018,w/n-.078,h-.26,.025,teal);box(x,F+h*.68,z+side*.04,.13,.026,.025,brass);}}
      shade(0,F,0,w+.14,d+.14);
    }
    function caseKit(x:number,y:number,z:number,w=.65,d=.43,open=false){
      shade(x,y,z,w+.08,d+.08);
      box(x,y+.10,z,w,.18,d,black,.022);box(x,y+.20,z,w+.015,.035,d+.015,steel,.016);
      for(const side of [-1,1]){box(x+side*w*.30,y+.14,z+d/2+.01,.055,.07,.02,brass);box(x+side*(w/2-.02),y+.12,z,.035,.15,d+.01,steel);}
      box(x,y+.14,z-d/2-.025,.18,.02,.045,rubber);
      if(open){box(x,y+.245,z,w-.07,.035,d-.07,rubber);for(const dx of [-.18,0,.18]){drum(x+dx,y+.28,z,.07,.035,steel);drum(x+dx,y+.301,z,.05,.009,glass);}}
    }
    function record(x:number,y:number,z:number){box(x,y+.012,z,.53,.018,.38,paper);for(let i=0;i<7;i++)box(x,y+.023,z+(i-3)*.04,.38,.002,.003,blue);box(x+.32,y+.023,z,.018,.018,.40,brass);}
    function lens(x:number,y:number,z:number,r=.29){
      shade(x,y,z,.55,.55);box(x,y+.055,z,.40,.11,.40,black);drum(x,y+.30,z,.035,.46,brass);
      part(new THREE.TorusGeometry(r,.034,8,28).rotateY(Math.PI/2).translate(x,y+.63,z),black);
      part(new THREE.CylinderGeometry(r-.034,r-.034,.035,28).rotateZ(Math.PI/2).translate(x,y+.63,z),glass);
      box(x,y+.16,z+.21,.10,.07,.055,brass);
    }
    function screen(x:number,y:number,z:number,colour=false){
      const previous=pose;pose=pose.clone().multiply(new THREE.Matrix4().makeTranslation(x,0,z)).multiply(new THREE.Matrix4().makeRotationY(Math.PI/6));
      shade(0,y,0,.65,1.0);box(0,y+.035,0,.42,.07,.80,black);drum(0,y+.32,0,.028,.54,steel);box(0,y+.75,0,.045,.88,.95,edge);
      box(-.027,y+.75,0,.015,.83,.90,paper);box(.027,y+.75,0,.015,.83,.90,paper);
      if(colour){for(let i=0;i<7;i++)box(-.037,y+.75,(i-3)*.11,.006,.20,.11,spectrum[i]);}
      else{part(new THREE.CylinderGeometry(.14,.14,.008,24).rotateZ(Math.PI/2).translate(-.04,y+.75,0),ivory);part(new THREE.TorusGeometry(.14,.009,5,24).rotateY(Math.PI/2).translate(-.046,y+.75,0),black);}
      pose=previous;
    }
    function source(x:number,y:number,z:number){
      shade(x,y,z,.86,.85);box(x,y+.04,z,.73,.08,.72,brass);box(x,y+.41,z,.62,.70,.59,black,.022);
      box(x+.325,y+.43,z,.045,.34,.34,brass);box(x+.353,y+.43,z,.012,.26,.26,lit);
      for(const dx of [-.18,-.06,.06,.18])box(x+dx,y+.768,z,.03,.009,.40,rubber);
      for(const side of [-1,1]){box(x+side*.18,y+.38,z+.303,.045,.045,.023,brass);box(x,y+.20,z+side*.315,.42,.015,.014,steel);}
      for(const side of [-1,1])drum(x,y+.11,z+side*.32,.05,.06,brass);
    }
    function prism(x:number,y:number,z:number,r=.28){
      shade(x,y,z,r*3,r*3);
      drum(x,y+.045,z,r+.12,.09,black);part(new THREE.TorusGeometry(r+.08,.012,6,28).rotateX(-Math.PI/2).translate(x,y+.095,z),brass);
      const prism=new THREE.CylinderGeometry(r,r,.46,3).rotateY(Math.PI/6).translate(x,y+.33,z);part(prism,glass);
      for(let i=0;i<3;i++){const a=i*Math.PI*2/3+Math.PI/6;box(x+Math.sin(a)*r,y+.33,z+Math.cos(a)*r,.013,.46,.013,steel);}
      drum(x+r+.16,y+.07,z,.035,.06,brass);
    }
    function filterWheel(x:number,y:number,z:number){
      box(x,y+.035,z,.42,.07,.38,black);drum(x,y+.23,z,.022,.39,brass);
      part(new THREE.TorusGeometry(.24,.022,8,32).rotateY(Math.PI/2).translate(x,y+.55,z),black);
      for(let i=0;i<7;i++){const a=i*Math.PI*2/7;part(new THREE.CylinderGeometry(.075,.075,.017,16).rotateZ(Math.PI/2).translate(x,y+.55+Math.sin(a)*.14,z+Math.cos(a)*.14),spectrum[i]);}
      part(new THREE.CylinderGeometry(.035,.035,.065,16).rotateZ(Math.PI/2).translate(x,y+.55,z),brass);
    }
    function rails(w:number,z=0,y=F+.96){
      for(const side of [-1,1])box(0,y+.055,z+side*.14,w,.045,.045,brass);
      for(const x of [-w/2,w/2])box(x,y+.03,z,.10,.07,.48,black);
      box(0,y+.018,z+.25,w,.018,.10,steel);
      for(let i=0;i<Math.floor(w*10);i++)box(-w/2+.05+i*.10,y+.031,z+.25,.007,.007,i%5===0?.085:.04,black);
    }
    function mirrorMount(x:number,y:number,z:number){
      lens(x,y,z,.31);part(new THREE.CylinderGeometry(.27,.27,.021,28).rotateZ(Math.PI/2).translate(x-.025,y+.63,z),mirror);
      for(const dz of [-.23,.23])box(x-.055,y+.63,z+dz,.045,.045,.055,brass);
    }
    function opticalSet(w:number,role:string,y=F+.96){
      const compact=w<3;
      rails(w-.65,0,y);source(-w/2+(compact?.40:.55),y,0);
      if(role==='prism'){if(!compact)filterWheel(-.60,y,0);prism(compact?.02:.55,y,0,compact?.22:.32);}
      else if(role==='lens'){lens(compact?-.15:-.65,y,0,compact?.19:.29);lens(compact?.35:.45,y,0,compact?.21:.25);}
      else if(role==='mirror'){mirrorMount(compact?-.10:-.50,y,0);if(!compact)lens(.55,y,0,.16);}
      else{lens(compact?-.15:-.70,y,0,compact?.19:.29);const x=compact?.28:.4;box(x,y+.38,0,.035,.58,.40,black);box(x,y+.38,.17,.055,.07,.07,brass);}
      screen(w/2-(compact?.40:.55),y,0,role==='prism');
    }
    function bench(w:number,d:number,solid=false){
      if(solid)cabinet(w,d,.86,true);
      else{
        for(const x of [-w/2+.19,w/2-.19])for(const z of [-d/2+.16,d/2-.16]){box(x,F+.43,z,.075,.86,.075,teal);drum(x,F+.045,z,.068,.06,rubber);shade(x,F,z,.22,.22);}
        for(const z of [-d/2+.16,d/2-.16])box(0,F+.19,z,w-.30,.065,.045,teal);
        for(const x of [-w/2+.32,w/2-.32]){box(x,F+.59,0,.47,.52,d-.27,edge);for(let i=0;i<3;i++){box(x,F+.43+i*.16,d/2-.10,.42,.135,.025,teal);box(x,F+.43+i*.16,d/2-.075,.20,.02,.025,brass);}}
      }
      box(0,F+.90,0,w,.08,d,wood,.025);const g=new THREE.BoxGeometry(w-.12,.025,d-.12).translate(0,F+.952,0);worldAlignedUV(g,new THREE.Vector3(),.70);part(g,breadboard);
      for(const z of [-d/2+.13,d/2-.13])for(let i=0;i<Math.floor(w/.50);i++)drum(-w/2+.27+i*.50,F+.971,z,.023,.009,steel);
      shade(0,F,0,w+.12,d+.12);
    }
    for(const s of LIGHT_BENCHES)at(s.x,s.z,0,()=>{
      bench(s.w,s.d);opticalSet(s.w,s.role);record(1.9,F+.973,.73);
      caseKit(-1.75,F+.97,.71,.53,.35,true);box(.35,F+.987,.73,.75,.018,.26,ivory);
      for(let i=0;i<20;i++)box(.02+i*.035,F+.999,.73,.006,.005,i%5===0?.20:.08,black);
      if(s.role==='prism')for(let i=0;i<7;i++)box(-.83+i*.15,F+.99,-.74,.12,.02,.25,spectrum[i]);
      else if(s.role==='mirror')mirrorMount(-1.5,F+.96,-.72);
      else if(s.role==='shadow'){drum(.8,F+1.11,-.73,.13,.27,black);box(1.25,F+1.06,-.73,.2,.18,.2,wood);}
      else{lens(-.5,F+.96,-.72,.16);box(.2,F+.99,-.74,.40,.03,.28,steel);}
      box(0,F+.908,s.d/2+.005,.70,.04,.012,ivory);
    });
    for(const s of LIGHT_SUPPORT)at(s.x,s.z,s.yaw,()=>{
      if(s.role==='booth'){
        // Local +z is the east opening. Side curtains fold back against the partition, never across the door.
        box(0,F+.007,0,3.62,.012,5.76,black);
        box(0,F+1.18,-2.87,3.8,2.36,.16,black);
        for(const side of [-1,1]){box(side*1.82,F+1.18,0,.16,2.36,5.9,black);box(side*1.82,F+2.40,0,.18,.075,5.9,steel);for(let i=0;i<7;i++)box(side*(1.62-i*.035),F+1.11,2.5,.035,2.22,.55,edge);}
        box(0,F+.85,-.90,1.3,.10,2.6,wood);box(0,F+.915,-.90,1.22,.03,2.48,black);
        // The apparatus rail points into the booth, with its source accessible from the opening.
        const prev=pose;pose=pose.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI/2)).multiply(new THREE.Matrix4().makeTranslation(.90,0,0));
        opticalSet(2.5,['shadow','lens','prism','mirror'][Number(s.id.at(-1))],F+.94);pose=prev;
        for(const x of [-.52,.52])for(const z of [-2.05,.22])box(x,F+.41,z,.065,.82,.065,teal);
        caseKit(-1.2,F+.02,1.6,.70,.50);shade(0,F,0,3.7,5.8);
      }else if(s.role==='instruments'){
        cabinet(s.w,s.d,.86,true);
        const topic=Number(s.id.at(-1));
        for(const z of [-1.25,0,1.25]){
          if(topic===0){
            // Fitted colour/filter trays and a mounted filter wheel.
            box(-.35,F+.95,z,.98,.10,.77,black);for(let i=0;i<6;i++){const dx=-.66+(i%3)*.31,dz=z+(i<3?-.18:.18);drum(dx,F+1.015,dz,.115,.035,steel);drum(dx,F+1.038,dz,.085,.012,spectrum[i]);}filterWheel(.47,F+.92,z);
          }else if(topic===1){
            caseKit(-.43,F+.91,z,.72,.73,true);lens(.45,F+.92,z,z<0?.17:z===0?.24:.30);
          }else if(topic===2){
            caseKit(-.43,F+.91,z,.72,.73);mirrorMount(.45,F+.92,z);box(-.43,F+1.15,z,.52,.025,.50,edge);box(-.43,F+1.167,z,.44,.012,.42,mirror);
          }else{
            rails(1.45,z,F+.92);for(const dx of [-.45,.45]){box(dx,F+1.00,z,.24,.11,.37,black);drum(dx,F+1.18,z,.025,.30,brass);box(dx,F+1.35,z,.15,.05,.07,steel);}
            box(0,F+.98,z+.45,1.50,.035,.18,ivory);for(let j=0;j<26;j++)box((j-12.5)*.052,F+1.00,z+.45,.009,.005,j%5===0?.14:.065,black);
          }
        }
      }else if(s.role==='shadow-demo'||s.role==='prism-demo'){
        bench(s.w,s.d,true);opticalSet(s.w,s.role==='prism-demo'?'prism':'shadow');
        for(let i=0;i<5;i++)caseKit(-3.5+i*1.6,F+.97,1.0,.64,.43,true);
        record(2.6,F+.97,-1.0);if(s.role==='shadow-demo'){drum(-.2,F+1.17,.9,.17,.40,wood);box(.6,F+1.17,.9,.35,.40,.35,black);}
      }else if(s.role==='teacher'){
        bench(s.w,s.d,true);opticalSet(s.w,'prism');lens(-1.8,F+.96,0,.23);record(3.9,F+.97,.47);
      }else if(s.role==='east-counter'){
        cabinet(s.d,s.w);for(let i=0;i<16;i++){const x=(i-7.5)*1.05;caseKit(x,F+.90,0,.75,.65,i%3===0);}
        for(const y of [1.48,2.08]){box(0,F+y,-.36,17.8,.045,.30,wood);for(let i=0;i<24;i++){const x=(i-11.5)*.7;box(x,F+y+.18,-.36,.58,.31,.24,ivory);box(x,F+y+.18,-.228,.29,.085,.012,teal);}}
        for(const x of [-8.5,-4.25,0,4.25,8.5])box(x,F+1.45,-.47,.035,1.25,.035,steel);
      }else if(s.role==='protective-storage'){
        cabinet(s.w,s.d,1.12);for(let i=0;i<4;i++){const x=(i-1.5)*1.85;caseKit(x-.45,F+1.17,0,.78,.65);for(let j=0;j<3;j++){box(x+.45,F+1.20+j*.06,0,.66,.05,.9,j%2?ivory:teal);box(x+.45,F+1.23+j*.06,.01,.04,.008,.81,steel);}}
      }else{
        const w=s.w,d=s.d;cabinet(w,d,.84,s.role==='staging');
        if(s.role==='returns'){for(let i=0;i<8;i++){const x=(i-3.5)*1.14;box(x,F+.91,0,.95,.075,.65,edge);box(x,F+.96,0,.85,.02,.55,ivory);}}
        else for(let i=0;i<10;i++){const x=(i-4.5)*1.10;caseKit(x,F+.90,0,.83,.63,i%3===0);}
      }
    });
    for(const s of LIGHT_CARTS)at(s.x,s.z,0,()=>{
      for(const x of [-.36,.36])for(const z of [-.31,.31]){box(x,F+.48,z,.025,.83,.025,steel);part(new THREE.CylinderGeometry(.065,.065,.035,16).rotateZ(Math.PI/2).translate(x,F+.07,z),rubber);}
      for(const y of [.20,.61,1.02])box(0,F+y,0,.88,.03,.76,wood);caseKit(0,F+1.05,0,.66,.45,true);caseKit(0,F+.23,0,.66,.45);shade(0,F,0,1,.90);
    });
    // Flush geometric signals keep the existing lesson readable without adding trip hazards.
    part(new THREE.CircleGeometry(.27,36).rotateX(-Math.PI/2).translate(-.85,F+.009,12.1),spectrum[0]);box(0,F+.008,12.1,.52,.012,.52,blue);
    part(new THREE.CircleGeometry(.36,3).rotateX(-Math.PI/2).rotateY(Math.PI).translate(.85,F+.009,12.1),brass);
    // Plants sit at the back, outside the working and interaction footprints.
    for(const x of [-8.6,8.6]){drum(x,F+.30,-13.8,.34,.60,clay);for(let i=0;i<20;i++){const a=i*2.4;part(new THREE.SphereGeometry(1,8,6).scale(.22,.08,.35).rotateY(a).translate(x+Math.sin(a)*.35,F+.70+(i%4)*.15,-13.8+Math.cos(a)*.35),i%2?teal:edge);}}
    for(const [m,geos] of batches){const g=mergeGeometries(geos,false)!;geos.forEach(g=>g.dispose());const mesh=new THREE.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=false;interior.add(mesh);}
    return interior;
  }
  return {structure,furnish};
}
