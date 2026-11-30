import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sceneryKit } from './campus-scenery-kit';
import { createCampusSurfaces, createContactMaterial, seededRandom, worldAlignedUV } from './campus-surfaces';
import {
  LANGUAGE_FLOOR, LANGUAGE_REAR_HEIGHT, languageLab, listeningStations, languageTables,
  languageChairs, conversationPods, conversationChairs, languageRearStorage, recordingDesk, shelf, globe,
} from './learning-room-layout';
import { doorwayHalfWidth } from './workshop-wing';

const floor=LANGUAGE_FLOOR,top=floor+.79;
const ink=0x304d4c,steel=0x546c61,oak=0xd5b386,paper=0xf1e6c9,teal=0x65918a;
const ochre=0xcda855;

function paintedMap(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d')!);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function createLanguageClassroom(finish:ReturnType<typeof createCampusSurfaces>){
  const structure=new THREE.Group(),interior=new THREE.Group();
  structure.name='Language lab · measured architecture';interior.name='Language lab · 12 booths and 48 group seats';
  for(const group of [structure,interior])group.position.set(languageLab.x,0,languageLab.z);
  const kit=sceneryKit('Language lab · fitted furniture');
  const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
  const texture=paintedMap(256,128,c=>{
    c.fillStyle='#e5d0ad';c.fillRect(0,0,256,128);
    const noise=seededRandom(6629);
    for(let i=0;i<200;i++){
      c.strokeStyle=i%3?'rgba(126,89,48,.13)':'rgba(255,248,211,.4)';
      const y=noise()*128;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(80,y+7,170,y-5,256,y+2);c.stroke();
    }
  });
  const timber=new THREE.MeshStandardMaterial({color:0xffe4b9,map:texture,roughness:.78});
  const cloth=new THREE.MeshStandardMaterial({color:teal,roughness:.95});
  const felt=new THREE.MeshStandardMaterial({color:0x547d78,roughness:1});
  cloth.map=felt.map=paintedMap(96,96,c=>{
    c.fillStyle='#d9dbcb';c.fillRect(0,0,96,96);
    for(let n=0;n<96;n+=2){c.fillStyle='rgba(92,105,85,.18)';c.fillRect(n,0,1,96);c.fillRect(0,n,96,1);}
  });
  const plaster=finish('stucco',0xe8dbc1),stone=finish('stone',0xd9caad);
  const tileMap=paintedMap(192,192,c=>{
    c.fillStyle='#bcb4a0';c.fillRect(0,0,192,192);c.fillStyle='#e5dcca';c.fillRect(1,1,190,190);
    const noise=seededRandom(6674);
    for(let i=0;i<1700;i++){c.fillStyle=i%2?'rgba(138,123,97,.12)':'rgba(255,255,240,.3)';c.fillRect(noise()*192,noise()*192,1+noise(),1);}
  });
  tileMap.wrapS=tileMap.wrapT=THREE.RepeatWrapping;
  const tiles=new THREE.MeshStandardMaterial({color:0xf2e9d6,map:tileMap,roughness:.94});
  const contact=createContactMaterial();contact.opacity=.62;
  function add(g:THREE.BufferGeometry,m:THREE.Material){const list=batches.get(m)??[];list.push(g.index?g.toNonIndexed():g);if(g.index)g.dispose();batches.set(m,list);}
  function soft(x:number,z:number,w:number,d:number){add(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,floor+.006,z),contact);}
  function rounded(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material,r=.025,yaw=0){
    add(new RoundedBoxGeometry(w,h,d,2,r).rotateY(yaw).translate(x,y,z),m);
  }
  function wall(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material){
    const g=new THREE.BoxGeometry(w,h,d);worldAlignedUV(g,new THREE.Vector3(x,y,z),m===tiles?1:1.25);
    const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=m!==tiles;mesh.receiveShadow=m===stone;structure.add(mesh);
  }
  function print(x:number,y:number,z:number,w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void,flat=false,yaw=0){
    const map=paintedMap(768,384,draw);
    const m=new THREE.MeshBasicMaterial({map,toneMapped:false});
    const g=new THREE.PlaneGeometry(w,h);
    if(flat)g.rotateX(-Math.PI/2);
    g.rotateY(yaw).translate(x,y,z);
    add(g,m);
  }
  function label(x:number,y:number,z:number,w:number,h:number,text:string,flat=false,yaw=0){
    print(x,y,z,w,h,c=>{
      c.fillStyle='#eee2bd';c.fillRect(0,0,768,384);
      c.strokeStyle='#ab8b50';c.lineWidth=13;c.strokeRect(8,8,752,368);
      c.fillStyle='#284c45';c.font='bold 100px sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillText(text,384,192,706);
    },flat,yaw);
  }
  const {w,d}=languageLab,north=-d/2,south=d/2,door=doorwayHalfWidth('language');
  const cap=new THREE.MeshStandardMaterial({color:0x41655b,roughness:.8});
  wall(0,floor-.04,0,w,.08,d,tiles);
  wall(0,floor+LANGUAGE_REAR_HEIGHT/2,north,w,LANGUAGE_REAR_HEIGHT,.20,plaster);
  wall(0,floor+LANGUAGE_REAR_HEIGHT,north,w+.22,.074,.24,cap);
  for(const side of [-1,1]){
    wall(side*w/2,floor+.61,0,.20,1.22,d,plaster);
    wall(side*w/2,floor+1.22,0,.24,.074,d,cap);
    const span=w/2-door,x=side*(w/4+door/2);
    wall(x,floor+.31,south,span,.62,.20,plaster);
    wall(x,floor+.62,south,span,.07,.24,cap);
    wall(side*door,floor+.36,south,.18,.72,.23,stone);
    kit.block(side*(w/2-.14),floor+.17,0,.07,.14,d-.3,0xa1ad96);
  }
  wall(0,floor-.11,south+.42,4.98,.13,.78,stone);
  const rug=new THREE.MeshStandardMaterial({color:0xc4c9aa,roughness:1});
  for(const x of [-8.2,-3.65,3.65,8.2])rounded(x,floor+.010,-.8,3.97,.016,12.1,rug,.007);
  function table(x:number,z:number,w:number,d:number){
    rounded(x,top-.043,z,w,.086,d,timber,.035);soft(x,z,w+.18,d+.18);
    for(const dx of [-1,1])for(const dz of [-1,1]){
      kit.block(x+dx*(w/2-.13),floor+.35,z+dz*(d/2-.13),.075,.70,.075,steel);
      kit.block(x+dx*(w/2-.13),floor+.025,z+dz*(d/2-.13),.089,.049,.089,ink);
    }
    kit.block(x,top-.15,z-d/2+.12,w-.18,.16,.074,steel);
  }
  function chair(x:number,z:number,yaw:number){
    soft(x,z,.80,.80);
    rounded(x,floor+.42,z,.56,.10,.50,cloth,.045,yaw);
    const back=new THREE.Vector3(0,0,.23).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
    rounded(x+back.x,floor+.70,z+back.z,.54,.30,.065,cloth,.03,yaw);
    kit.at(x,z,yaw,()=>{for(const dx of [-.23,.23])for(const dz of [-.18,.18])kit.drum(dx,floor+.20,dz,.035,.40,.035,steel);});
  }
  function headphones(x:number,y:number,z:number){
    kit.hoop(x,y+.05,z,.28,.29,.076,ink,0,0,Math.PI/2);
    for(const side of [-1,1])kit.globe(x+side*.105,y+.037,z+.079,.086,.075,.119,ink);
  }
  function workbook(x:number,z:number,title:string,color:number){
    kit.block(x,top+.015,z,.57,.028,.41,color);
    kit.block(x,top+.034,z,.54,.018,.395,paper);
    print(x,top+.046,z,.53,.38,c=>{
      c.fillStyle='#f4ebd2';c.fillRect(0,0,768,384);c.strokeStyle='#ac9b7d';c.lineWidth=5;c.beginPath();c.moveTo(384,8);c.lineTo(384,376);c.stroke();
      c.fillStyle='#355e55';c.font='bold 42px sans-serif';c.fillText(title,24,59,330);
      for(let i=0;i<5;i++){c.strokeRect(29,98+i*44,17,17);c.fillRect(67,104+i*44,185-i*12,4);}
      c.fillStyle='#95b79a';c.fillRect(432,74,279,151);c.fillStyle='#d1b272';c.fillRect(476,128,129,93);
      c.fillStyle='#6c7a69';c.font='32px sans-serif';c.fillText('Listen and speak',416,284,310);
    },true);
  }
  const prompts=['INTRODUCE YOURSELF','ASK A QUESTION','DESCRIBE A PLACE','TELL A STORY'];
  for(const [index,t]of languageTables.entries()){
    table(t.x,t.z,t.w,t.d);
    for(const dx of [-.83,.83])for(const side of [-1,1])workbook(t.x+dx,t.z+side*.47,['Myself','At school','Places','A story'][index%4],index%2?0x608c82:ochre);
    label(t.x,top+.05,t.z,.99,.23,prompts[index%4],true);
    for(let j=0;j<3;j++)kit.block(t.x-.31+j*.29,top+.027,t.z+.18,.245,.041,.16,[ochre,0x7e9e85,0xc58f6e][j]);
    if(index%2===0)headphones(t.x+1.37,top,t.z);
    kit.drum(t.x-1.36,top+.08,t.z,.12,.16,.12,0xaf8b55);
    for(let j=0;j<3;j++)kit.drum(t.x-1.39+j*.026,top+.18,t.z,.018,.17,.018,steel);
  }
  for(const c of languageChairs)chair(c.x,c.z,c.yaw);
  for(const side of [-1,1]){
    const x=side*14.99;
    kit.block(x,floor+.61,0,1.12,1.22,15.06,0xbda174);
    rounded(x,floor+1.245,0,1.12,.058,15.06,timber,.023);
  }
  for(const s of listeningStations){
    const back=s.wall,front=-back,x=s.x,z=s.z;
    rounded(x,top-.038,z,1.62,.076,1.90,timber,.03);soft(x,z,1.85,2.07);
    for(const end of [-1,1])rounded(x,floor+1.15,z+end*.91,1.64,1.43,.081,felt,.025);
    rounded(x+back*.65,floor+1.02,z,.12,1.38,1.70,felt,.025);
    kit.block(x,top-.24,z,1.45,.40,1.68,0x9c9a7d);
    // Small listening screen faces the chair on the room side.
    kit.block(x+back*.31,top+.28,z-.27,.074,.43,.61,ink);
    kit.block(x+back*.266,top+.28,z-.27,.019,.35,.52,0x80aaa5);
    headphones(x-front*.08,top,z+.39);
    kit.block(x+front*.23,top+.034,z-.17,.24,.069,.22,ink);
    for(const dz of [-.05,.05])kit.drum(x+front*.23,top+.076,z-.17+dz,.040,.016,.040,ochre);
    kit.block(x+front*.14,top+.01,z+.14,.29,.02,.18,paper);
    label(x,top+.042,z-.67,.48,.19,s.id,true);
    chair(x+front*1.42,z,back<0?Math.PI/2:-Math.PI/2);
  }

  // Instructor desk, with the teacher looking north toward the teaching wall.
  table(recordingDesk.x,recordingDesk.z,3.48,1.10);
  chair(recordingDesk.x,recordingDesk.z+1,0);
  workbook(recordingDesk.x+.37,recordingDesk.z,'Lesson plan',teal);
  kit.block(recordingDesk.x-.92,top+.02,recordingDesk.z-.17,.42,.04,.27,steel);
  kit.block(recordingDesk.x-.92,top+.29,recordingDesk.z-.27,.64,.44,.060,ink);
  kit.block(recordingDesk.x-.92,top+.29,recordingDesk.z-.23,.55,.35,.02,0x89b7ac);
  kit.drum(recordingDesk.x+1.10,top+.11,recordingDesk.z-.20,.042,.23,.042,steel);
  kit.block(recordingDesk.x+1.10,top+.25,recordingDesk.z-.05,.04,.04,.35,steel);
  kit.block(recordingDesk.x+1.10,top+.24,recordingDesk.z+.10,.21,.07,.15,ink);

  const boardX=0,boardZ=north+.15;
  kit.block(boardX,1.65,boardZ,7.85,1.35,.10,oak);
  print(0,1.65,boardZ+.054,7.68,1.20,c=>{
    c.fillStyle='#284f43';c.fillRect(0,0,768,384);c.fillStyle='#e6d89e';c.font='bold 33px sans-serif';c.fillText('ASKING FOR DIRECTIONS',24,47);
    c.fillStyle='#f0e9c9';c.font='29px sans-serif';c.fillText('Excuse me, where is the library?',24,100);
    c.fillText('Turn left.  Go straight.  It is next to the park.',24,145);
    c.strokeStyle='#a8c5a0';c.lineWidth=5;
    for(let i=0;i<4;i++)c.strokeRect(29+i*167,204,126,102);
    c.font='23px sans-serif';for(const [i,t]of ['School','Park','Library','Station'].entries())c.fillText(t,37+i*167,263,110);
  });
  kit.block(0,.944,boardZ+.075,7.8,.055,.19,oak);
  label(0,2.43,boardZ+.02,7.4,.30,'ENGLISH LAB');
  for(const [x,title]of [[-5.3,'PRONUNCIATION'],[5.3,'ENGLISH AROUND THE WORLD']] as const){
    kit.block(x,1.65,boardZ,.12+2.25,1.70,.09,oak);
    print(x,1.65,boardZ+.053,2.22,1.57,c=>{
      c.fillStyle='#efe5c8';c.fillRect(0,0,768,384);c.fillStyle='#35584c';c.font='bold 34px sans-serif';c.fillText(title,24,42,716);
      if(x<0){for(const [i,t]of ['i:   see','I    sit','ae   cat','Repeat. Listen. Speak.'].entries()){c.font='43px sans-serif';c.fillText(t,51,111+i*72,660);}}
      else{c.fillStyle='#7aada5';for(let i=0;i<6;i++){c.beginPath();c.ellipse(98+i*108,147+(i%2)*56,55,35,i*.2,0,7);c.fill();}c.fillStyle='#35584c';c.font='33px sans-serif';c.fillText('People · Places · Cultures',40,329,690);}
    });
  }
  function cabinet(x:number,z:number,w:number,d:number,front:1|-1){
    const y=floor+.86;
    kit.block(x,floor+.41,z,w-.05,.82,d-.04,0x9b9f86);
    rounded(x,y,z,w,.07,d,timber,.025);soft(x,z,w+.2,d+.2);
    const n=Math.ceil(w/.95),dw=w/n;
    for(let i=0;i<n;i++){
      const a=x+(i-(n-1)/2)*dw;
      kit.block(a,floor+.45,z+front*(d/2-.024),dw-.025,.69,.04,0xb6b392);
      kit.block(a,floor+.67,z+front*(d/2+.004),.12,.027,.025,ink);
    }
    return y+.035;
  }
  const storageY=cabinet(shelf.x,shelf.z,3.36,1.2,1);
  for(const dx of [-1,-.5,0,.5,1])headphones(shelf.x+dx,storageY,shelf.z);
  for(const p of languageRearStorage){
    const y=cabinet(p.x,p.z,p.w,p.d,-1);
    for(let j=0;j<6;j++){const x=p.x-2.52+j*.46;kit.block(x,y+.071,p.z,.39,.14,.38,[ochre,teal,0xbb8f70][j%3]);}
    label(p.x-1.35,y+.149,p.z,2.3,.27,'Vocabulary cards',true);
    kit.block(p.x+1.77,y+.035,p.z,1.42,.07,.55,steel);
    kit.block(p.x+1.77,y+.078,p.z,1.29,.024,.48,paper);
    label(p.x+1.77,y+.094,p.z,1.18,.30,'Worksheets',true);
  }
  kit.drum(globe.x,floor+.11,globe.z,.80,.22,.80,oak);
  kit.drum(globe.x,floor+.44,globe.z,.10,.57,.10,steel);
  kit.globe(globe.x,floor+.89,globe.z,.76,.76,.76,0x719caa);
  for(const dx of [-.19,.18])kit.leaf(globe.x+dx,floor+.96,globe.z+.30,.28,.32,.07,0xc4be88,dx);

  for(const [index,p]of conversationPods.entries()){
    table(p.x,p.z,3.10,1.35);
    rounded(p.x,floor+1.04,6.62,3.90,1.46,.12,felt,.025);
    label(p.x,floor+1.56,6.691,2.52,.35,index?'ASK FOR DIRECTIONS':'AT THE SHOP');
    if(index===0){
      kit.block(p.x-.81,top+.10,p.z,.89,.20,.61,0xad8950);
      for(let j=0;j<5;j++)kit.globe(p.x-1.08+j*.14,top+.25,p.z+(j%2)*.15,.22,.23,.22,j%2?0xd6ae57:0xb75c3f);
      kit.block(p.x-.38,top+.31,p.z-.18,.17,.49,.20,paper);
      label(p.x-.38,top+.46,p.z-.072,.15,.11,'MILK');
      label(p.x+.77,top+.05,p.z-.14,.91,.54,'How much is it?',true);
      kit.block(p.x+.68,top+.05,p.z+.38,.94,.10,.29,ink);
      for(let j=0;j<4;j++)kit.drum(p.x+.39+j*.17,top+.12,p.z+.38,.12,.026,.12,ochre);
    }else{
      print(p.x,top+.012,p.z,2.65,1.03,c=>{
        c.fillStyle='#ccd0a9';c.fillRect(0,0,768,384);c.strokeStyle='#e9e2ce';c.lineWidth=33;
        for(const x of [190,530]){c.beginPath();c.moveTo(x,0);c.lineTo(x,384);c.stroke();}
        c.beginPath();c.moveTo(0,180);c.lineTo(768,180);c.stroke();
        c.fillStyle='#718d64';c.fillRect(246,21,210,105);c.fillStyle='#b78b63';c.fillRect(28,224,108,108);
        c.fillStyle='#314f47';c.font='39px sans-serif';c.fillText('PARK',270,91);c.fillText('SCHOOL',232,281);c.fillText('LIBRARY',560,103);
      },true);
      for(const [dx,dz]of [[-.97,-.23],[.88,.19]])kit.block(p.x+dx,top+.12,p.z+dz,.25,.22,.26,ochre);
      kit.block(p.x+.41,top+.08,p.z+.14,.38,.14,.14,0xb95948);
    }
  }
  for(const c of conversationChairs)chair(c.x,c.z,c.yaw);

  // The seven flags share one texture atlas and face into the room from the north wall.
  const flagNames=['English','Français','Deutsch','Español','日本語','한국어','中文'];
  const flags=paintedMap(1792,160,c=>{
    function star(x:number,y:number,r:number,color:string,angle=-Math.PI/2){
      c.fillStyle=color;c.beginPath();for(let i=0;i<10;i++){const a=angle+i*Math.PI/5,rr=i%2?r*.40:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fill();
    }
    for(let i=0;i<7;i++){
      c.save();c.translate(i*256,0);c.fillStyle='#faf5e7';c.fillRect(0,0,256,160);
      if(i===0){
        c.fillStyle='#213e70';c.fillRect(0,0,256,160);
        for(const [width,color]of [[30,'#eee8d5'],[12,'#b4413c']] as const){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(0,0);c.lineTo(256,160);c.moveTo(256,0);c.lineTo(0,160);c.stroke();}
        c.fillStyle='#eee8d5';c.fillRect(102,0,52,160);c.fillRect(0,57,256,46);
        c.fillStyle='#b4413c';c.fillRect(112,0,32,160);c.fillRect(0,67,256,26);
      }else if(i===1){c.fillStyle='#355a83';c.fillRect(0,0,85,160);c.fillStyle='#b74b42';c.fillRect(171,0,85,160);}
      else if(i===2){for(const [j,col]of ['#263332','#a94c3c','#dec16b'].entries()){c.fillStyle=col;c.fillRect(0,j*160/3,256,160/3);}}
      else if(i===3){c.fillStyle='#b34a3a';c.fillRect(0,0,256,160);c.fillStyle='#e0c46a';c.fillRect(0,40,256,80);c.fillStyle='#ac6443';c.fillRect(63,62,27,44);}
      else if(i===4){c.fillStyle='#b44843';c.beginPath();c.arc(128,80,42,0,7);c.fill();}
      else if(i===5){
        c.fillStyle='#ba4d45';c.beginPath();c.arc(128,80,38,Math.PI,0);c.fill();c.fillStyle='#3f6390';c.beginPath();c.arc(128,80,38,0,Math.PI);c.fill();
        for(const [x,y]of [[44,27],[183,27],[44,118],[183,118]])for(let n=0;n<3;n++){c.fillStyle='#2a3434';c.fillRect(x,y+n*6,30,3);}
      }else{c.fillStyle='#b84838';c.fillRect(0,0,256,160);star(46,43,21,'#e4cc7d');for(const [x,y]of [[82,18],[96,40],[94,65],[77,82]])star(x,y,8,'#e4cc7d');}
      c.restore();
    }
  });
  const flagMaterial=new THREE.MeshBasicMaterial({map:flags,side:THREE.DoubleSide});
  kit.block(0,3.56,north+.16,11.88,.042,.045,steel);
  for(let i=0;i<7;i++){
    const x=(i-3)*1.63,g=new THREE.PlaneGeometry(1.29,.74,8,5),pos=g.attributes.position;
    for(let j=0;j<pos.count;j++)pos.setZ(j,Math.sin(pos.getX(j)*8+i)*.025*(.45-pos.getY(j)));
    const uv=g.attributes.uv;for(let j=0;j<uv.count;j++)uv.setX(j,(uv.getX(j)+i)/7);
    g.translate(x,3.16,north+.20);add(g,flagMaterial);
    label(x,2.68,north+.208,1.27,.18,flagNames[i]);
  }
  for(const [material,parts]of batches){
    const geometry=mergeGeometries(parts);parts.forEach(g=>g.dispose());
    if(!geometry)continue;
    const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=material!==contact&&material!==rug;mesh.receiveShadow=false;interior.add(mesh);
  }
  const equipment=kit.finish();for(const mesh of equipment.children)mesh.receiveShadow=false;
  interior.add(equipment);interior.visible=false;
  return {structure,interior};
}
