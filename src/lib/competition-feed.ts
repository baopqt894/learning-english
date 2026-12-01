import { openedAt, questionsComplete, questionSeconds, raceQuestion, raceTime, type CompetitionRoom } from './competition-engine.ts';
import { RoomError } from './competition-server.ts';
import { loadCompetitionRoom, watchCompetitionRoom } from './competition-storage.ts';

export type FeedMessage = { room: CompetitionRoom } | { heartbeat: true } | { expired: true };

export function competitionFeed(initial: CompetitionRoom, token: string, accountId: string, requestSignal: AbortSignal, lifetimeMs = 25_000) {
  const abort = new AbortController();
  const encoder = new TextEncoder();
  let tick: ReturnType<typeof setTimeout> | undefined;
  let lifetime: ReturnType<typeof setTimeout> | undefined;
  let stop = () => { abort.abort(); };

  return new ReadableStream<Uint8Array>({
    start(controller) {
      stop = () => {
        if (abort.signal.aborted) return;
        abort.abort();
        clearTimeout(tick);
        clearTimeout(lifetime);
        requestSignal.removeEventListener('abort', stop);
        if (controller.desiredSize !== null) controller.close();
      };
      if (requestSignal.aborted) { stop(); return; }
      requestSignal.addEventListener('abort', stop, { once: true });
      if (requestSignal.aborted) { stop(); return; }

      let revision = -1, latest = initial, lastRead = Date.now();
      const emit = (message: FeedMessage) => {
        if (abort.signal.aborted) return;
        if ((controller.desiredSize ?? 0) < -4) { stop(); return; }
        controller.enqueue(encoder.encode(JSON.stringify(message) + '\n'));
      };
      const expired = () => { emit({ expired: true }); stop(); };
      const send = (room: CompetitionRoom | null, seenAt?: number) => {
        if (!room) { expired(); return; }
        if (seenAt !== undefined) lastRead = Math.max(lastRead, Math.min(Date.now(),seenAt));
        if (room.revision <= revision) return;
        revision = room.revision;
        latest = room;
        emit({ room });
      };

      // Mutations are pushed without waiting for a poll. This timer advances
      // bots, timeouts and seat heartbeats when nobody is currently answering.
      const maintain = async () => {
        try {
          const racing = latest.phase === 'racing';
          const elapsed = raceTime(latest, Date.now());
          const ticking = racing && (latest.round?.swimPacing !== 3 || latest.members.some(member =>
            member.finishedAt === null && (member.kind === 'bot' || questionsComplete(latest,member)
              || elapsed >= openedAt(member,latest) + questionSeconds(latest,raceQuestion(latest,member).kind))));
          const before = revision;
          if (ticking || Date.now() - lastRead >= (racing ? 5000 : 3000)) {
            send(await loadCompetitionRoom(initial.code, token, accountId));
            lastRead = Date.now();
          }
          if (before === revision) emit({ heartbeat: true });
        } catch (error) {
          if (error instanceof RoomError && (error.status === 401 || error.status === 404)) expired();
          else stop();
        }
        if (!abort.signal.aborted) tick = setTimeout(maintain, latest.phase === 'racing' ? 1000 : 3000);
      };

      lifetime = setTimeout(stop, lifetimeMs);
      send(initial);
      tick = setTimeout(maintain, 1000);
      watchCompetitionRoom(initial.code, token, accountId, abort.signal, send);
    },
    cancel() { stop(); },
  });
}
