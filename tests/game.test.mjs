import test from "node:test";
import assert from "node:assert/strict";
import {translate} from "../src/lib/student-support.ts";
import { collectReward, conversationDestination, conversationPrompt, encounterHistory, earnedXP, evaluateTurn, freshProgress, nextGoal, QUESTS, restoreProgress } from "../src/lib/game.ts";

test("all six missions are achievable with their authored hints, including the two-location final", () => {
  let progress = { ...freshProgress(), name: "An" };
  for (let index = 0; index < QUESTS.length; index++) {
    assert.equal(progress.active, index);
    for (const goal of QUESTS[index].goals) {
      const result = evaluateTurn(progress, goal.place, goal.hint);
      assert.equal(result.achieved, true, `${index + 1}: ${goal.id}`);
      progress = result.progress;
    }
    const after = collectReward(progress);
    assert.ok(after.completed.includes(index));
    assert.equal(collectReward(after), after, "repeated collection cannot grant extra XP");
    progress = restoreProgress(JSON.stringify(after));
  }
  assert.deepEqual(progress.completed, [0,1,2,3,4,5]);
  assert.equal(earnedXP(progress), 575);
  assert.equal(nextGoal(progress), undefined);
});

test("wrong location, short yes, out-of-order objectives and repeated lines do not advance", () => {
  let progress = freshProgress();
  assert.equal(evaluateTurn(progress, "library", "My name is An").achieved, false);
  assert.equal(evaluateTurn(progress, "courtyard", "What's your name?").achieved, false);
  assert.equal(evaluateTurn(progress, "courtyard", "Yes").achieved, false);
  assert.equal(collectReward(progress), progress);
  progress = evaluateTurn(progress, "courtyard", "My name is An").progress;
  assert.equal(evaluateTurn(progress, "courtyard", "My name is An").achieved, false);
  assert.deepEqual(progress.goals, ["intro"]);
});

test("confirmation must include the known return day or the correct order and total", () => {
  const book = { ...freshProgress(), active: 2, completed: [0,1], goals: ["book","period"] };
  assert.equal(evaluateTurn(book,"library","Yes").achieved,false);
  assert.equal(evaluateTurn(book,"library","I'll return it on Tuesday").achieved,false);
  assert.equal(evaluateTurn(book,"library","I'll bring it back on Monday").achieved,true);
  const food = { ...freshProgress(), active: 4, completed: [0,1,2,3], goals: ["price","order"] };
  assert.equal(evaluateTurn(food,"canteen","A sandwich and water, 30,000 dong total").achieved,false);
  assert.equal(evaluateTurn(food,"canteen","A sandwich and water, 25,000 dong in total").achieved,true);
});

test("orders over the budget are rejected without losing earlier progress", () => {
  const progress = { ...freshProgress(), active: 4, completed: [0,1,2,3], goals: ["price"] };
  const result = evaluateTurn(progress,"canteen","I'd like two sandwiches and water");
  assert.equal(result.achieved,false);
  assert.deepEqual(result.progress.goals,["price"]);
  assert.match(result.reply,/budget/);
});

test("corrupt and stale saves are normalized and conversation history stays bounded", () => {
  assert.deepEqual(restoreProgress("{broken"),freshProgress());
  assert.deepEqual(restoreProgress('{"version":99}'),freshProgress());
  const restored = restoreProgress(JSON.stringify({ ...freshProgress(), name: "A".repeat(60), active: 5, completed: [0,0,2,5], goals: ["directions","directions","invented"], messages: [null,{ role:"invalid", text:"hi", place:"library" }] }));
  assert.equal(restored.active,1);
  assert.equal(restored.name.length,30);
  assert.deepEqual(restored.completed,[0]);
  assert.deepEqual(restored.goals,["directions"]);
  assert.deepEqual(restored.messages,[]);
  let progress = freshProgress();
  for (let i=0;i<60;i++) progress = evaluateTurn(progress,"courtyard","Hello").progress;
  assert.equal(progress.messages.length,80);
});

test("Discovery Day includes joining the team and reporting back, without accepting negative intent", () => {
  const joining={...freshProgress(),goals:["intro","name"]};
  assert.equal(evaluateTurn(joining,"courtyard","I don't want to help").achieved,false);
  assert.equal(evaluateTurn(joining,"courtyard","I would like to help with Discovery Day.").achieved,true);
  const final={...freshProgress(),active:5,completed:[0,1,2,3,4],goals:["event-book","event-return","event-price","event-order","event-confirm"]};
  assert.equal(nextGoal(final).place,"courtyard");
  assert.equal(evaluateTurn(final,"canteen","The book is ready and we have a sandwich and water").achieved,false);
  assert.equal(evaluateTurn(final,"courtyard","The book and picnic water are not ready").achieved,false);
  assert.equal(evaluateTurn(final,"courtyard","The book is ready, and we have a sandwich and water.").finished,true);
});

test("asking for repetition or help teaches without granting progress", () => {
  const progress={...freshProgress(),active:1,completed:[0],goals:["directions"]};
  const repeated=evaluateTurn(progress,"courtyard","Could you repeat that, please?");
  assert.equal(repeated.achieved,false);
  assert.equal(repeated.support,true);
  assert.match(repeated.reply,/Turn left/);
  const helped=evaluateTurn(progress,"courtyard","I don't understand. Can you help?");
  assert.equal(helped.achieved,false);
  assert.equal(helped.support,true);
  assert.notEqual(helped.reply, nextGoal(progress).hint);
  assert.equal(evaluateTurn(progress, "courtyard", helped.reply).achieved, false);
  assert.deepEqual(helped.progress.goals,["directions"]);
});

