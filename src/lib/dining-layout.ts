/** Approved measured dining hall: wall centre lines 19 × 13 m, clear floor 18.8 × 12.8 m. */
export const DINING_HALL={x:-29,z:15,w:19,d:13,h:3.8,name:'NHÀ ĂN HỌC VIÊN',roof:0xac6744,kind:'dining'} as const;
export const DINING_FLOOR=.31;
export const DINING_REAR_HEIGHT=2.80;
export const DINING_TABLETOP={w:2.80,d:.90,h:.78};
export const DINING_CLEAR={w:18.8,d:12.8};
type Room = {x:number; z:number; w:number; d:number};
export function diningLayout(b:Room){
  const world=<T extends {x:number;z:number}>(p:T):T=>({...p,x:b.x+p.x,z:b.z+p.z});
  const tables=[-2.3,.7,3.7].flatMap(z=>[-6.9,-2.7,2.7,6.9].map(x=>world({x,z,w:2.8,d:1.95})));
  const seats=tables.flatMap(t=>[-1,1].flatMap(side=>[-.8,0,.8].map(dx=>({x:t.x+dx,z:t.z+side*.80,yaw:side<0?Math.PI:0}))));
  const stations={
    wash:world({x:-8.925,z:-4.95,w:.95,d:2.90,yaw:Math.PI/2}),
    trays:world({x:-5.975,z:-5.90,w:1.75,d:1,yaw:0}),
    counter:world({x:.10,z:-5.90,w:10.40,d:1,yaw:0}),
    fridge:world({x:6.10,z:-5.875,w:1.60,d:1.05,yaw:0}),
    water:world({x:8.95,z:-4.35,w:.90,d:1.40,yaw:-Math.PI/2}),
    returns:world({x:5.55,z:6.00,w:3.20,d:.80,yaw:Math.PI}),
    trolley:world({x:8.25,z:5.90,w:1.30,d:1,yaw:Math.PI}),
    clean:world({x:-5.80,z:6.00,w:4.20,d:.80,yaw:Math.PI}),
    utility:world({x:-8.90,z:6.00,w:1,d:.80,yaw:Math.PI}),
  };
  const approaches=[
    ...tables.flatMap(t=>[-1,1].map(side=>({x:t.x,z:t.z+side*1.50}))),
    ...[{x:-7.90,z:-4.95},{x:-5.975,z:-4.7},{x:.10,z:-4.7},{x:6.10,z:-4.7},{x:7.95,z:-4.35},
      {x:5.55,z:5.15},{x:8.85,z:4.95},{x:-5.8,z:5.15},{x:-8.9,z:5.15}].map(world),
  ];
  return {tables,seats,stations,approaches};
}
