/** Approved library plan. Metres; south (+z) is the entrance. Outer wall faces define w/d. */
export const LIBRARY = {x:-9,z:-5.5,w:7.5,d:5.5,h:3.5,roof:0xb96442,name:'THƯ VIỆN',kind:'library'} as const;
export const LIBRARY_WALL = .20;
export const LIBRARY_FLOOR = .31;
export const LIBRARY_DOOR = 1.20;
export const LIBRARY_CLEAR = {w:7.1,d:5.1};
export const libraryWorld = <T extends {x:number;z:number}>(p:T):T=>({...p,x:LIBRARY.x+p.x,z:LIBRARY.z+p.z});
export const LIBRARY_SHELVES = [
  ...[-2.25,0,2.25].map(x=>({x,z:-2.30,w:2.10,d:.50,yaw:0,length:2.10,depth:.50})),
  ...[-1,1].map(side=>({x:side*3.325,z:-.15,w:.45,d:2.80,yaw:-side*Math.PI/2,length:2.80,depth:.45})),
];
export const LIBRARY_TABLES = [-1.5,1.5].map(x=>({x,z:-.15,w:1.40,d:.90}));
export const LIBRARY_CHAIRS = LIBRARY_TABLES.flatMap(t=>[-1,1].flatMap(side=>[-.36,.36].map(dx=>({
  x:t.x+dx,z:t.z+side*.85,w:.46,d:.48,yaw:side<0?Math.PI:0,
}))));
// Local +z is the usable front. A half turn makes both fronts face north into the room.
export const LIBRARY_CABINETS = [-2.26,2.26].map((x,i)=>({x,z:2.22,w:2.15,d:.60,yaw:Math.PI,role:i?'catalogue':'returns'}));
export const LIBRARY_FURNITURE = [...LIBRARY_SHELVES,...LIBRARY_TABLES,...LIBRARY_CHAIRS,...LIBRARY_CABINETS];
export const LIBRARY_WALLS = [
  {x:0,z:-2.65,w:7.5,d:.20},
  ...[-1,1].map(side=>({x:side*3.65,z:0,w:.20,d:5.5})),
  ...[-1,1].map(side=>({x:side*(LIBRARY.w/4+LIBRARY_DOOR/4),z:2.65,w:(LIBRARY.w-LIBRARY_DOOR)/2,d:.20})),
];
export const LIBRARY_OBSTACLES = [...LIBRARY_FURNITURE,...LIBRARY_WALLS].map(libraryWorld);
export const LIBRARY_ENTRANCE = libraryWorld({x:0,z:3.5});
export const LIBRARY_APPROACHES = [
  ...[-1.5,1.5].flatMap(x=>[-1.65,1.38].map(z=>libraryWorld({x,z}))),
  ...[-2.26,2.26].map(x=>libraryWorld({x,z:1.40})),
  libraryWorld({x:0,z:-1.65}),
  ...[-1,1].map(side=>libraryWorld({x:side*2.60,z:-.15})),
];
export function inLibrary(p:{x:number;z:number}) {
  return Math.abs(p.x-LIBRARY.x)<LIBRARY.w/2 && Math.abs(p.z-LIBRARY.z)<LIBRARY.d/2;
}
