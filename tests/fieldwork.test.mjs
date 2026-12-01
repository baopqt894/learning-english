import test from 'node:test';
import assert from 'node:assert/strict';
import {freshFieldwork,canResumeWork,prepareWork,nextWorkTask,WORK_STATIONS,applyWork,workReady,reportWork,restoreFieldwork} from '../src/lib/fieldwork.ts';
import {freshProgress,restoreProgress,earnedXP} from '../src/lib/game.ts';
import {canWalkCampus,findCampusPath,campusFloorHeight} from '../src/lib/campus-map.ts';
function complete(kind){let state=freshFieldwork(),count=0;while(nextWorkTask(state,kind)){assert.ok(count++<30);const task=nextWorkTask(state,kind),station=WORK_STATIONS.find(s=>s.id===task.station);state=applyWork(state,kind,task.station,task.tool,station.approach,task.seconds);}return {state,count};}
test('every work station has a reachable collision-free approach',()=>{for(const s of WORK_STATIONS){assert.ok(canWalkCampus(s.approach.x,s.approach.z),s.id);assert.ok(findCampusPath({x:0,z:6},s.approach).length,s.id);}});
test('wrong tools, remote work and incomplete holds cannot modify objects',()=>{const s=freshFieldwork(),task=nextWorkTask(s,'garden'),station=WORK_STATIONS.find(p=>p.id===task.station);assert.equal(applyWork(s,'garden',task.station,'hands',station.approach,10),s);assert.equal(applyWork(s,'garden',task.station,task.tool,{x:0,z:0},10),s);assert.equal(applyWork(s,'garden',task.station,task.tool,station.approach,task.seconds-.01),s);assert.equal(applyWork(s,'garden','bed-2',task.tool,station.approach,10),s);});
test('garden consumes exactly three litres, requires a growing day and harvests three baskets',()=>{let f=freshFieldwork(),actions=[];while(nextWorkTask(f,'garden')){const t=nextWorkTask(f,'garden');actions.push(t.action);f=applyWork(f,'garden',t.station,t.tool,WORK_STATIONS.find(s=>s.id===t.station).approach,t.seconds);}assert.equal(actions.filter(a=>a==='water').length,3);assert.equal(actions.filter(a=>a==='fill').length,1);assert.ok(actions.indexOf('grow')>actions.lastIndexOf('water'));assert.ok(actions.indexOf('harvest')>actions.indexOf('grow'));assert.deepEqual(f.garden.beds,[5,5,5]);assert.equal(f.garden.water,0);assert.equal(f.garden.day,2);assert.ok(workReady(f,'garden'));});
test('duty requires three floor areas, three distinct folds and putting away carried books',()=>{const {state,count}=complete('duty');assert.equal(count,8);assert.equal(state.duty.swept,7);assert.equal(state.duty.folds,3);assert.equal(state.duty.books,2);assert.ok(workReady(state,'duty'));});
test('saved object state resumes and rewards cannot be duplicated by reports',()=>{let p={...freshProgress(),fieldwork:complete('garden').state};assert.equal(reportWork(freshProgress(),'garden','We have harvested three baskets of vegetables.' ).activities,undefined);assert.equal(reportWork(p,'garden','We have not harvested three baskets of vegetables.'),p);p=reportWork(p,'garden','We have harvested three baskets of vegetables.');assert.equal(earnedXP(p),80);assert.equal(reportWork(p,'garden','We have harvested three baskets of vegetables.'),p);assert.deepEqual(restoreProgress(JSON.stringify(p)).fieldwork,p.fieldwork);const bad=restoreFieldwork({garden:{beds:[99,5,5],reported:true},duty:{folds:99,swept:100,reported:true}});assert.equal(bad.garden.reported,false);assert.equal(bad.duty.reported,false);});
test('duty report requires actual finished work and replay cannot farm XP',()=>{const {state}=complete('duty');let p={...freshProgress(),fieldwork:state};assert.equal(reportWork(p,'duty','Everything is done.'),p);p=reportWork(p,'duty','We have cleaned the room, folded the blanket and put the books on the shelf.');assert.equal(p.fieldwork.duty.reported,true);assert.equal(earnedXP(p),80);const replay={...p,fieldwork:state};const again=reportWork(replay,'duty','We have cleaned the room, folded the blanket and put the books on the shelf.');assert.equal(again.activities.duty.attempts,2);assert.equal(earnedXP(again),80);assert.deepEqual(restoreProgress(JSON.stringify(again)).fieldwork,again.fieldwork);});

test('actors stand on the raised room floors and return to outdoor path height',()=>{assert.equal(campusFloorHeight({x:-27,z:-3}),.31);assert.equal(campusFloorHeight({x:-8,z:-22}),.31);assert.equal(campusFloorHeight({x:0,z:6}),.13);assert.equal(campusFloorHeight({x:-28,z:5.1}),.25);});

test('the report distinguishes three baskets from thirteen and folded blankets from unfolded ones', () => {
  const garden = {...freshProgress(), fieldwork:complete('garden').state};
  for (const words of ['We have 13 baskets of vegetables.', 'We never harvested three baskets of cabbage.']) {
    assert.equal(reportWork(garden, 'garden', words), garden);
  }
  assert.ok(reportWork(garden, 'garden', 'We picked three full baskets of cabbages.').fieldwork.garden.reported);
  const duty = {...freshProgress(), fieldwork:complete('duty').state};
  assert.equal(reportWork(duty,'duty','The room is clean, the blanket is unfolded and the books are on the shelf.'),duty);
  assert.ok(reportWork(duty,'duty','We tidied the room, folded the blankets and shelved the books.').fieldwork.duty.reported);
});

test('assignment preparation survives reload independently for each activity, including older saves', () => {
  const initial = freshFieldwork();
  for (const [kind,other] of [['garden','duty'],['duty','garden']]) {
    assert.equal(canResumeWork(initial,kind),false);
    const saved = restoreFieldwork(JSON.parse(JSON.stringify(prepareWork(initial,kind))));
    assert.equal(canResumeWork(saved,kind),true);
    assert.equal(canResumeWork(saved,other),false);
    const next = nextWorkTask(initial,kind);
    const station = WORK_STATIONS.find(s=>s.id===next.station);
    const legacy = applyWork(initial,kind,next.station,next.tool,station.approach,next.seconds);
    assert.equal(canResumeWork(restoreFieldwork(legacy),kind),true);
    assert.equal(canResumeWork(restoreFieldwork({[kind]:{prepared:'true'}}),kind),false);
  }
});
