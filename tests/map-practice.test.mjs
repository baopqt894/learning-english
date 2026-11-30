import assert from 'node:assert/strict';
import test from 'node:test';
import { createMapPractice } from '../src/lib/map-practice.ts';
import { DISTRICT_STATIONS } from '../src/lib/campus-districts-layout.ts';
import { freshFieldwork, nextWorkTask, workReady, WORK_STATIONS } from '../src/lib/fieldwork.ts';

function setup(t) {
  let now = 1000, point, districtFrame, workFrame, commits = 0;
  const completed = [], quizzes = [];
  t.mock.method(performance, 'now', () => now);
  const state = {
    enabled: true, fieldwork: freshFieldwork(), workTool: 'hands', balanceTier: 'A1',
    quizHistory: { previous: () => [], record() {} },
    onWorkCommit(next) { commits++; state.fieldwork = next; },
    onWorkFrame(frame) { workFrame = frame; },
    onStationQuiz(id) { quizzes.push(id); },
    onDistrictComplete(id) { completed.push(id); },
  };
  const practice = createMapPractice(() => state, () => point, frame => { districtFrame = frame; });
  t.after(() => practice.dispose());
  return { state, practice, completed, quizzes,
    go(next) { point = next; practice.arrive(point); },
    tick(ms) { now += ms; practice.sync(); },
    get district() { return districtFrame; }, get work() { return workFrame; }, get commits() { return commits; },
  };
}

test('map fieldwork requires the right location, tool and uninterrupted hold for every step', t => {
  const session = setup(t), { state, practice } = session;
  for (const kind of ['duty', 'garden']) {
    state.workKind = kind;
    let steps = 0;
    while (!workReady(state.fieldwork, kind)) {
      const task = nextWorkTask(state.fieldwork, kind), before = session.commits;
      state.workTool = task.tool;
      session.go({ x: 0, z: 0 });
      practice.holdWork(true);
      session.tick(10000);
      assert.equal(session.commits, before);
      session.go(WORK_STATIONS.find(s => s.id === task.station).approach);
      assert.equal(session.work.near, true);
      state.workTool = task.tool === 'hands' ? 'broom' : 'hands';
      practice.holdWork(true);
      session.tick(10000);
      assert.equal(session.commits, before);
      state.workTool = task.tool;
      practice.holdWork(true);
      session.tick(500);
      practice.release();
      session.tick(10000);
      assert.equal(session.commits, before);
      practice.holdWork(true);
      session.tick(task.seconds * 1000);
      session.tick(10000);
      assert.equal(session.commits, before + 1);
      steps++;
    }
    assert.equal(steps, kind === 'garden' ? 14 : 8);
    session.go(WORK_STATIONS.find(s => s.id === kind + '-board').approach);
    assert.equal(session.work.near, true);
  }
});

test('map feeding and rescue require a current quiz pass plus a full hold at the station', t => {
  const session = setup(t), { state, practice } = session;
  for (const station of DISTRICT_STATIONS.filter(s => s.id !== 'balance')) {
    session.go(station);
    state.stationPass = { station: station.id, expiresAt: Date.now() - 1 };
    practice.holdDistrict(true);
    assert.equal(session.quizzes.at(-1), station.id);
    state.stationPass.expiresAt = Date.now() + 60000;
    practice.holdDistrict(true);
    state.enabled = false;
    session.tick(10000);
    state.enabled = true;
    assert.ok(!session.completed.includes(station.id));
    practice.holdDistrict(true);
    session.tick(station.seconds * 1000);
    session.tick(10000);
    assert.equal(session.completed.filter(id => id === station.id).length, 1);
    assert.equal(session.district.done, true);
  }
});

test('map balance can fail and retry, and awards the crossing only after answering each question', t => {
  const session = setup(t), { practice } = session;
  session.go(DISTRICT_STATIONS.find(s => s.id === 'balance'));
  practice.holdDistrict(true);
  session.tick(2000);
  session.tick(60000);
  session.tick(1500);
  assert.equal(session.district.balance.run.stage.kind, 'failed');
  assert.equal(session.completed.length, 0);
  practice.holdDistrict(true);
  for (let i = 0; i < 3; i++) {
    session.tick(2000);
    const run = session.district.balance.run;
    assert.equal(run.stage.kind, 'quiz');
    practice.answer(run.questions[i].answer);
  }
  session.tick(2000);
  session.tick(2000);
  assert.deepEqual(session.completed, ['balance']);
});
