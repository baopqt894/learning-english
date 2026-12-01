import test from 'node:test';import assert from 'node:assert/strict';
import {createCompetitionEngine} from '../src/lib/competition-server.ts';
import {raceQuestion,openedAt,raceTeamProgress} from '../src/lib/competition-engine.ts';
const reply=(q,correct=true)=>q.kind==='fill'?{text:correct?q.choices[q.answer]:'incorrect'}:{choice:correct?q.answer:(q.answer+1)%q.choices.length};
const { roomAction, roomSnapshot } = createCompetitionEngine();
test('an early tap gets the remaining delay and the same answer is marked once after opening',()=>{
 const {roomAction:act}=createCompetitionEngine(), now=1_800_000_000_000;
 const seat=act({action:'create',mode:'swimming',name:'Lan'},now);
 const auth={code:seat.room.code,token:seat.token};
 const room=act({action:'start',...auth},now).room;
 const input={action:'answer',...auth,roundId:room.round.id,questionIndex:0,...reply(raceQuestion(room,room.members[0]))};
 const early=now+2900;
 let delay;
 assert.throws(()=>act(input,early),error=>{
   delay=error.retryAfterMs;
   return error.status===409&&delay>=100&&delay<=101;
 });
 const marked=act(input,early+delay).room.members[0];
 assert.equal(marked.answers.length,1);assert.ok(marked.answers[0].correct);
 assert.throws(()=>act(input,early+delay+1),error=>error.status===409&&error.retryAfterMs===undefined);
});
let now=1_800_000_000_000;const create=(mode='sprint')=>roomAction({action:'create',mode,name:'Host'},now+=100_000);
test('two real players share a lobby, only host edits seats, readiness gates start and bots fill empty seats',()=>{
 const a=create(),code=a.room.code,b=roomAction({action:'join',code,name:'Friend'},now+1),auth={code,token:a.token};
 assert.equal(b.room.members.filter(x=>x.kind==='human').length,2);
 assert.throws(()=>roomAction({action:'add-bot',code,token:b.token},now+2),/host/);
 assert.throws(()=>roomAction({action:'start',...auth},now+2),/Ready/);
 roomAction({action:'ready',code,token:b.token,ready:true},now+3);
 const started=roomAction({action:'start',...auth},now+4).room;assert.equal(started.phase,'racing');assert.equal(started.members.length,4);
 const peer=roomSnapshot(code,b.token,now+5);assert.equal(peer.round.id,started.round.id);assert.equal(peer.members[0].id,a.playerId);
 assert.ok(!JSON.stringify(peer).includes(a.token));
});
test('correct streaks increase boosts; wrong answers reset the streak; server rejects stale and forged submissions',()=>{
 const a=create('hurdles'),auth={code:a.room.code,token:a.token};let r=roomAction({action:'start',...auth},now).room,m=r.members[0];
 for(let i=0;i<3;i++){const q=raceQuestion(r,m),t=openedAt(m)+1;r=roomAction({action:'answer',...auth,roundId:r.round.id,questionIndex:i,...reply(q)},now+3000+t*1000).room;m=r.members[0];}
 assert.equal(m.answers.at(-1).streak,3);assert.ok(m.answers[2].boost>m.answers[0].boost);
 const t=openedAt(m)+1,q=raceQuestion(r,m);r=roomAction({action:'answer',...auth,roundId:r.round.id,questionIndex:3,...reply(q,false)},now+3000+t*1000).room;assert.equal(r.members[0].answers.at(-1).streak,0);
 assert.throws(()=>roomAction({action:'answer',...auth,roundId:r.round.id,questionIndex:3,choice:0},now+12000),/changed|open/);
 assert.throws(()=>roomAction({action:'add-bot',code:a.room.code,token:'forged'},now+1),/access/);
});
test('full lobbies admit humans by replacing bots, and all-human full rooms reject extra joins',()=>{
 const a=create();for(let i=0;i<2;i++)roomAction({action:'add-bot',code:a.room.code,token:a.token},now+i+1);
 for(let i=0;i<3;i++){const peer=roomAction({action:'join',code:a.room.code,name:`Peer ${i}`},now+10+i);assert.equal(peer.room.members.length,4);}
 assert.throws(()=>roomAction({action:'join',code:a.room.code,name:'Extra'},now+20),/full/);
});
test('leaving and disconnected racers are replaced by bots without changing completed answers',()=>{
 const a=create(),b=roomAction({action:'join',code:a.room.code,name:'Friend'},now+1),auth={code:a.room.code,token:a.token};roomAction({action:'ready',code:a.room.code,token:b.token,ready:true},now+2);let r=roomAction({action:'start',...auth},now+3).room;
 r=roomAction({action:'leave',code:a.room.code,token:b.token},now+5000).room;assert.equal(r.members.find(m=>m.id===b.playerId).kind,'bot');
 const v=roomSnapshot(a.room.code,a.token,now+20000);for(const m of v.members)for(let i=1;i<m.answers.length;i++)assert.ok(m.answers[i].at>m.answers[i-1].at);
});
test('leaving after the finish preserves human team credit and frees the seat for the next lobby', () => {
 const host = create(), code = host.room.code;
 const guest = roomAction({action: 'join', code}, now + 1);
 roomAction({action: 'ready', code, token: guest.token, ready: true}, now + 2);
 let room = roomAction({action: 'start', code, token: host.token}, now + 3).room;
 let tick = now + 3100;
 function answer(seat) {
  const member = room.members.find(m => m.id === seat.playerId);
  room = roomAction({action: 'answer', code, token: seat.token, roundId: room.round.id,
   questionIndex: member.answers.length, ...reply(raceQuestion(room, member))}, tick).room;
 }
 for (let i = 0; i < 10; i++) {
  answer(host);
  if (i < 9) answer(guest);
  tick += 2000;
 }
 room = roomAction({action: 'leave', code, token: host.token}, tick).room;
 assert.equal(room.hostId, guest.playerId);
 assert.equal(room.members.find(m => m.id === host.playerId).kind, 'human');
 assert.throws(() => roomSnapshot(code, host.token, tick), /seat/);
 answer(guest);
 room = roomSnapshot(code, guest.token, tick + 3000);
 assert.deepEqual(raceTeamProgress(room, guest.playerId), {together: true, threeEach: true});
 const lobby = roomAction({action: 'lobby', code, token: guest.token}, tick + 120000).room;
 assert.equal(lobby.members.some(m => m.id === host.playerId), false);
 assert.equal(lobby.hostId, guest.playerId);
});

