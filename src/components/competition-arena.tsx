'use client';
import { RaceAnswerReview } from './race-answer-review';
import { createRaceWrittenReview } from '@/lib/race-written-review';
import { useStudent } from './student-support';

import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { TIER_LEVEL } from '@/lib/cadet-tiers';
import type { QuizHistory } from '@/lib/browser-quiz-history';
import { COMPETITIONS, competitionQuestions, DIFFICULTIES, DIFFICULTY_IDS, MIXED_RACE_SETS, RACE_QUESTION_COUNT, RECORD_MIN_CORRECT, venueCompetitions, type CompetitionId, type RaceDifficulty, type RaceRegistrationSelection } from '@/lib/competition-catalog';
import { raceTime, raceDistance, raceQuestion, raceTeamProgress, openedAt, standings, racePaceMultiplier, questionsComplete, questionSeconds, type CompetitionRoom, type CompetitionMember } from '@/lib/competition-engine';
import { followRaceSocket, QuestionNotOpen, raceRequestError, SocketUnavailable, type SendRoomAnswer } from '@/lib/race-socket-client';
import type { FeedMessage } from '@/lib/competition-feed';
import type { DailyEvent } from '@/lib/daily-missions';
import { SPORTS_VENUES, type SportsVenueId } from '@/lib/sports-layout';
import { CompetitionRecordBoard } from './competition-record-board';
import { Icon } from './icon';
import { RaceFriendInvites } from './friends-panel';
import type { InvitedRace } from '@/lib/friends';
import './swim-race.css';
import './competition-arena.css';

export type CompetitionView = { mode: CompetitionId; room: CompetitionRoom; playerId: string; clockOffset: number };
type Session = { code: string; token: string; playerId: string; venue: SportsVenueId };
type Packet = { room: CompetitionRoom; receivedAt?: number };
type NewSeat = Packet & Pick<Session, 'token' | 'playerId'>;
const SEAT_KEY = 'campus-competition-seat';

function savedSeat(venue: SportsVenueId): Session | null {
  try {
    const seat = JSON.parse(sessionStorage.getItem(SEAT_KEY) || 'null') as Session | null;
    return seat?.venue === venue && seat.code && seat.token && seat.playerId ? seat : null;
  } catch { return null; }
}

async function getPacket<T extends Packet>(response: Response): Promise<T> {
  const packet = await response.json();
  if (!response.ok) throw raceRequestError(packet);
  return packet;
}

