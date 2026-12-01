/** Approved optics laboratory. Metres; north is negative z, entrance is south. */
export const LIGHT_LAB={kind:'light-lab',x:143,z:1,w:50,d:30,h:6.1,roof:0x517778,name:'Nhà thực hành ánh sáng',english:'Light lab',title:'Follow the light signals',color:'#72a6a4',icon:'target'} as const;
export const LIGHT_FLOOR=.31, LIGHT_REAR_HEIGHT=3.4;
export const LIGHT_CLEAR={w:49.8,d:29.8};
export const lightWorld=<T extends {x:number;z:number}>(p:T):T=>({...p,x:LIGHT_LAB.x+p.x,z:LIGHT_LAB.z+p.z});
export const LIGHT_BENCHES=[-6.5,-2,2.5,7].flatMap((z,row)=>[-13.1,-4.7,4.7,13.1].map((x,col)=>({id:`optics-${row}-${col}`,x,z,w:6.2,d:2.1,role:['shadow','lens','prism','mirror'][col],row,col,yaw:0})));
export const LIGHT_SUPPORT=[
  ...[-7.5,-2.5,2.5,7.5].flatMap((z,i)=>[
    {id:`dark-booth-${i}`,x:-21.95,z,w:5.9,d:3.8,role:'booth',yaw:Math.PI/2},
    {id:`instrument-cabinet-${i}`,x:20,z,w:2,d:3.8,role:'instruments',yaw:0},
  ]),
  {id:'teacher',x:0,z:-11.25,w:12,d:1.4,role:'teacher',yaw:0},
  {id:'rear-tools',x:0,z:-14.3,w:12,d:1.2,role:'tools',yaw:0},
  ...[-1,1].flatMap(side=>[
    {id:`rear-experiment-${side}`,x:side*16.5,z:-12.9,w:10,d:3.2,role:side<0?'shadow-demo':'prism-demo',yaw:0},
    {id:`staging-${side}`,x:side*11,z:10.8,w:12,d:1,role:'staging',yaw:0},
    {id:`entry-cabinet-${side}`,x:side*9.3,z:14.3,w:10,d:1.2,role:'returns',yaw:Math.PI},
    {id:`corner-storage-${side}`,x:side*20.5,z:13.9,w:8.8,d:2,role:'protective-storage',yaw:Math.PI},
  ]),
  {id:'east-counter',x:24.35,z:0,w:1.1,d:18,role:'east-counter',yaw:-Math.PI/2},
];
export const LIGHT_CARTS=[-1,1].map(side=>({x:side*3.7,z:10.8,w:.9,d:.8}));
export const LIGHT_INTERACTIONS=[
  {name:'Optical bench' as const,x:-16.5,z:-12.9,w:10,d:3.2,side:-1,approach:{x:-16.5,z:-9.8}},
  {name:'Prism table' as const,x:16.5,z:-12.9,w:10,d:3.2,side:1,approach:{x:16.5,z:-9.8}},
];
// Booths have real partitions; their open floor remains navigable through the east opening.
export const LIGHT_BOOTH_PARTITIONS=LIGHT_SUPPORT.filter(s=>s.role==='booth').flatMap(s=>[
  {x:s.x-s.w/2+.08,z:s.z,w:.16,d:s.d},
  ...[-1,1].map(side=>({x:s.x,z:s.z+side*(s.d/2-.08),w:s.w,d:.16})),
  {x:s.x-.9,z:s.z,w:2.6,d:1.3},
]);
export const LIGHT_OBSTACLES=[...LIGHT_BENCHES,...LIGHT_SUPPORT.filter(s=>s.role!=='booth'&&s.role!=='shadow-demo'&&s.role!=='prism-demo'),...LIGHT_BOOTH_PARTITIONS,...[-8.6,8.6].map(x=>({x,z:-13.8,w:.85,d:.85}))].map(lightWorld);
export const LIGHT_APPROACHES=[
  ...LIGHT_BENCHES.flatMap(s=>[-1,1].flatMap(side=>[-1.6,1.6].map(dx=>({x:s.x+dx,z:s.z+side*1.70})))),
  ...LIGHT_SUPPORT.filter(s=>s.role==='booth').map(s=>({x:s.x+1.65,z:s.z})),
  ...LIGHT_SUPPORT.filter(s=>s.role!=='booth').map(s=>s.role==='east-counter'?{x:s.x-1.55,z:s.z}:s.role==='instruments'?{x:s.x-2,z:s.z}:s.yaw===Math.PI?{x:s.x,z:s.z-s.d/2-1}:{x:s.x,z:s.z+s.d/2+1}),
  ...LIGHT_INTERACTIONS.map(s=>s.approach),
].map(lightWorld);