test('a friend invitation joins only its host, while a new host can still accept ordinary code joins', () => {
 const a = create(), code = a.room.code;
 const peer = roomAction({action: 'join', code, invitedHostId: a.playerId}, now + 1);
 assert.equal(peer.room.hostId, a.playerId);
 roomAction({action: 'leave', code, token: a.token}, now + 2);
 assert.throws(() => roomAction({action: 'join', code, invitedHostId: a.playerId}, now + 3), /host has left/);
 const joined = roomAction({action: 'join', code}, now + 4);
 assert.equal(joined.room.hostId, peer.playerId);
});

test('a new human can host an abandoned waiting room instead of leaving it permanently without a host',()=>{
 const a=create();roomAction({action:'leave',code:a.room.code,token:a.token},now+1);
 const b=roomAction({action:'join',code:a.room.code,name:'New host'},now+2);assert.equal(b.room.hostId,b.playerId);
 roomAction({action:'ready',code:b.room.code,token:b.token,ready:true},now+3);
 assert.equal(roomAction({action:'start',code:b.room.code,token:b.token},now+4).room.phase,'racing');
});

test('a rematch and a new practice draw unseen race questions first when the bank has room', () => {
 const start=1_800_001_000_000;
 const {roomAction:act,roomSnapshot:snapshot}=createCompetitionEngine();
 const seat=act({action:'create',mode:'sprint',difficulty:'intermediate',name:'Host'},start);
 const auth={code:seat.room.code,token:seat.token};
 const first=act({action:'start',...auth},start+1).room;
 let race=first;
 // Complete the deck so the rematch excludes every question.
 for(let index=0;index<first.round.order.length;index++){
  const member=race.members[0], time=openedAt(member)+1;
  race=act({action:'answer',...auth,roundId:first.round.id,questionIndex:index,...reply(raceQuestion(race,member))},start+3001+Math.round(time*1000)).room;
 }
 const done=snapshot(auth.code,auth.token,start+95_000);
 assert.equal(done.phase,'finished');
 const seen=first.round.order.slice(0,done.members[0].answers.length+1);
 assert.equal(seen.length,first.round.order.length);
 act({action:'lobby',...auth},start+95_001);
 const second=act({action:'start',...auth},start+95_002).room;
 assert.ok(second.round.order.every(id=>!seen.includes(id)));
 const practice=act({action:'practice',mode:'sprint',difficulty:'intermediate',name:'Host',previous:seen},start+95_003,'a'.repeat(32));
 assert.ok(!seen.includes(practice.room.round.order[0]));
});

