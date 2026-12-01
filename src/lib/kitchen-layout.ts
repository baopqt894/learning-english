/** Approved teaching kitchen, metres; positive z is the south entrance. */
export const KITCHEN={kind:'kitchen',x:137,z:-38,w:48,d:29,h:5.2,roof:0xa55e41,name:'Bếp thực hành',english:'Teaching kitchen',title:'Prepare a class lunch',color:'#c79264',icon:'food'} as const;
export const KITCHEN_FLOOR=.31, KITCHEN_REAR_HEIGHT=3.15;
export const KITCHEN_CLEAR={w:47.8,d:28.8};
export const kitchenWorld=<T extends {x:number;z:number}>(p:T):T=>({...p,x:KITCHEN.x+p.x,z:KITCHEN.z+p.z});
export const KITCHEN_ISLANDS=[-6.5,-2,2.5,7].flatMap((z,row)=>[-17.75,-10.85,-3.95,3.95,10.85,17.75].map((x,col)=>({id:`island-${row}-${col}`,x,z,w:5.4,d:2.2,role:'practice',yaw:0})));
export const KITCHEN_SUPPORT=[
  {id:'teacher',x:0,z:-11.2,w:10,d:1.2,role:'teacher',yaw:0},
  {id:'rear-tools',x:0,z:-13.85,w:10,d:1.1,role:'tools',yaw:0},
  ...[-21,-18,-15].map(x=>({id:`cold-${x}`,x,z:-13.85,w:2.4,d:1.1,role:'cold',yaw:0})),
  ...[15,18,21].map(x=>({id:`oven-${x}`,x,z:-13.85,w:2.4,d:1.1,role:'oven',yaw:0})),
  ...[-1,1].flatMap(side=>[
    {id:`dry-${side}`,x:side*9.3,z:-13.85,w:5,d:1.1,role:'dry',yaw:0},
    {id:`side-${side}`,x:side*23.45,z:-2.2,w:.9,d:20.4,role:'side',yaw:-side*Math.PI/2},
    {id:`staging-${side}`,x:side*11,z:10.5,w:10.5,d:1.2,role:'staging',yaw:0},
    {id:`wash-${side}`,x:side*10,z:13.75,w:12,d:1.3,role:side<0?'handwash':'dishwash',yaw:Math.PI},
    {id:`storage-${side}`,x:side*20.4,z:13.75,w:6,d:1.3,role:side<0?'aprons':'draining',yaw:Math.PI},
  ]),
];
export const KITCHEN_CARTS=[-1,1].map(side=>({x:side*4.85,z:10.5,w:.9,d:.8}));
export const KITCHEN_INTERACTIONS=[
  {name:'Bread oven' as const,x:15,z:-13.85,w:2.4,d:1.1,side:-1,approach:{x:15,z:-11.5}},
  {name:'Soup station' as const,x:0,z:-11.2,w:10,d:1.2,side:1,approach:{x:0,z:-9.2}},
];
export const KITCHEN_OBSTACLES=[...KITCHEN_ISLANDS,...KITCHEN_SUPPORT.filter(f=>f.id!=='teacher'&&f.id!=='oven-15')].map(kitchenWorld);
export const KITCHEN_APPROACHES=[
  ...KITCHEN_ISLANDS.flatMap(t=>[-1,1].flatMap(side=>[-1.5,1.5].map(dx=>({x:t.x+dx,z:t.z+side*1.75})))),
  ...KITCHEN_SUPPORT.map(f=>f.role==='side'?{x:f.x+Math.sin(f.yaw)*1.3,z:f.z}:f.yaw===Math.PI?{x:f.x,z:f.z-f.d/2-1.0}:{x:f.x,z:f.z+f.d/2+1.0}),
  ...KITCHEN_INTERACTIONS.map(s=>s.approach),
].map(kitchenWorld);
