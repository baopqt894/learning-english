import assert from 'node:assert/strict';
import test from 'node:test';
import {computerLab, computerDesks, computerStorage, computerWorld, examStations, nearbyExamStation} from '../src/lib/learning-room-layout.ts';
import {EXPLORATION_ZONES, canWalkCampus, canWalkSegment, findCampusPath} from '../src/lib/campus-map.ts';
import {attemptItems, computerAttempt, restoreComputerAttempt, computerExamRound, examAnswerMatches, restoreExamRecords} from '../src/lib/computer-exam.ts';
import {freshProgress,restoreProgress} from '../src/lib/game.ts';

test('all 32 desktop stations in the four-by-four grid are reachable from the classroom door', () => {
  const entrance={x:computerLab.x,z:computerLab.z+computerLab.d/2+1};
  assert.equal(nearbyExamStation(entrance),undefined);
  assert.equal(examStations.length,32);
  assert.equal(computerDesks.length,16);
  assert.equal(new Set(computerDesks.map(desk=>desk.x)).size,4);
  assert.equal(new Set(computerDesks.map(desk=>desk.z)).size,4);
  for(const x of [-5.19,0,5.19]) {
    assert.ok(canWalkSegment(computerWorld({x,z:-8.84}),computerWorld({x,z:8.90})), x);
  }
  assert.ok(nearbyExamStation(EXPLORATION_ZONES.find(z=>z.id==='computer')));
  for(const station of examStations) {
    const route=findCampusPath(entrance,station.approach);
    assert.deepEqual(route.at(-1),station.approach,station.id);
    assert.equal(nearbyExamStation(station.approach)?.id,station.id);
    route.forEach((p,i)=>assert.ok(canWalkSegment(i?route[i-1]:entrance,p),station.id));
  }
});
test('counters and equipment cabinets are solid and accessible from their working sides', () => {
  const entrance=computerWorld({x:0,z:computerLab.d/2+.75});
  const { print, maintenance, parts, peripherals } = computerStorage;
  for (const [counter, access] of [
    [print, computerWorld({x:print.x,z:print.z-print.d/2-.63})],
    [maintenance, computerWorld({x:maintenance.x,z:maintenance.z-maintenance.d/2-.63})],
    [parts, computerWorld({x:parts.x+parts.w/2+.63,z:parts.z})],
    [peripherals, computerWorld({x:peripherals.x-peripherals.w/2-.63,z:peripherals.z})],
  ]) {
    const footprint=computerWorld(counter);
    assert.equal(canWalkCampus(footprint.x,footprint.z),false);
    const route=findCampusPath(entrance,access);
    assert.deepEqual(route.at(-1),access);
    route.forEach((point,index)=>assert.ok(canWalkSegment(route[index-1]??entrance,point)));
  }
  for (const x of [-9.72,9.72]) {
    const from=computerWorld({x,z:-8.84}), to=computerWorld({x,z:8.90});
    const route=findCampusPath(from,to);
    assert.deepEqual(route.at(-1),to);
    route.forEach((point,index)=>assert.ok(canWalkSegment(route[index-1]??from,point)));
  }
});
test('English exams rotate reading, usage and written answers at each level',()=>{
  for(const tier of ['A1','A2','B1']){
    const items=computerExamRound(tier,[]);
    assert.equal(items.filter(q=>!q.options).length,2);
    assert.equal(new Set(items.map(q=>q.prompt)).size,6);
    const next=computerExamRound(tier,items.map(q=>q.prompt));
    assert.ok(next.filter(q=>items.some(last=>last.prompt===q.prompt)).length<=1);
    for(const item of items){
      assert.ok(!item.options || item.options.includes(item.answer));
      assert.ok(examAnswerMatches(item,' '+item.answer.toUpperCase()+' '));
      assert.equal(examAnswerMatches(item,''),false);
    }
  }
});
test('completed scores round-trip through account saves; invalid scores are discarded',()=>{
  const record={A1:{best:5,last:2},B1:{best:0,last:0}};
  assert.deepEqual(restoreProgress(JSON.stringify({...freshProgress(),computerExams:record})).computerExams,record);
  assert.equal(restoreExamRecords({A2:{best:9,last:1},B1:{best:1,last:2}}),undefined);
  assert.equal(restoreProgress(JSON.stringify(freshProgress())).computerExams,undefined);
});

test('an interrupted exam restores the same options and submitted answers; completed reviews survive reload',()=>{
  for (const tier of ['A1','A2','B1']) {
    const items=computerExamRound(tier,[]);
    const answers=items.map(q=>q.options?.at(-1) ?? 'my answer');
    for (const count of [0,2,6]) {
      const attempt=computerAttempt(tier,items,answers.slice(0,count));
      const saved=restoreProgress(JSON.stringify({...freshProgress(),computerAttempt:attempt}));
      assert.deepEqual(saved.computerAttempt,attempt);
      assert.deepEqual(attemptItems(saved.computerAttempt),items);
    }
    const attempt=computerAttempt(tier,items,answers);
    const index=items.findIndex(q=>q.options);
    const changed=structuredClone(attempt);
    changed.questions[index].options[0]='unknown';
    assert.equal(restoreComputerAttempt(changed),undefined);
    assert.equal(restoreComputerAttempt({...attempt,answers: [...answers,'extra']}),undefined);
    assert.equal(restoreComputerAttempt({...attempt,questions:[...attempt.questions.slice(1), null]}),undefined);
    assert.equal(restoreComputerAttempt({...attempt,tier:'invalid'}),undefined);
  }
});