async function post<T extends Packet>(body: Record<string, unknown>) {
  return getPacket<T>(await fetch('/api/competitions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  }));
}

function snapshot(seat: Session, signal: AbortSignal, stream = false) {
  return fetch(`/api/competitions?code=${encodeURIComponent(seat.code)}${stream ? '&stream=1' : ''}`, {
    headers: { 'x-race-token': seat.token }, cache: 'no-store', signal,
  });
}

const recordMessages = {
  'personal-best': 'New personal best. Your time is on the campus board.',
  'kept-best': 'Your faster personal best stays on the board.',
  'not-qualified': 'Answer at least {n} questions correctly to post a time.',
  retrying: 'The server is retrying your record save. Stay here to see the result.',
};

const raceHistoryKey = (mode: CompetitionId, difficulty: RaceDifficulty) =>
  `race/${mode}/${difficulty === 'basic' || difficulty === 'elementary' ? difficulty : DIFFICULTIES[difficulty].level}`;

function difficultyLabel(id: RaceDifficulty, t: (value:string)=>string) {
  const item = DIFFICULTIES[id];
  return id === 'basic' || id === 'elementary' ? t(item.label) : `${t(item.label)} (${item.level})`;
}

export function CompetitionArena({ name, avatar, venue, cadetRank, syncProgress, quizHistory, invitation, registrationSelection, onInvitationJoined, onBrowseEvents, onView, onExit, onFinish }: {
  name: string;
  avatar: number;
  venue: SportsVenueId;
  cadetRank: number;
  syncProgress: () => Promise<boolean>;
  quizHistory: QuizHistory;
  invitation: InvitedRace | null;
  registrationSelection: RaceRegistrationSelection | null;
  onInvitationJoined: (id: string) => void;
  onBrowseEvents: () => void;
  onView: (view: CompetitionView | null) => void;
  onExit: () => void;
  onFinish: (event: DailyEvent, at: number, challenge?: string) => void;
}) {
  const { t, settings } = useStudent();
  const venueInfo = SPORTS_VENUES[venue];
  const events = venueCompetitions(venue);
  const [selected, setSelected] = useState(invitation?.mode ?? registrationSelection?.mode ?? events[0]);
  const [difficulty, setDifficulty] = useState<RaceDifficulty>(registrationSelection?.difficulty ?? 'beginner');
  const [format, setFormat] = useState<RaceRegistrationSelection['format']>(invitation ? 'online' : registrationSelection?.format ?? 'practice');
  const [boardOpen, setBoardOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [room, setRoom] = useState<CompetitionRoom | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [resume, setResume] = useState<Session | null>(null);
  const [code, setCode] = useState(invitation?.code ?? '');
  const [displayName, setDisplayName] = useState(name || 'Cadet');
  const [error, setError] = useState('');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [busy, setBusy] = useState(false);
  const [pendingAnswer, setPendingAnswer] = useState<{ round: string; index: number; choice: number; remaining: number } | null>(null);
  const [connected, setConnected] = useState(true);
  const [live, setLive] = useState(false);
  const [now, setNow] = useState(0);
  const [offset, setOffset] = useState(0);
  const [help, setHelp] = useState(false);
  const root = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const inviteLaunch = useRef<HTMLButtonElement>(null);
  const lastRevision = useRef(-1);
  const offsetRef = useRef(0);
  const calibrated = useRef(false);
  const socketAnswer = useRef<SendRoomAnswer|null>(null);
  const seatSignal = useRef<AbortSignal|null>(null);
  const actionPending = useRef(false);
  const [writtenReview] = useState(createRaceWrittenReview);
  const creditedRound = useRef<string | null>(null);

  useEffect(() => {
    heading.current?.focus();
    const init = requestAnimationFrame(() => setResume(savedSeat(venue)));
    return () => cancelAnimationFrame(init);
  }, [venue]);

  const receive = useCallback((packet: Packet, sent?: number) => {
    const r = packet.room;
    if (r.revision < lastRevision.current) return;
    const received = Date.now();
    if (sent !== undefined) {
      const observed = ((packet.receivedAt ?? r.serverNow) - sent + r.serverNow - received) / 2;
      const correction = observed - offsetRef.current;
      if (!calibrated.current || Math.abs(correction) > 8) {
        const clock = calibrated.current ? offsetRef.current + Math.max(-20, Math.min(20, correction * .25)) : observed;
        calibrated.current = true;
        offsetRef.current = clock;
        setOffset(clock);
      }
    }
    if (r.revision > lastRevision.current) {
      lastRevision.current = r.revision;
      setRoom(r);
    }
    setNow(received + offsetRef.current);
    setConnected(true);
  }, []);

  const online = room?.format === 'online';
  useEffect(() => {
    if (!session) return;
    let timer: ReturnType<typeof setTimeout>;
    let stop = false, nextStream = 0, nextSocket = 0;
    const abort = new AbortController();
    seatSignal.current = abort.signal;
    const expireSeat = () => {
      stop = true;
      try { sessionStorage.removeItem(SEAT_KEY); } catch { /* Storage may be disabled. */ }
      setSession(null);setRoom(null);setLive(false);
      setError('Your seat has expired. Register again to keep playing.');
    };

    const sync = async () => {
      let delay = 750;
      const sent = Date.now();
      try {
        if (online && window.isSecureContext && location.protocol === 'https:' && sent >= nextSocket) {
          const joined = await followRaceSocket(session,abort.signal,receive,send => {
            if (abort.signal.aborted) return;
            socketAnswer.current = send;
            setLive(!!send);
          });
          if (abort.signal.aborted) return;
          socketAnswer.current = null;
          nextSocket = Date.now() + (joined ? 0 : 30_000);
          if (joined) { delay=100; return; }
        }
        const stream = online && Date.now() >= nextStream;
        const response = await snapshot(session, AbortSignal.any([abort.signal, AbortSignal.timeout(stream ? 32_000 : 6000)]), stream);
        if (abort.signal.aborted) return;
        if (response.status === 401 || response.status === 404) { expireSeat(); return; }

        if (stream && response.ok && response.body && response.headers.get('Content-Type')?.includes('application/x-ndjson')) {
          let buffered = '';
          setLive(true);
          const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
          try {
            while (!abort.signal.aborted && !stop) {
              const data = await reader.read();
              if (data.done) break;
              buffered += data.value;
              const lines = buffered.split('\n');
              buffered = lines.pop() ?? '';
              for (const line of lines) {
                const packet = JSON.parse(line) as FeedMessage;
                if ('expired' in packet) { expireSeat(); break; }
                if ('room' in packet) receive(packet);
                else setConnected(true);
              }
            }
          } finally { await reader.cancel().catch(() => {}); }
          // A short stream with no updates usually means Atlas is reconnecting.
          if (Date.now() - sent < 1500) nextStream = Date.now() + 8000;
          else delay = 150;
        } else {
          if (stream) nextStream = Date.now() + 8000;
          const packet = await getPacket(response);
          if (!abort.signal.aborted) receive(packet, sent);
        }
      } catch {
        nextStream = Date.now() + 8000;
        if (!abort.signal.aborted) setConnected(false);
      } finally {
        if (!abort.signal.aborted) setLive(false);
        if (!stop && !abort.signal.aborted) timer = setTimeout(sync, delay);
      }
    };
    timer = setTimeout(sync, 100);
    return () => { socketAnswer.current=null; abort.abort(); clearTimeout(timer); };
  }, [session, online, receive]);

  const mode = room?.mode ?? selected;
  const level = room?.difficulty ?? difficulty;
  const tier = DIFFICULTIES[level].level;
  const unlocked = cadetRank >= TIER_LEVEL[DIFFICULTIES[difficulty].level];
  const timingNote = t('{read}s reading · {listen}s listening · {fill}s word gaps')
    .replace('{read}', String(questionSeconds({difficulty: level})))
    .replace('{listen}', String(questionSeconds({difficulty: level}, 'listen')))
    .replace('{fill}', String(questionSeconds({difficulty: level}, 'fill')));
  const definition = COMPETITIONS[mode];
  const me = room?.members.find(m => m.id === session?.playerId);
  const isRacing = room?.phase === 'racing' && !!me && me.finishedAt === null;
  const roundId = room?.round?.id;
  const roundStart = room?.round?.startedAt;
  const finishedAt = me?.finishedAt;
  const correctCount = me?.answers.filter(answer => answer.correct).length ?? 0;
  const bestStreak = Math.max(0, ...(me?.answers.map(answer => answer.streak) ?? []));
  const wasHuman = me?.kind === 'human' && me.takeoverAt === undefined && !me.botAssisted;
  const { together, threeEach } = raceTeamProgress(room, session?.playerId);
  const creditKey = `${roundId}:${together}:${threeEach}`;

  useEffect(() => {
    if (!isRacing) return;
    const timer = setInterval(() => setNow(Date.now() + offsetRef.current), 100);
    return () => clearInterval(timer);
  }, [isRacing]);

  useEffect(() => {
    onView(room && session ? { mode: room.mode, room, playerId: session.playerId, clockOffset: offset } : null);
  }, [room, session, onView, offset]);

  useEffect(() => {
    if (!roundId || roundStart === undefined || finishedAt == null || !wasHuman || creditedRound.current === creditKey) return;
    creditedRound.current = creditKey;
    const qualified = correctCount >= RECORD_MIN_CORRECT && cadetRank >= TIER_LEVEL[tier];
    const challenge = qualified ? `race/${mode}${tier === 'A1' ? '' : `/${tier}`}` : undefined;
    onFinish({ type: 'race', venue, streak: bestStreak, team: { together, threeEach } }, roundStart + 3000 + Math.round(finishedAt * 1000), challenge);
  }, [roundId, roundStart, finishedAt, wasHuman, onFinish, venue, bestStreak, creditKey, together, threeEach, correctCount, mode, tier, cadetRank]);

  const perform = useCallback(async (task: () => Promise<void>) => {
    if (actionPending.current) return;
    actionPending.current = true;
    setBusy(true);
    setError('');
    try { await task(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Connection failed.'); }
    finally { actionPending.current = false; setBusy(false); }
  }, []);
  const act = useCallback((action: string, extra: Record<string, unknown> = {}) => perform(async () => {
    if (!session) return;
    const signal = seatSignal.current;
    let sent = Date.now();
    const send = async (): Promise<Packet> => {
      sent = Date.now();
      if (action==='answer' && socketAnswer.current) {
        try { return await socketAnswer.current(extra); }
        catch (reason) { if (!(reason instanceof SocketUnavailable)) throw reason; }
        sent = Date.now();
      }
      return post({ action, code: session.code, token: session.token, ...extra });
    };
    let packet: Packet;
    try { packet = await send(); }
    catch (reason) {
      if (action !== 'answer' || !(reason instanceof QuestionNotOpen)) throw reason;
      // UI clocks are estimates. Keep this exact attempt until the server opens its question.
      await new Promise(resolve => setTimeout(resolve,reason.retryAfterMs));
      if (signal?.aborted) return;
      packet = await send();
    }
    if (signal?.aborted) return;
    const {roundId, questionIndex, text} = extra;
    if (action === 'answer' && typeof text === 'string' && typeof roundId === 'string' &&
        packet.room.round?.id === roundId && typeof questionIndex === 'number') {
      const answer = packet.room.members.find(member => member.id === session.playerId)?.answers[questionIndex];
      if (answer && answer.choice !== null) writtenReview.remember(roundId, session.playerId, questionIndex, text);
    }
    receive(packet, sent);
  }), [session, receive, perform, writtenReview]);

  const enter = (action: 'practice' | 'create' | 'join') => perform(async () => {
    if (action !== 'join' && !unlocked) throw new Error(`Reach Level ${TIER_LEVEL[tier]} to unlock ${tier} racing.`);
    if (action !== 'join' && tier !== 'A1' && !await syncProgress()) throw new Error('Save your cadet progress before opening this race.');
    const previous = action === 'practice' ? quizHistory.previous(raceHistoryKey(selected, difficulty)) : undefined;
    const sent = Date.now();
    lastRevision.current = -1;
    calibrated.current = false;
    const packet = await post<NewSeat>({ action, mode: selected, difficulty, venue, code, name: displayName, avatar, previous,
      ...(action === 'join' && invitation && { invitedHostId: invitation.hostId }),
    });
    const seat = { code: packet.room.code, token: packet.token, playerId: packet.playerId, venue };
    setSession(seat);
    setResume(null);
    setCopyState('idle');
    try { sessionStorage.setItem(SEAT_KEY, JSON.stringify(seat)); } catch { /* This seat can still play. */ }
    receive(packet, sent);
    if (action === 'join' && invitation?.code === seat.code) onInvitationJoined(invitation.id);
    heading.current?.focus();
  });

  function resumeSeat(seat: Session) {
    void perform(async () => {
      const sent = Date.now();
      const response = await snapshot(seat, AbortSignal.timeout(8000));
      if (response.status === 401 || response.status === 404) {
        setResume(null);
        sessionStorage.removeItem(SEAT_KEY);
      }
      const packet = await getPacket<Packet>(response);
      lastRevision.current = -1;
      calibrated.current = false;
      setSession(seat);
      setResume(null);
      receive(packet, sent);
      if (invitation?.code === seat.code) onInvitationJoined(invitation.id);
      heading.current?.focus();
    });
  }

  const exit = useCallback((backToDesk = false) => perform(async () => {
    if (session) {
      // Returning to campus must also work while the room server is slow.
      void post({ action: 'leave', code: session.code, token: session.token }).catch(() => {});
      try { sessionStorage.removeItem(SEAT_KEY); } catch { /* Storage may be disabled. */ }
    }
    onView(null);
    if (!backToDesk) { onExit(); return; }
    setSession(null);
    setRoom(null);
    setBoardOpen(false);
    setHelp(false);
    lastRevision.current = -1;
    calibrated.current = false;
    heading.current?.focus();
  }), [session, onView, onExit, perform]);

  const time = room ? raceTime(room, now) : 0;
  const last = me?.answers.at(-1);
  const pace = room ? racePaceMultiplier(room,last?.streak ?? 0) : 1;
  const feedback = last && room && me && time < openedAt(me,room) ? last : null;
  const completed = !!room && !!me && questionsComplete(room,me);
  const index = me ? Math.max(0,me.answers.length - (feedback || completed ? 1 : 0)) : 0;
  const atFinish = !!room && !!me && isRacing && raceDistance(room,me,time) >= definition.distance;
  const earnedDistance = !room?.round || room.round.swimPacing === 3;
  const segmentMetres = definition.distance / RACE_QUESTION_COUNT;
  const coasting = completed && !feedback;
  const question = room && me && isRacing && !atFinish && !coasting ? raceQuestion(room,me,index) : null;
  const limit = room ? questionSeconds(room,question?.kind) : 0;
  const canAnswer = !!question && !completed && connected && isRacing && time >= 0 && !feedback && !busy && !help;
  const sending = pendingAnswer && pendingAnswer.round === roundId && pendingAnswer.index === me?.answers.length
    ? pendingAnswer : null;
  const submit = (choice: number, text?: string) => {
    if (!canAnswer || actionPending.current || !room || !me || !roundId) return;
    const index = me.answers.length;
    setPendingAnswer({ round: roundId, index, choice, remaining: Math.max(0, limit - (time - openedAt(me,room))) });
    void act('answer', { choice, text, questionIndex: index, roundId }).finally(() => setPendingAnswer(null));
  };
  function closeInvites() {
    setInviteOpen(false);
    requestAnimationFrame(() => inviteLaunch.current?.focus());
  }
  const onKey = useEffectEvent((event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (boardOpen) setBoardOpen(false);
        else if (inviteOpen && room?.phase === 'lobby') closeInvites();
        else if (help) setHelp(false);
        else if (room?.phase === 'racing' && me?.finishedAt === null) setHelp(true);
        else void exit();
      }
      if (!event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey && /^[1-4]$/.test(event.key) && canAnswer && question?.kind!=='fill' && !(event.target instanceof HTMLInputElement)) {
        event.preventDefault();
        submit(Number(event.key) - 1);
      }
      if (event.key === 'Tab') {
        const focusable = Array.from(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), summary') ?? []);
        if (!focusable.length) return;
        const first = focusable[0], last = focusable.at(-1)!;
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
  });
  useEffect(() => {
    const key = (event: KeyboardEvent) => onKey(event);
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);

  const ranking = room ? standings(room, Math.max(0, time)) : [];
  const isHost = !!session && session.playerId === room?.hostId;
  const isPractice = room?.format === 'practice';
  const inLobby = room?.phase === 'lobby';
  const finished = !!me && me.finishedAt !== null;
  const audioIds = room?.round?.order.join('|');
  useEffect(() => {
    if (!audioIds) return;
    const order=audioIds.split('|');
    const clips = competitionQuestions(mode,level).filter(q=>q.audio && order.includes(q.id)).map(q=>{
      const clip = new Audio(); clip.preload='auto'; clip.src=q.audio!; return clip;
    });
    return () => { for (const clip of clips) { clip.removeAttribute('src'); clip.load(); } };
  },[audioIds,mode,level]);
  const practiceOrder = room?.format === 'practice' ? room.round?.order : undefined;
  const practiceSeen = me ? me.answers.length + 1 : 0;
  useEffect(() => {
    if (practiceOrder && practiceSeen) quizHistory.record(raceHistoryKey(mode, level), practiceOrder.slice(0, practiceSeen));
  }, [practiceOrder, practiceSeen, quizHistory, mode, level]);
  const remaining = room && me ? Math.max(0, limit - (Math.max(0, time) - openedAt(me,room))) : 0;
  const slots: (CompetitionMember | null)[] = Array.from({ length: 4 }, (_, i) => room?.members[i] ?? null);
  const title = room ? t(COMPETITIONS[room.mode].title) : t("Registration desk")+" · "+t(venueInfo.name);

  return (
    <section ref={root} className={`swim-race competition-arena${!room ? ' at-registration' : ''}`} role="dialog" aria-modal="true" aria-labelledby="competition-title">
      <header className="swim-header">
        <div>
          <h2 ref={heading} tabIndex={-1} id="competition-title">{title}</h2>
          <p>{room
            ? `${t(definition.subtitle)} · ${t(DIFFICULTIES[level].label)} · ${isPractice ? t('Solo practice') : `${t('Room')} ${room.code}${live ? ' · '+t('Live') : ''}`}`
            : t(invitation ? 'Race invitation' : 'Choose an event and mode')}</p>
        </div>
        <div className="swim-header-actions">
          <button onClick={() => { setBoardOpen(false); setHelp(!help); }} aria-expanded={help}>{t("How to play")}</button>
          <button disabled={busy} onClick={() => void exit()} aria-label={room && !finished ? t('Leave race') : t('Back to campus')}><Icon name="close" size={18}/></button>
        </div>
      </header>
      {!connected && <div className="competition-error" role="status">{t("Reconnecting. The race clock is still running.")}</div>}
      {help ? (
        <div className="swim-panel competition-help">
          <h3>{t("How to play")}</h3>
          <ol>
            {!room && <li>{t("Pick an event and a difficulty at the desk. Harder levels ask different questions and give you less time.")}</li>}
            {(room?.format ?? format) === 'online' && !room?.round && <>
              <li>{t("For online racing, create a room and share the code and venue. Friends join from the same venue and use the host’s difficulty. Everyone presses Ready.")}</li>
              <li>{t("The host can add bots with the + button. Empty seats fill when the race starts.")}</li>
            </>}
            <li>{t("Tap an answer or use keys 1–4. For listening questions, play the clip and choose an answer. For word gaps, type the missing word and press Check.")}</li>
            <li>{earnedDistance
              ? t('Each correct answer moves you {distance} m. A streak makes each segment faster. A miss or timeout keeps you in place, and you can retry the question later.').replace('{distance}', String(segmentMetres))
              : t('Quick correct answers increase your pace. Cross the finish line to end the race.')}</li>
            {(room?.format ?? format) === 'practice' && <li>{earnedDistance
              ? t('Answer all {n} questions correctly to post a time.').replace('{n}', String(RACE_QUESTION_COUNT))
              : t('Answer at least {n} questions correctly to post a time.').replace('{n}', String(RECORD_MIN_CORRECT))} {t("The board keeps your fastest time for each event and level.")}</li>}
          </ol>
          {isRacing && <p role="status">{t('The race clock keeps running while this guide is open.')}</p>}
          <button className="swim-primary" onClick={() => setHelp(false)}>{t(isRacing ? 'Back to race' : 'Got it')}</button>
        </div>
      ) : boardOpen ? (
        <CompetitionRecordBoard key={`${mode}-${level}`} mode={mode} difficulty={level} avatar={avatar} nickname={name} onBack={() => setBoardOpen(false)}/>
      ) : !room && invitation ? (
        <div className="swim-panel competition-desk invited-registration">
          <h3>{t(COMPETITIONS[invitation.mode].title)}</h3>
          <p>{t('Host')} · <strong>{invitation.hostName}</strong></p>
          <p>{t('Room code')} · <strong className="invited-code">{invitation.code}</strong></p>
          <p>{t('Join your friend, then press Ready in the lobby.')}</p>
          {error && <p className="race-inline-error" role="alert">{t(error)}</p>}
          <div className="swim-result-actions">
            <button className="swim-primary" disabled={busy} onClick={() => resume?.code === invitation.code ? resumeSeat(resume) : void enter('join')}>
              {t(resume?.code === invitation.code ? 'Resume previous race' : 'Join room')} <Icon name="arrow" size={16}/>
            </button>
            <button disabled={busy} onClick={() => { onBrowseEvents(); setCode(''); setError(''); }}>{t('Other events')}</button>
          </div>
        </div>
      ) : !room ? (
        <div className="swim-panel competition-desk">
          <fieldset className="race-event-picker">
            <legend>{t("Event")}</legend>
            {events.map(event => <button key={event} aria-pressed={selected === event} onClick={() => setSelected(event)} disabled={busy}>
              <Icon name={venueInfo.icon} size={18}/><span><strong>{t(COMPETITIONS[event].title)}</strong><small>{t(COMPETITIONS[event].subtitle)}</small></span>
              {selected === event && <Icon name="check" size={15}/>}
            </button>)}
          </fieldset>
          <fieldset className="race-format-picker">
            <legend>{t("Mode")}</legend>
            <button aria-pressed={format === 'practice'} onClick={() => setFormat('practice')} disabled={busy}><Icon name="user" size={17}/> {t("Solo practice")}</button>
            <button aria-pressed={format === 'online'} onClick={() => setFormat('online')} disabled={busy}><Icon name="trophy" size={17}/> {t("Race with friends")}</button>
          </fieldset>
          <label className="race-level">{t("Difficulty")}
            <select value={difficulty} onChange={event => setDifficulty(event.target.value as RaceDifficulty)} disabled={busy}>
              {DIFFICULTY_IDS.map(id => {
                const item = DIFFICULTIES[id], required = TIER_LEVEL[item.level];
                return <option value={id} key={id} disabled={cadetRank < required}>
                  {difficultyLabel(id,t)}{cadetRank < required ? ' · '+t('Level {n} required').replace('{n}',String(required)) : ''}
                </option>;
              })}
            </select>
          </label>
          <p className="level-note">{RACE_QUESTION_COUNT} {t("correct answers to finish")} {definition.distance} m · {MIXED_RACE_SETS+1} {t("multiple choice,")} {MIXED_RACE_SETS} {t("listening,")} {MIXED_RACE_SETS} {t("word gaps.")} {timingNote}.</p>
          <label className="competition-name">{t("Nickname")}
            <input maxLength={24} value={displayName} onChange={event => setDisplayName(event.target.value)} disabled={busy}/>
          </label>
          <p className="level-note">{format === 'practice' ? t('Your nickname appears on the campus record board when you qualify.') : t('Your nickname is visible to other players in your room.')}</p>
          {error && <p className="race-inline-error" role="alert">{t(error)}</p>}
          <div className="swim-result-actions">
            <button className="swim-primary" disabled={busy || !unlocked || !displayName.trim()} onClick={() => void enter(format === 'practice' ? 'practice' : 'create')}>
              {busy ? t('Connecting…') : format === 'practice' ? t('Start solo practice') : t('Create online room')} <Icon name="arrow" size={16}/>
            </button>
            <button disabled={busy} onClick={() => setBoardOpen(true)}>{t("Campus records")}</button>
          </div>
          {format === 'online' && <>
          <form className="competition-join" onSubmit={event => { event.preventDefault(); void enter('join'); }}>
            <label>{t("Join a friend’s room")}
              <input aria-label={t("Room code")} maxLength={6} value={code} onChange={event => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="ABC123" autoComplete="off" disabled={busy} aria-describedby="race-join-note"/>
            </label>
            <button disabled={busy || code.length !== 6 || !displayName.trim()}>{t("Join room")}</button>
          </form>
          <p className="level-note" id="race-join-note">{t("Joined rooms use the host’s difficulty. Reach its required level to earn the first-clear XP.")}</p>
          </>}
          {resume && <button className="resume-race" disabled={busy} onClick={() => resumeSeat(resume)}>{t("Resume previous race")}</button>}
        </div>
      ) : inLobby && inviteOpen && isHost ? (
        <RaceFriendInvites code={room.code} onClose={closeInvites}/>
      ) : inLobby ? (
        <div className="swim-panel competition-lobby">
          <div className="competition-room-code">
            <div><small>{t('Invite your friends to')} {t(definition.venue)}</small><strong>{room.code}</strong></div>
            <button onClick={async () => {
              try { await navigator.clipboard.writeText(room.code); setCopyState('copied'); }
              catch { setCopyState('manual'); }
            }}>{t(copyState === 'copied' ? 'Copied' : 'Copy code')}</button>
          </div>
          {copyState === 'manual' && <p role="status">{t('Share the six characters shown above with your friend.')}</p>}
          <label className="race-level">{t("Room difficulty")}
            <select value={room.difficulty} disabled={!isHost || busy || !connected}
              onChange={event => void act('difficulty', { difficulty: event.target.value })}>
              {DIFFICULTY_IDS.map(id => {
                const item = DIFFICULTIES[id], required = TIER_LEVEL[item.level];
                return <option key={id} value={id} disabled={isHost && cadetRank < required}>
                  {difficultyLabel(id,t)}{isHost && cadetRank < required ? ' · '+t('Level {n} required').replace('{n}',String(required)) : ''}
                </option>;
              })}
            </select>
          </label>
          <p className="level-note">{t(DIFFICULTIES[level].topic)} · {timingNote}</p>
          <div className="competition-seats">
            {slots.map((member, index) => member ? (
              <div key={member.id} className="competition-seat">
                <span aria-hidden="true" className={`cadet-portrait avatar-${member.avatar===1?1:0}`} style={{boxShadow:`0 0 0 2px ${member.colour}`}}/>
                <strong>{member.name}{member.id === session?.playerId ? ' '+t('(you)') : ''}</strong>
                <small>{member.kind === 'bot' ? t('Bot')+' · '+t('Ready') : member.ready ? t('Ready') : t('Not ready')}</small>
                {isHost && member.kind === 'bot' && <button aria-label={t('Remove {name}').replace('{name}',()=>member.name)} disabled={busy} onClick={() => void act('remove', { playerId: member.id })}><Icon name="close" size={14}/></button>}
              </div>
            ) : (
              <button key={index} disabled={!isHost || busy} className="competition-add-bot" aria-label={t('Add bot to seat {n}').replace('{n}',String(index + 1))} onClick={() => void act('add-bot')}><Icon name="plus" size={22}/>{isHost ? t('Add bot') : t('Empty seat')}</button>
            ))}
          </div>
          {isHost && <button ref={inviteLaunch} className="competition-invite-friends" onClick={() => setInviteOpen(true)}><Icon name="users" size={17}/> {t("Invite friends")}</button>}
          <p className="swim-help">{t("If the host changes the difficulty, other players must press Ready again.")}</p>
          {error && <p className="race-inline-error" role="alert">{t(error)}</p>}
          <div className="swim-result-actions">
            <button disabled={busy} onClick={() => void act('ready', { ready: !me?.ready, difficulty: room.difficulty })}>{me?.ready ? t('Ready')+' ✓' : t('Ready')}</button>
            {isHost ? <button className="swim-primary" disabled={busy || room.members.some(member => member.kind === 'human' && !member.ready)} onClick={() => void act('start')}>{t("Start race")}</button>
              : <span>{t("Waiting for the host to start…")}</span>}
          </div>
        </div>
      ) : finished && me ? (
        <div className="swim-panel swim-results">
          <h3>{t(isPractice ? 'Practice complete' : room.phase === 'finished' && ranking[0]?.id === me.id ? 'You won!' : 'Finish line reached!')}</h3>
          <p>{me.answers.filter(answer => answer.correct).length}/{me.answers.length} {t('correct answers')} · {t('Best streak')} {bestStreak} · {me.finishedAt?.toFixed(3)} s</p>
          {isPractice ? <p className="practice-record" role="status">{t(room.record ? recordMessages[room.record] : 'Checking your time…').replace('{n}', String(RECORD_MIN_CORRECT))}</p> : (
            <ol className="swim-finish-list">{ranking.map(member => <li key={member.id}><span>{member.name}{member.kind === 'bot' ? ' · Bot' : ''}</span><strong>{member.finishedAt === null ? `${member.metres.toFixed(1)} m` : `${member.finishedAt.toFixed(3)} s`}</strong></li>)}</ol>
          )}
          {online && (together
            ? <p>{t(threeEach ? 'Team missions complete.' : 'Team finish recorded. For Team English, each partner needs a streak of 3 in the same race.')}</p>
            : room.members.some(member => member.id !== me.id && member.kind === 'human' && !member.botAssisted)
              && room.phase === 'racing' && <p>{t('Stay here until your teammate finishes to earn team credit.')}</p>)}
          {room.round && <RaceAnswerReview key={room.round.id} room={room} member={me} words={writtenReview.words(room.round.id, me.id)}/>}
          {error && <p className="race-inline-error" role="alert">{t(error)}</p>}
          {isPractice ? <div className="swim-result-actions">
            <button className="swim-primary" disabled={busy} onClick={() => void exit(true)}>{t("Back to registration")}</button>
            <button disabled={busy} onClick={() => setBoardOpen(true)}>{t("Campus records")}</button>
          </div> : room.phase === 'finished'
            ? (isHost ? <button className="swim-primary" disabled={busy} onClick={() => void act('lobby')}>{t("Return everyone to lobby")}</button> : <p>{t('Waiting for the host to open the next lobby.')}</p>)
            : <p>{t('Other players are still racing. You can review your answers.')}</p>}
          <button className="practice-text-action race-leave-result" disabled={busy} onClick={() => void exit()}>{t('Back to campus')}</button>
        </div>
      ) : isRacing && me ? (
        <>
          <ol className="swim-standings" aria-label={t('Live race positions')}>{ranking.map((member, index) => (
            <li key={member.id} style={{ '--swim-color': member.colour } as React.CSSProperties}>
              <span>{index + 1}</span><strong>{member.id === me.id ? t('You') : member.name}</strong><small>{member.metres.toFixed(1)} / {definition.distance} m</small>
            </li>
          ))}</ol>
          {time < 0 && <div className="swim-countdown">{Math.ceil(-time)}<small>{t("Get ready")}</small></div>}
          {question ? <div className="swim-panel swim-question">
            <div className="swim-question-meta">
              <span>{question.kind==='listen'?t('Listening'):question.kind==='fill'?t('Word gap'):t('Multiple choice')} · {earnedDistance ? `${correctCount}/${room.round!.order.length} ${t('correct answers')}` : `${index+1}${room.round?.fixed ? ' / '+room.round.order.length : ''}`}</span>
              <strong className={pace>1?'race-pace-active':undefined}>
                {pace>1 ? `${last!.streak} ${t('in a row')} · ×${pace} ${t('pace')}` : last?.streak===1 ? t('1 more to speed up') : t('2 in a row to speed up')}
              </strong>
            </div>
            <progress max={limit} value={feedback ? limit : sending?.remaining ?? remaining} aria-label={t("Question time remaining")}/>
            <h3 lang="en">{question.sentence}</h3>
            {question.audio && <audio key={index} onLoadedMetadata={e=>{e.currentTarget.playbackRate=settings.pace==='slow'?.82:1;}} aria-label={t("Play the listening question")} controls autoPlay={!feedback && !help} preload="auto" src={question.audio}/>}
            {question.kind==='fill' ? <form className="race-word-gap" key={index} onSubmit={e=>{
              e.preventDefault();
              const value=String(new FormData(e.currentTarget).get('word')??'').trim();
              if(value) submit(-1,value);
            }}>
              <input name="word" aria-label={t("Missing English word")} placeholder={t("Type the missing word")} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={80} required disabled={!canAnswer}/>
              <button type="submit" disabled={!canAnswer}>{t("Check")}</button>
            </form> : <div className="swim-choices" lang="en">{question.choices.map((choice, i) => (
              <button key={`${question.id}-${i}`} disabled={!canAnswer}
                className={sending?.choice === i ? 'is-sending' : feedback && !feedback.correct && feedback.choice === i ? 'is-wrong' : ''}
                onClick={() => submit(i)}><kbd>{i + 1}</kbd>{choice}</button>
            ))}</div>}
            <div className="swim-feedback" aria-live="polite">{feedback
              ? <strong>{feedback.correct && earnedDistance ? `+${segmentMetres} m · ${feedback.streak} ${t('in a row')}` : feedback.correct ? `${t('Speed boost')} · ${feedback.streak} ${t('in a row')}` : feedback.choice === null && earnedDistance ? t('Time’s up · retry this question later') : earnedDistance ? t('Stay here · retry this question later') : t('Streak reset · normal pace')}</strong>
              : <p>{t(error) || (sending ? t('Checking your answer…') : time < 0 ? t('The first question opens when the race starts.') : t('{n} s left').replace('{n}',String(Math.ceil(remaining))))}</p>}
            </div>
          </div> : <div className="swim-panel swim-question" role="status">
            <h3>{atFinish ? t('Finish line reached!') : t('Final stretch')}</h3>
            <p>{atFinish ? t('Recording your time…') : t('All questions answered. Your racer will keep moving at the current pace until the finish.')}</p>
          </div>}
        </>
      ) : null}
    </section>
  );
}
