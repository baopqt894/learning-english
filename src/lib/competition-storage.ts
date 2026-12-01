import { MongoServerError } from 'mongodb';
import { openedAt } from './competition-engine.ts';
import { planSeatAnswers } from './race-seat-answers.ts';
import { createRoomChangeFeed } from './room-change-feed.ts';
import { createCompetitionEngine, ROOM_IDLE_MS, RoomError, seatHash, type Room } from './competition-server.ts';
import { campusDatabase } from './mongodb.ts';

type StoredRoom = Omit<Room, 'accountSeats' | 'tokens' | 'seen' | 'write'> & {
  accountSeats: [string, string][];
  tokens: [string, string][];
  seen: [string, number][];
};
type RoomDocument = { _id: string; version: number; expiresAt: Date; state: StoredRoom };
let expiryIndex: Promise<string> | undefined;

async function roomsCollection() {
  const rooms = campusDatabase().collection<RoomDocument>('competition_rooms');
  expiryIndex ??= rooms.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch(error => {
    expiryIndex = undefined;
    throw error;
  });
  await expiryIndex;
  return rooms;
}

function serialize(room: Room): StoredRoom {
  const { view, profile, updated, retryAt, previousQuestions, accountSeats, tokens, seen } = room;
  return { view, profile, updated, retryAt, previousQuestions, accountSeats: [...accountSeats], tokens: [...tokens], seen: [...seen] };
}

function deserialize(state: StoredRoom): Room {
  return { ...state, accountSeats: new Map(state.accountSeats), tokens: new Map(state.tokens), seen: new Map(state.seen) };
}

const expiry = (room: Room) => new Date(room.updated + ROOM_IDLE_MS);
type Engine = ReturnType<typeof createCompetitionEngine>;
type Packet = ReturnType<Engine['roomAction']>;
type RoomAccount = string | Promise<string>;

// Answer commits may start from a recent committed document. MongoDB's version
// predicate still decides every write, including retries on other instances.
const recentRooms = new Map<string, RoomDocument>();
function remember(doc: RoomDocument) {
  if ((recentRooms.get(doc._id)?.version ?? -1) >= doc.version) return;
  recentRooms.delete(doc._id);
  recentRooms.set(doc._id, doc);
  roomFeed.publish(doc._id,doc);
  if (recentRooms.size > 128) recentRooms.delete(recentRooms.keys().next().value!);
}

async function updateRoom<T>(code: unknown, requestedAt: number, account: RoomAccount, run: (engine: Engine, now: number, accountId: string) => Promise<T>, optimistic = false) {
  const _id = typeof code === 'string' && /^[A-F0-9]{6}$/i.test(code) ? code.toUpperCase() : null;
  async function initialRead() {
    if (!_id) return null;
    const rooms = await roomsCollection();
    const filter = { _id, expiresAt: { $gt: new Date(requestedAt) } };
    const candidate = optimistic ? recentRooms.get(_id) : undefined;
    const cached = candidate && candidate.state.updated >= requestedAt - 8000 && candidate.expiresAt.getTime() > requestedAt ? candidate : undefined;
    return { rooms, filter, cached, stored: cached ?? await rooms.findOne(filter) };
  }
  // Verify the session concurrently with the first room read. Writes still
  // require both the session and the seat token owned by that account.
  const [accountId, initial] = await Promise.all([account, initialRead()]);
  if (!initial || !_id) throw missingRoom();
  const { rooms } = initial;
  for (let attempt = 0; attempt < 10; attempt++) {
    const stored: RoomDocument | null = attempt === 0 ? initial.stored : await rooms.findOne(initial.filter);
    if (!stored) throw missingRoom();
    const room = deserialize(structuredClone(stored.state));
    const map: Map<string, Room> = new Map([[_id, room]]);
    const engine = createCompetitionEngine(map);
    const now = Math.max(requestedAt, room.updated, room.view.serverNow);
    const version = room.view.revision, updated = room.updated;
    const result = await run(engine, now, accountId);
    const filter = { _id, version: stored.version, ...(optimistic && { 'state.view.round.id': stored.state.view.round?.id ?? null }) };
    if (!map.has(_id)) {
      if ((await rooms.deleteOne(filter)).deletedCount) { recentRooms.delete(_id); roomFeed.publish(_id,null); return result; }
    } else if (version === room.view.revision && updated === room.updated) {
      // A stale cached view must never reject a valid answer or authorise a read.
      if (attempt === 0 && initial.cached) continue;
      remember(stored);
      return result;
    } else {
      const next: RoomDocument = { _id, version: stored.version + 1, state: serialize(room), expiresAt: expiry(room) };
      if ((await rooms.replaceOne(filter, next)).matchedCount) {
        remember(next);
        return result;
      }
    }
  }
  throw new RoomError('The room is busy. Try that again.', 409);
}