test('only the lobby host changes difficulty and guests confirm readiness at the new level', () => {
  const { roomAction: act, roomSnapshot } = createCompetitionEngine();
  const host = act({ action: 'create', mode: 'relay' });
  const code = host.room.code;
  const guest = act({ action: 'join', code });
  const setLevel = (seat, difficulty) => act({ action: 'difficulty', code, token: seat.token, difficulty });
  const ready = difficulty => act({ action: 'ready', code, token: guest.token, ready: true, difficulty });
  ready('beginner');
  assert.throws(() => setLevel(guest, 'advanced'), /host/);
  assert.throws(() => setLevel(host, 'invalid'), /difficulty/);
  setLevel(host, 'advanced');
  const room = roomSnapshot(code, guest.token);
  assert.equal(room.difficulty, 'advanced');
  assert.ok(room.members.every(m => m.ready === (m.id !== guest.playerId)));
  assert.throws(() => ready('beginner'), /changed/);
  assert.throws(() => act({ action: 'start', code, token: host.token }), /Ready/);
  ready('advanced');
  setLevel(host, 'advanced');
  const started = act({ action: 'start', code, token: host.token }).room;
  assert.equal(started.difficulty, 'advanced');
  assert.equal(started.round.order.length, 10);
  assert.throws(() => setLevel(host, 'beginner'), /before the race/);
});

test('written race review resumes only for the same round and learner in this tab', async () => {
  const {createRaceWrittenReview} = await import('../src/lib/race-written-review.ts');
  const storage = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', {configurable:true, value:{
    getItem:key=>storage.get(key), setItem:(key,value)=>storage.set(key,value),
  }});
  try {
    const review = createRaceWrittenReview();
    review.remember('round-1','learner-1',4,'libary');
    review.remember('round-1','learner-1',10,'library');
    assert.deepEqual(createRaceWrittenReview().words('round-1','learner-1'),{4:'libary',10:'library'});
    assert.deepEqual(createRaceWrittenReview().words('round-2','learner-1'),{});
    assert.deepEqual(createRaceWrittenReview().words('round-1','learner-2'),{});
    Object.defineProperty(globalThis,'sessionStorage',{configurable:true,get(){throw new Error('Storage unavailable');}});
    const memory = createRaceWrittenReview();
    memory.remember('round-2','learner-1',0,'gate');
    assert.deepEqual(memory.words('round-2','learner-1'),{0:'gate'});
  } finally {
    if (original) Object.defineProperty(globalThis,'sessionStorage',original);
    else delete globalThis.sessionStorage;
  }
});

test('independent lane commits preserve the game score and require the same account, seat and question', async () => {
 const {planSeatAnswers}=await import('../src/lib/race-seat-answers.ts');
 const rooms=new Map(),{roomAction:act}=createCompetitionEngine(rooms),time=1_800_000_000_000;
 const seats=[act({action:'create',mode:'swimming'},time,'a')],code=seats[0].room.code;
 for(const owner of ['b','c','d']){
   const seat=act({action:'join',code},time,owner);
   seats.push(seat);act({action:'ready',code,token:seat.token,ready:true},time,owner);
 }
 const room=act({action:'start',code,token:seats[0].token},time,'a').room;
 const entries=seats.map((seat,i)=>({owner:'abcd'[i],arrived:time+3500,input:{
   action:'answer',code,token:seat.token,questionIndex:0,roundId:room.round.id,
   ...reply(raceQuestion(room,room.members[i]),i!==0),
 }}));
 const state=rooms.get(code),patch=planSeatAnswers(state,entries);
 assert.equal(Object.keys(patch.append).length,4);
 assert.equal(planSeatAnswers(state,[entries[0],entries[0]]),undefined);
 assert.equal(planSeatAnswers(state,[{...entries[0],owner:'b'}]),undefined);
 assert.equal(planSeatAnswers(state,[{...entries[0],arrived:time+100}]),undefined);
 assert.equal(planSeatAnswers(state,[{...entries[0],arrived:time+60000}]),undefined);
 for(const [i,e] of entries.entries()){
   assert.deepEqual(patch.match['state.view.members.'+i+'.answers.0'],{$exists:false});
   const actual=act(e.input,e.arrived,e.owner).room.members[i].answers[0];
   assert.deepEqual(patch.append['state.view.members.'+i+'.answers'],actual);
 }
 assert.equal(planSeatAnswers(state,entries),undefined);
});
