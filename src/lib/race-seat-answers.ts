import { createCompetitionEngine, RoomError, seatHash, type Room } from './competition-server.ts';
import type { CompetitionAnswer } from './competition-engine.ts';

type Submission = { input: Record<string,unknown>; owner: string; arrived: number };

// During a full human race each swimmer or runner owns one append-only answer
// list. Let MongoDB commit different lanes concurrently. Lobby changes, timers,
// bots, retries and finishes still go through the normal versioned room engine.
export function planSeatAnswers(current: Room, submissions: readonly Submission[]) {
  const view = current.view;
  if (view.phase !== 'racing' || view.format !== 'online' || view.round?.swimPacing !== 3 ||
      view.members.some(m => m.kind !== 'human')) return;
  const simulated = structuredClone(current);
  const engine = createCompetitionEngine(new Map([[view.code, simulated]]));
  const tokens = [...current.tokens], owners = [...current.accountSeats.keys()], seen = [...current.seen.keys()];
  const match: Record<string, unknown> = { 'state.view.round.id':view.round.id, 'state.view.phase':'racing' };
  const append: Record<string, CompetitionAnswer> = {};
  const maximum: Record<string, number | Date> = {};
  let now = Math.max(current.updated, view.serverNow);
  for (const {input,owner,arrived} of submissions) {
    if (input.code !== view.code || input.action !== 'answer' || typeof input.token !== 'string') return;
    const hash = seatHash(input.token), tokenIndex = tokens.findIndex(([,value]) => value === hash);
    if (tokenIndex < 0) return;
    const id = tokens[tokenIndex][0], lane = view.members.findIndex(m => m.id === id);
    const seenIndex = seen.indexOf(id), ownerIndex = owners.indexOf(id);
    if (lane < 0 || seenIndex < 0 || ownerIndex < 0 || current.accountSeats.get(id) !== owner) return;
    const member = view.members[lane], path = 'state.view.members.' + lane, answers = path + '.answers';
    if (Object.hasOwn(append,answers) || input.questionIndex !== member.answers.length) return;
    now = Math.max(now,arrived);
    const before = simulated.view.revision;
    try { engine.roomAction(input,now,owner); } catch (error) {
      if (error instanceof RoomError) return;
      throw error;
    }
    if (simulated.view.revision !== before + 1) return;
    const index = member.answers.length;
    match[path+'.id'] = id;
    match[path+'.kind'] = 'human';
    match[path+'.finishedAt'] = null;
    match[answers+'.'+index] = { $exists:false };
    if (index) match[answers+'.'+(index-1)+'.at'] = member.answers[index-1].at;
    match['state.tokens.'+tokenIndex] = [id,hash];
    match['state.accountSeats.'+ownerIndex] = [id,owner];
    match['state.seen.'+seenIndex+'.0'] = id;
    maximum['state.seen.'+seenIndex+'.1'] = now;
    append[answers] = simulated.view.members[lane].answers[index];
  }
  return { match, append, maximum, now };
}