function missingRoom() {
  return new RoomError('Room not found. Check the code or create a new room.', 404);
}

export async function loadCompetitionRoom(code: unknown, token: string, account: RoomAccount, now = Date.now()) {
  return (await updateRoom(code, now, account, async (engine, time, accountId) => {
    const view = engine.roomSnapshot(code, token, time, accountId);
    return { room: await engine.recordFinishedPractice(view, time) };
  })).room;
}

type AnswerSubmission = {
  input: Record<string, unknown>; owner: string; arrived: number;
  resolve: (packet: Packet) => void; reject: (error: unknown) => void;
};
const answerQueues = new Map<string, AnswerSubmission[]>();

async function commitAnswers(code: string, batch: AnswerSubmission[]) {
  batch.sort((a,b) => a.arrived-b.arrived);
  try {
    const cached = recentRooms.get(code);
    if (cached && cached.state.updated >= batch[0].arrived - 8000) {
      const plan = planSeatAnswers(deserialize(cached.state),batch);
      if (plan) {
        const rooms = await roomsCollection();
        // Compare each seat, credential and preceding answer, so a concurrent
        // answer in another lane never forces a retry. The returned document
        // contains every lane as actually committed, including concurrent writes.
        const doc = await rooms.findOneAndUpdate(
          { _id:code, expiresAt:{ $gt:new Date(batch[0].arrived) }, ...plan.match },
          { $push: plan.append, $inc: { version:1, 'state.view.revision':batch.length },
            $max: { ...plan.maximum, 'state.updated':plan.now, 'state.view.serverNow':plan.now,
              expiresAt:new Date(plan.now + ROOM_IDLE_MS) } },
          { returnDocument:'after' },
        );
        if (doc) {
          remember(doc);
          for (const entry of batch) entry.resolve({room:doc.state.view});
          return;
        }
      }
    }
    // Retry the entire group on a version conflict across Function instances.
    // Acknowledge each answer only after its authoritative state has committed.
    const outcomes = await updateRoom(code,batch[0].arrived,batch[0].owner,async(engine,now) => {
      const results = [];
      for (const entry of batch) {
        try {
          const packet = engine.roomAction(entry.input,Math.max(now,entry.arrived),entry.owner);
          packet.room = await engine.recordFinishedPractice(packet.room,Math.max(now,entry.arrived));
          results.push({packet});
        } catch (error) {
          if (!(error instanceof RoomError)) throw error;
          results.push({error});
        }
      }
      return results;
    }, true);
    for (const [index,result] of outcomes.entries()) {
      if (result.packet) batch[index].resolve(result.packet);
      else batch[index].reject(result.error);
    }
  } catch (error) { for (const entry of batch) entry.reject(error); }
}

async function queueAnswer(input: Record<string, unknown>, account: RoomAccount, arrived: number) {
  const owner = await account;
  if (typeof input.code !== 'string' || !/^[A-F0-9]{6}$/i.test(input.code)) throw missingRoom();
  const code = input.code.toUpperCase();
  return new Promise<Packet>((resolve,reject) => {
    let batch = answerQueues.get(code);
    if (!batch) {
      batch = [];
      answerQueues.set(code,batch);
      const current = batch;
      setTimeout(() => {
        answerQueues.delete(code);
        void commitAnswers(code,current);
      },8);
    }
    batch.push({input,owner,arrived,resolve,reject});
  });
}

