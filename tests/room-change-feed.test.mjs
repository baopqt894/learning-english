import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { createRoomChangeFeed } from '../src/lib/room-change-feed.ts';

function fixture() {
  const cursors = [];
  const watch = createRoomChangeFeed(() => {
    let source;
    const readable = new ReadableStream({ start(controller) { source = controller; } });
    const cursor = {
      closed: 0,
      [Symbol.asyncIterator]: () => readable[Symbol.asyncIterator](),
      close: async () => { cursor.closed++; source.close(); },
      emit: code => source.enqueue({ code }),
      fail: () => source.error(new Error('disconnected')),
    };
    cursors.push(cursor);
    return cursor;
  }, event => event.code);
  const join = code => {
    const abort = new AbortController(), events = [];
    const done = watch(code, abort.signal, event => events.push(event.code));
    return { events, done, leave: () => abort.abort() };
  };
  return { cursors, join };
}

test('concurrent race seats share one cursor, receive only their own room, and release it on last leave', async () => {
  const { cursors, join } = fixture();
  const codes = ['pool1', 'track1', 'pool2', 'track2'];
  const seats = codes.flatMap(code => Array.from({length:4}, () => join(code)));
  assert.equal(cursors.length, 1);
  for (const code of codes) cursors[0].emit(code);
  await nextTurn();
  seats.forEach((seat, i) => assert.deepEqual(seat.events, [codes[Math.floor(i / 4)]]));
  seats[0].leave();
  cursors[0].emit('pool1');
  await nextTurn();
  assert.deepEqual(seats[0].events, ['pool1']);
  assert.deepEqual(seats[1].events, ['pool1','pool1']);
  assert.equal(cursors[0].closed, 0);
  seats.slice(1).forEach(s => s.leave());
  const newSeat = join('pool1');
  assert.equal(cursors[0].closed, 1);
  cursors[1].emit('pool1');
  await Promise.all(seats.map(s => s.done));
  await nextTurn();
  assert.deepEqual(newSeat.events, ['pool1']);
  newSeat.leave();
  await newSeat.done;
});

test('interrupted room feeds release subscribers and let the next connection receive events', async () => {
  const { cursors, join } = fixture();
  const seats = [join('track'), join('pool')];
  const disconnected = seats.map(s => assert.rejects(s.done, /disconnected/));
  cursors[0].fail();
  await Promise.all(disconnected);
  const another = join('pool');
  cursors[1].emit('pool');
  await nextTurn();
  assert.deepEqual(another.events, ['pool']);
  another.leave();
  await another.done;
});
