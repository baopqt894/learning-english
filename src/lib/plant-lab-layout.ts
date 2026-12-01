/** Approved plant-science greenhouse. Metres, north negative z, entrance south. */
export const PLANT_LAB={kind:'plant-lab',x:138,z:40,w:50,d:29,h:5.1,roof:0x607f53,name:'Nhà thực hành cây trồng',english:'Plant science lab',title:'Keep a plant diary',color:'#9bae78',icon:'sprout'} as const;
export const PLANT_FLOOR=.31,PLANT_REAR_HEIGHT=3.35;
export const PLANT_CLEAR={w:49.8,d:28.8};
export const plantWorld=<T extends {x:number;z:number}>(p:T):T=>({...p,x:PLANT_LAB.x+p.x,z:PLANT_LAB.z+p.z});
export const PLANT_TABLES=[-6.3,-1.9,2.5,6.9].flatMap((z,row)=>[-13.2,-4.8,4.8,13.2].map((x,col)=>({id:`growing-${row}-${col}`,x,z,w:6.4,d:2.2,role:['lettuce','seedlings','herbs','climbers'][col],row,col,yaw:0})));
export const PLANT_SUPPORT=[
  ...[-1,1].flatMap(side=>[
    {id:`wall-counter-${side}`,x:side*24.35,z:0,w:1.1,d:18,role:side<0?'watering':'equipment',yaw:-side*Math.PI/2},
    ...[-7.5,-2.5,2.5,7.5].map((z,i)=>({id:`side-island-${side}-${i}`,x:side*20.5,z,w:2.4,d:3.8,role:side<0?['germination','cuttings','transplant','acclimatise'][i]:['potting','measure','soil-tests','observe'][i],yaw:0})),
    {id:`demonstration-${side}`,x:side*16.7,z:-12.95,w:8.8,d:2.7,role:side<0?'nursery-demo':'growth-demo',yaw:0},
    {id:`staging-${side}`,x:side*11,z:10.5,w:12,d:1.1,role:side<0?'checkout':'records',yaw:0},
    {id:`entry-counter-${side}`,x:side*9.4,z:13.8,w:10.4,d:1.2,role:side<0?'wash':'mixing',yaw:Math.PI},
    {id:`corner-storage-${side}`,x:side*20.2,z:13.4,w:7.8,d:2,role:side<0?'ppe':'stock',yaw:Math.PI},
  ]),
  {id:'teacher',x:0,z:-10.95,w:12,d:1.5,role:'teacher',yaw:0},
  {id:'rear-counter',x:0,z:-13.85,w:12,d:1.1,role:'rear',yaw:0},
];
export const PLANT_CARTS=[-1,1].map(side=>({x:side*3.7,z:10.5,w:.9,d:.8}));
export const PLANT_INTERACTIONS=[
  {name:'Seed nursery' as const,x:-16.7,z:-12.95,w:8.8,d:2.7,side:-1,approach:{x:-16.7,z:-10.0}},
  {name:'Growth bench' as const,x:16.7,z:-12.95,w:8.8,d:2.7,side:1,approach:{x:16.7,z:-10.0}},
];
export const PLANT_OBSTACLES=[...PLANT_TABLES,...PLANT_SUPPORT.filter(s=>s.role!=='nursery-demo'&&s.role!=='growth-demo'),...[-22.7,22.7].map(x=>({x,z:-12.7,w:1.1,d:1.1}))].map(plantWorld);
export const PLANT_APPROACHES=[
  ...PLANT_TABLES.flatMap(s=>[-1.7,1.7].flatMap(dx=>[-1.8,1.8].map(dz=>({x:s.x+dx,z:s.z+dz})))),
  ...PLANT_SUPPORT.map(s=>s.role==='watering'||s.role==='equipment'?{x:s.x-Math.sign(s.x)*1.6,z:s.z}:s.id.startsWith('side-island')?{x:s.x-Math.sign(s.x)*2.2,z:s.z}:s.yaw===Math.PI?{x:s.x,z:s.z-s.d/2-1}:{x:s.x,z:s.z+s.d/2+1}),
  ...PLANT_INTERACTIONS.map(s=>s.approach),
].map(plantWorld);