export async function changeCompetitionRoom(input: Record<string, unknown>, account: RoomAccount, now = Date.now()) {
  if (input.action === 'answer') return queueAnswer(input,account,now);
  if (input.action !== 'create' && input.action !== 'practice') {
    return updateRoom(input.code, now, account, async (engine, time, accountId) => {
      const result = engine.roomAction(input, time, accountId);
      return { ...result, room: await engine.recordFinishedPractice(result.room, time) };
    });
  }
  const [accountId, rooms] = await Promise.all([account, roomsCollection()]);
  for (let attempt = 0; attempt < 5; attempt++) {
    const map = new Map<string, Room>();
    const packet = createCompetitionEngine(map).roomAction(input, now, accountId);
    const _id = packet.room.code, room = map.get(_id)!;
    try {
      await rooms.insertOne({ _id, version: 0, expiresAt: expiry(room), state: serialize(room) });
      return packet;
    } catch (error) {
      if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
    }
  }
  throw new RoomError('Could not reserve a room code. Try again.', 503);
}

const roomFeed = createRoomChangeFeed<RoomDocument>(async versions => {
  const rooms = await roomsCollection();
  return rooms.find({ $or: versions.map(({code,version}) => ({
    _id: code, version: { $gt: version },
  })) }).toArray();
}, 350, doc => {
  const room = doc.state.view;
  if (room.phase !== 'racing' || room.round?.swimPacing !== 3 || room.members.some(m=>m.kind==='bot')) return 0;
  // Between earned segments no human can submit yet. The animation uses
  // the committed timestamps and needs no network refresh during that gap.
  const next = Math.min(...room.members.filter(m=>m.finishedAt === null).map(m=>openedAt(m,room)));
  return Math.min(Date.now()+750, room.round.startedAt + 3000 + next*1000);
});

/** Verify the seat again before sending any new snapshot to a connected player. */
export function watchCompetitionRoom(
  code: string, token: string, accountId: string, signal: AbortSignal,
  onChange: (room: Room['view'] | null, seenAt?: number) => void,
) {
  const hash = seatHash(token);
  roomFeed.subscribe(code,signal,doc => {
    const state = doc?.state;
    if (!state) { onChange(null); return; }
    const seat = state.tokens.find(([, tokenHash]) => tokenHash === hash)?.[0];
    if (!seat || !state.accountSeats.some(([id, owner]) => id === seat && owner === accountId)) {
      onChange(null);
      return;
    }
    remember(doc);
    onChange(state.view,state.seen.find(([id])=>id===seat)?.[1]);
  },recentRooms.get(code));
}

/** A room invitation may only point to an open lobby owned by its sender. */
export async function invitableRace(code: unknown, sender: string, recipient: string, now: number) {
  if (typeof code !== 'string' || !/^[A-F0-9]{6}$/i.test(code)) throw missingRoom();
  const rooms = await roomsCollection();
  const stored = await rooms.findOne({ _id: code.toUpperCase(), expiresAt: { $gt: new Date(now) } });
  const room = stored?.state.view;
  const seats = stored?.state.accountSeats ?? [];
  const host = room?.members.find(member => member.id === room.hostId);
  if (!host || room?.format !== 'online' || room.phase !== 'lobby'
      || !seats.some(([seat, account]) => seat === room.hostId && account === sender))
    throw new RoomError('This lobby is no longer open for invitations.', 409);
  if (seats.some(([, account]) => account === recipient))
    throw new RoomError('This friend already has a seat in the lobby.', 409);
  if (room.members.every(member => member.kind === 'human') && room.members.length >= 4)
    throw new RoomError('This lobby is full.', 409);
  return { code: room.code, mode: room.mode, hostId: room.hostId, hostName: host.name };
}