test('account progress round-trips a walkable logout position and rejects obsolete or malformed coordinates',()=>{
  const progress={...freshProgress(),name:'Linh'};
  const restore=position=>restoreProgress(JSON.stringify({...progress,position}));
  const desk={x:.55,z:26,heading:-1.2};
  assert.deepEqual(restore(desk).position,desk);
  assert.deepEqual(restore({...desk,heading:'bad'}).position,{...desk,heading:0});
  for(const position of [undefined,{x:'1',z:2},{x:0,z:-11.5},{x:1e8,z:0}]){
    assert.equal(restore(position).position,undefined);
    assert.equal(restore(position).name,'Linh');
  }
});

function tryDialogue(id, input) {
  const active = QUESTS.findIndex(quest => quest.goals.some(goal => goal.id === id));
  const goals = QUESTS[active].goals;
  const index = goals.findIndex(goal => goal.id === id);
  return evaluateTurn({...freshProgress(), active, goals: goals.slice(0,index).map(goal => goal.id)}, goals[index].place, input);
}

test('Minh understands Vietnamese names and distinguishes requests for directions from requests for a clue', () => {
  for (const line of ['My name is Đạt.', 'I’m Ánh.', "I'm An.", 'Hi, you can call me Bảo.']) assert.equal(tryDialogue('intro',line).achieved,true,line);
  for (const line of ['I am an exchange student.', 'My name is not An.']) assert.equal(tryDialogue('intro',line).achieved,false,line);
  assert.equal(tryDialogue('name','What should I call you?').achieved,true);
  assert.equal(tryDialogue('name',"I don't know your name.").achieved,false);
  assert.equal(tryDialogue('directions','Can you help me find the library?').achieved,true);
  assert.equal(tryDialogue('directions','Can you help me find the library?').support,false);
  assert.equal(tryDialogue('directions','The library is far away.').achieved,false);
  assert.equal(tryDialogue('directions','Can you help me?').achieved,false);
  assert.equal(tryDialogue('confirm-direction',"I won't turn left.").achieved,false);
  assert.equal(tryDialogue('confirm-direction',"I'll turn left, not right.").achieved,true);
});

test('the library and picnic require the requested day, items and exact total', () => {
  for (const id of ['return','return-alt','event-return']) {
    assert.equal(tryDialogue(id,"I can't bring it back on Monday.").achieved,false);
    assert.equal(tryDialogue(id,"I'll bring it back next Monday.").achieved,true);
  }
  for (const id of ['order','event-order']) {
    assert.equal(tryDialogue(id,'Can I have a sandwich without water?').achieved,false);
    assert.equal(tryDialogue(id,'May I have a sandwich and a bottle of water, please?').achieved,true);
  }
  for (const id of ['confirm-order','event-confirm']) {
    for (const amount of ['125,000','250,000','25,000,000','one hundred twenty-five thousand']) {
      assert.equal(tryDialogue(id,'A sandwich and water cost '+amount+' dong.').achieved,false,amount);
    }
    for (const amount of ['25,000','25000','25.000','twenty-five thousand']) {
      assert.equal(tryDialogue(id,'A sandwich and water cost '+amount+' dong.').achieved,true,amount);
    }
    assert.equal(tryDialogue(id,'A sandwich and water for 25,000 dong is not correct.').achieved,false);
  }
});

test('each same-place dialogue handoff asks at most one follow-up question', () => {
  for (const quest of QUESTS) for (const goal of quest.goals) {
    const { reply, achieved } = tryDialogue(goal.id,goal.hint);
    assert.ok(achieved,goal.id);
    assert.ok((reply.match(/\?/g) ?? []).length <= 1, reply);
  }
});

test('every conversation points to its current NPC through hand-in, then to the following mission', () => {
  let progress = freshProgress();
  for (const quest of QUESTS) {
    for (const goal of quest.goals) {
      assert.equal(conversationDestination(progress), goal.place);
      const other = goal.place === 'canteen' ? 'library' : 'canteen';
      const guidance = conversationPrompt(progress,other);
      assert.match(guidance, new RegExp({courtyard:'Minh',library:'Lan',canteen:'Hung'}[goal.place]));
      assert.notEqual(translate('vi',guidance),guidance);
      progress = evaluateTurn(progress,goal.place,goal.hint).progress;
    }
    assert.equal(conversationDestination(progress),quest.goals.at(-1).place);
    assert.match(conversationPrompt(progress,quest.goals.at(-1).place),/review/i);
    progress = collectReward(progress);
  }
  assert.equal(conversationDestination(progress),undefined);
  assert.doesNotMatch(conversationPrompt(progress,'courtyard'),/collect|reward/i);
  assert.equal(nextGoal({...progress,goals:[]}),undefined);
});

test('new dialogue stays visible when the saved transcript is already at capacity', () => {
  const previous = Array.from({length:80}, (_, i) => ({place:'courtyard', role:i%2?'npc':'student', text:'old '+i}));
  let p = {...freshProgress(), messages:previous};
  assert.deepEqual(encounterHistory(p.messages,'courtyard',0),[]);
  for (const [i,line] of ['My name is An.','What is your name?'].entries()) {
    p = evaluateTurn(p,'courtyard',line).progress;
    const visible = encounterHistory(p.messages,'courtyard',i+1);
    assert.equal(visible.length,(i+1)*2);
    assert.equal(visible.at(-2).text,line);
    assert.equal(p.messages.length,80);
  }
  assert.deepEqual(encounterHistory(p.messages,'courtyard',0),[]);
});
