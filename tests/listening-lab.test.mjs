import test from 'node:test';
import assert from 'node:assert/strict';
import {freshProgress,restoreProgress} from '../src/lib/game.ts';
import {existsSync} from 'node:fs';
import {listeningBank,listeningRound,wordScore,roundScore,restoreListeningDraft,restoreLabRecords} from '../src/lib/listening-lab.ts';
import {listeningStations,nearbyListeningStation,languageMeetingPoint,languageTables,languageChairs,conversationPods,languageWorld} from '../src/lib/learning-room-layout.ts';
import {canWalkSegment,findCampusPath} from '../src/lib/campus-map.ts';
test('all headset desks have a route in both directions from the language classroom door',()=>{
  assert.equal(listeningStations.length,12);
  for(const s of listeningStations){
    for(const [from,to] of [[languageMeetingPoint,s.approach],[s.approach,languageMeetingPoint]]){
      const path=findCampusPath(from,to);
      assert.deepEqual(path.at(-1),to,s.id);
      path.forEach((p,i)=>assert.ok(canWalkSegment(path[i-1]??from,p),s.id));
    }
    assert.equal(nearbyListeningStation(s.approach)?.id,s.id);
  }
  assert.equal(nearbyListeningStation(languageMeetingPoint),undefined);
});
test('the approved 48 group seats and both conversation stations connect to the entrance',()=>{
  assert.equal(languageTables.length,12);
  assert.equal(languageChairs.length,48);
  const from=languageWorld({x:0,z:11.25});
  const stops=languageTables.flatMap(table=>[-1,1].flatMap(side=>[-1,1].map(end=>
    languageWorld({x:table.x+side*(table.w/2+.65),z:table.z+end*1.15}))));
  stops.push(...conversationPods.map(p=>languageWorld({x:p.x,z:8.83})));
  for(const to of stops){
    const path=findCampusPath(from,to);
    assert.deepEqual(path.at(-1),to);
    path.forEach((point,index)=>assert.ok(canWalkSegment(path[index-1]??from,point)));
  }
});
test('each tier rotates four different recordings per visit and can restore a finished attempt',()=>{
  for(const tier of ['A1','A2','B1']){
    const bank=listeningBank.filter(q=>q.tier===tier);
    assert.equal(new Set(bank.map(q=>q.line)).size,12);
    bank.forEach(q=>assert.ok(existsSync(new URL('../public/mission-audio/'+q.id+'.mp3',import.meta.url))));
    const round=listeningRound(tier,[]),ids=round.map(q=>q.id);
    assert.equal(new Set(ids).size,4);
    assert.ok(listeningRound(tier,ids).every(q=>!ids.includes(q.id)));
    const replies=round.map(q=>({id:q.id,text:q.line,mode:'mic'}));
    const record={tier,replies,best:100};
    assert.equal(roundScore(replies),100);
    assert.deepEqual(restoreLabRecords({[tier]:record}),{[tier]:record});
    assert.equal(restoreLabRecords({[tier]:{...record,replies:Array(4).fill(replies[0])}}),undefined);
  }
  assert.equal(wordScore("It's sunny today.","it is sunny today"),100);
  assert.equal(wordScore('Open the blue book','open the book'),75);
  assert.equal(wordScore('Open the blue book',''),0);
});

test('account saves restore the listening checkpoint without scoring an unfinished test',()=>{
  const items=listeningRound('A2',[]), ids=items.map(q=>q.id);
  const answered=(i,mode)=>({id:ids[i],text:items[i].line,mode});
  const draft={tier:'A2',ids,replies:[answered(0,'mic')],pending:answered(1,'typed')};
  const restore=value=>restoreProgress(JSON.stringify({...freshProgress(),name:'Mai',listeningDraft:value}));
  const progress=restore(draft);
  assert.deepEqual(progress.listeningDraft,draft);
  assert.equal(progress.listeningLab,undefined);
  assert.equal(restore(undefined).listeningDraft,undefined);
  for(const invalid of [
    {...draft,tier:'A1'}, {...draft,ids:[ids[0],ids[0],...ids.slice(2)]},
    {...draft,replies:[answered(1,'mic')]}, {...draft,pending:answered(3,'typed')},
    {...draft,pending:{...answered(1,'mic'),text:'   '}},
    {...draft,replies:ids.map((_,i)=>answered(i,'typed'))},
  ]) {
    assert.equal(restoreListeningDraft(invalid),undefined);
    assert.equal(restore(invalid).name,'Mai');
  }
});

test('spoken numbers and measured lengths keep their meaning across transcript formatting', () => {
  assert.equal(wordScore('Yesterday the shoot was four centimetres tall. Today it is seven.', 'Yesterday the shoot was 4 cm tall. Today it is 7.'),100);
  assert.equal(wordScore('By noon it held five millimetres of rain.', 'By noon it held 5 millimeters of rain.'),100);
  assert.equal(wordScore('Clap twenty-five times.', 'Clap 25 times.'),100);
  for (const different of ['15 cm','-5 cm','0.5 cm','5 mm']) {
    assert.ok(wordScore('five centimetres',different)<100);
  }
});
