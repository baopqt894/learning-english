import { advanceBalance, answerBalance, balancePosition, startBalance, type BalanceRun } from './balance-challenge.ts';
import type { QuizHistory } from './browser-quiz-history.ts';
import type { EnglishTier } from './cadet-tiers.ts';
import { DISTRICT_STATIONS, type DistrictFrame, type DistrictStationId } from './campus-districts-layout.ts';
import { applyWork, freshFieldwork, nextWorkTask, WORK_STATIONS, type Fieldwork, type Tool, type WorkFrame, type WorkKind } from './fieldwork.ts';

type Point = { x: number; z: number };
type PracticeState = {
  enabled: boolean; studying?: boolean; conversation?: string | null;
  fieldwork?: Fieldwork; workKind?: WorkKind | null; workTool?: Tool;
  balanceTier: EnglishTier; quizHistory: QuizHistory;
  stationPass?: { station: string; expiresAt: number } | null;
  onWorkCommit?: (work: Fieldwork) => void;
  onWorkFrame?: (frame: WorkFrame) => void;
  onDistrictComplete?: (id: DistrictStationId, tier?: EnglishTier) => void;
  onStationQuiz?: (id: DistrictStationId) => void;
};

// Map travel uses the same world coordinates, tools and lesson rules as the 3D view.
// Tick only while a learner is holding a control or crossing the balance beam.
export function createMapPractice(read: () => PracticeState, location: () => Point | undefined,
  showDistrict: (frame: DistrictFrame | null) => void) {
  const initialWork = freshFieldwork();
  let timer: ReturnType<typeof setInterval> | undefined;
  let held: { key: string; since: number } | undefined;
  let balance: BalanceRun | undefined;
  let station: (typeof DISTRICT_STATIONS)[number] | undefined;
  let done = false;
  let previousDistrict = '';
  let previousWork = '';

  function stopTimer() {
    clearInterval(timer);
    timer = undefined;
  }

  function sync() {
    const state = read();
    const point = location();
    const now = performance.now();
    const available = state.enabled && !state.studying && !state.conversation;
    const work = state.fieldwork ?? initialWork;
    const kind = state.workKind;
    const task = kind ? nextWorkTask(work, kind) : null;
    const target = kind && WORK_STATIONS.find(s => s.id === (task?.station ?? kind + '-board'));
    const near = !!target && !!point && Math.hypot(point.x - target.approach.x, point.z - target.approach.z) < .85;
    const district = available && !kind ? station : undefined;
    const key = available && kind && task && near && task.tool === state.workTool ? task.instruction : district?.id;

    if (held && held.key !== key) held = undefined;
    if (district?.id !== 'balance') balance = undefined;
    const elapsed = held ? (now - held.since) / 1000 : 0;
    const seconds = task?.seconds ?? district?.seconds ?? 1;
    let fraction = Math.min(elapsed / seconds, 1);
    if (held && elapsed >= seconds) {
      held = undefined;
      if (kind && task && point) {
        const next = applyWork(work, kind, task.station, task.tool, point, elapsed);
        if (next !== work) state.onWorkCommit?.(next);
      } else if (district && state.stationPass?.station === district.id && state.stationPass.expiresAt > Date.now()) {
        done = true;
        state.onDistrictComplete?.(district.id);
      }
    }
    if (balance) {
      const last = balance.stage.kind;
      balance = advanceBalance(balance, now);
      fraction = balancePosition(balance, now);
      if (balance.stage.kind === 'done' && last !== 'done') {
        done = true;
        state.onDistrictComplete?.('balance', balance.tier);
      }
    }
    if (!held && (!balance || balance.stage.kind === 'done' || balance.stage.kind === 'failed')) stopTimer();

    if (kind) {
      const frame: WorkFrame = { near, busy: !!held, percent: Math.round(fraction * 100), message: '', mapMode: true };
      const signature = JSON.stringify(frame);
      if (signature !== previousWork) state.onWorkFrame?.(frame);
      previousWork = signature;
    } else previousWork = '';
    const frame = district ? {
      id: district.id, title: district.title, instruction: done ? district.done : district.instruction,
      verb: district.verb, sentence: district.sentence, percent: done ? 100 : Math.round(fraction * 100),
      busy: !!held || !!timer, done, balance: balance ? {
        run: balance, remaining: balance.stage.kind === 'quiz' ? Math.max(0, Math.ceil((balance.stage.deadline - now) / 1000)) : 0,
      } : undefined,
    } : null;
    const signature = JSON.stringify(frame);
    if (signature !== previousDistrict) showDistrict(frame);
    previousDistrict = signature;
    return key;
  }

  function start() {
    if (timer === undefined) timer = setInterval(sync, 90);
    sync();
  }

  function release() {
    held = undefined;
    sync();
  }

  return {
    sync, release,
    arrive(point: Point) {
      held = undefined;
      balance = undefined;
      done = false;
      station = DISTRICT_STATIONS.find(s => Math.hypot(point.x - s.x, point.z - s.z) < 1.15);
      sync();
    },
    holdWork(hold: boolean) {
      if (!hold) return release();
      const key = sync();
      if (!key || !read().workKind || held) return;
      held = { key, since: performance.now() };
      start();
    },
    holdDistrict(hold: boolean) {
      if (!hold) return release();
      const key = sync();
      if (!station || key !== station.id || timer !== undefined) return;
      const state = read();
      if (station.id === 'balance') {
        const historyKey = 'balance/' + state.balanceTier;
        balance = startBalance(performance.now(), Math.random, state.balanceTier, state.quizHistory.previous(historyKey));
        state.quizHistory.record(historyKey, balance.questions.map(q => q.prompt));
      } else {
        if (state.stationPass?.station !== station.id || state.stationPass.expiresAt <= Date.now()) {
          state.onStationQuiz?.(station.id);
          return;
        }
        held = { key, since: performance.now() };
      }
      done = false;
      start();
    },
    answer(choice: string) {
      if (balance) balance = answerBalance(balance, choice, performance.now());
      sync();
    },
    cancel() {
      balance = undefined;
      release();
    },
    dispose: stopTimer,
  };
}
