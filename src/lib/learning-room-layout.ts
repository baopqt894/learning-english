// Dimensions and local fixture positions are in metres. All entrances face south (+z).
export const languageLab = {
  x:30.75,z:-2,w:31.5,d:21,h:3.6,name:'PHÒNG NGOẠI NGỮ',kind:'language' as const,roof:0x667c56,
};
export const LANGUAGE_FLOOR = .31;
export const LANGUAGE_REAR_HEIGHT = 3.37;
export const languageWorld = <T extends {x:number;z:number}>(item:T):T => ({
  ...item,x:languageLab.x+item.x,z:languageLab.z+item.z,
});
export const computerLab = {
  x: 31, z: -27.25, w: 20.8, d: 24.5, h: 3.6, name: 'PHÒNG TIN HỌC',
  kind: 'computer' as const, roof: 0x536f76,
};
export const COMPUTER_FLOOR = .31;
export const COMPUTER_DESKTOP = COMPUTER_FLOOR + .80;
export const COMPUTER_REAR_HEIGHT = 2.66;
export const COMPUTER_STATION_OFFSET = .86;
export const COMPUTER_SCREEN_WIDTH = .90;
export const COMPUTER_SCREEN_HEIGHT = .46;
export const computerWorld = <T extends {x: number; z: number}>(item: T): T => ({
  ...item, x: computerLab.x + item.x, z: computerLab.z + item.z,
});
export const labEntrance = (room:{x:number;z:number;d:number}) => ({x:room.x,z:room.z+room.d/2});
export const languageMeetingPoint = {x:languageLab.x,z:labEntrance(languageLab).z-3.2};
// Desks face the teaching wall (-z). Each approach is behind its own chair.
export const computerDesks = [-7.72, -3.19, 1.56, 6.33].flatMap(z =>
  [-7.44, -2.94, 2.94, 7.44].map(x => ({ x, z, w: 3.58, d: 1.46 })));
export const teacherDesk = { x: -6.10, z: -10.10, w: 3.66, d: 1.38 };
export const computerTeacherSeat = { x: teacherDesk.x, z: -11.22, w: .84, d: .84 };
export const computerStorage = {
  network: { x: 7.61, z: -11.70, w: 3.50, d: .90 },
  print: { x: -6.82, z: 11.55, w: 6.12, d: 1.20 },
  maintenance: { x: 6.88, z: 11.55, w: 6.72, d: 1.20 },
  parts: { x: -9.88, z: -5.02, w: .82, d: 1.66 },
  peripherals: { x: 9.88, z: 4.28, w: .82, d: 1.58 },
};
const computerSeats = computerDesks.flatMap(desk => [-COMPUTER_STATION_OFFSET, COMPUTER_STATION_OFFSET].map(dx => ({
  x: desk.x + dx, z: desk.z + 1.08, w: .84, d: .84,
})));
export const examStations = computerSeats.map((chair, i) => ({
  id: 'PC-' + String(i + 1).padStart(2, '0'),
  ...computerWorld({ x: chair.x, z: computerDesks[Math.floor(i / 2)].z }),
  chair: computerWorld(chair),
  approach: computerWorld({ x: chair.x, z: chair.z + .94 }),
}));
export const computerObstacles = [
  ...computerDesks, ...computerSeats, teacherDesk, computerTeacherSeat, ...Object.values(computerStorage),
].map(computerWorld);
export type ExamStation = typeof examStations[number];
export function nearbyExamStation(point: {x: number; z: number}) {
  if (Math.abs(point.x - computerLab.x) > computerLab.w / 2 || Math.abs(point.z - computerLab.z) > computerLab.d / 2) return;
  let nearest: ExamStation | undefined;
  let best = 1.12;
  for (const station of examStations) {
    const distance = Math.hypot(point.x - station.approach.x, point.z - station.approach.z);
    if (distance < best) { best = distance; nearest = station; }
  }
  return nearest;
}

export const boothX=-languageLab.w/2+2.1;
export const listeningBooths=[-6.6,-4.15,-1.7,1.7,4.15,6.6];
export const listeningStations = [-1,1].flatMap(wall => listeningBooths.map((z,index) => {
  const x = wall * -boothX;
  return {id:(wall<0?'A':'B')+(index+1), wall, x, z, worldX:languageLab.x+x, worldZ:languageLab.z+z,
    approach:{x:languageLab.x+x-wall*2.58, z:languageLab.z+z}};
}));
export function nearbyListeningStation(point:{x:number;z:number}) {
  return listeningStations.find(s=>Math.hypot(point.x-s.approach.x,point.z-s.approach.z)<1.12);
}
export const languageTables = [-5.1,-.8,3.5].flatMap(z =>
  [-8.2,-3.65,3.65,8.2].map(x=>({x,z,w:3.29,d:1.60})));
export const languageChairs = languageTables.flatMap(table =>
  [-1,1].flatMap(end=>[-.83,.83].map(dx=>({
    x:table.x+dx,z:table.z+end*1.15,w:.60,d:.54,yaw:end<0?Math.PI:0,
  }))));
export const conversationPods=[{x:-7.55,z:7.50},{x:7.55,z:7.50}];
export const conversationChairs=conversationPods.flatMap(pod=>[-1,1].map(side=>({
  x:pod.x+side*1.98,z:pod.z,w:.54,d:.60,yaw:side*Math.PI/2,
})));
export const languageRearStorage=[-8.52,8.52].map(x=>({x,z:9.95,w:6.90,d:.90}));
export const shelf={x:8.8,z:-languageLab.d/2+1.0};
export const globe={x:4.5,z:-languageLab.d/2+1.24};
export const recordingDesk={x:-7.7,z:-languageLab.d/2+.85};
export const languageFurniture=[
  ...listeningStations.map(s=>({x:s.x-s.wall*.6,z:s.z,w:2.85,d:1.96})),
  ...listeningStations.map(s=>({x:s.x-s.wall*1.42,z:s.z,w:.54,d:.60})),
  ...languageTables,...languageChairs,
  ...conversationPods.map(p=>({...p,w:3.10,d:1.35})),...conversationChairs,
  ...conversationPods.map(p=>({x:p.x,z:6.62,w:3.90,d:.12})),
  ...[-1,1].map(side=>({x:side*14.99,z:0,w:1.12,d:15.06})),
  ...languageRearStorage,
  {...shelf,w:3.36,d:1.2},
  {...globe,w:.94,d:1.02}, {...recordingDesk,w:3.48,d:1.10},
  {x:recordingDesk.x,z:recordingDesk.z+1,w:.60,d:.54},
];
