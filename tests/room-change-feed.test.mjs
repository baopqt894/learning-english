import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { createRoomChangeFeed } from '../src/lib/room-change-feed.ts';

test('local answers push instantly to their room and one read covers all sixteen seats', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const reads = [];
  const feed = createRoomChangeFeed(async versions => {
    reads.push(versions);
    return versions.map(({code}) => ({_id:code, version:2}));
  }, 350);
  const seats = Array.from({length:16}, (_,i) => {
    const code = String(i%4), controller = new AbortController(), seen = [];
    feed.subscribe(code,controller.signal,doc=>seen.push(doc),{_id:code,version:0});
    return { code,controller,seen };
  });
  feed.publish('1',{_id:'1',version:1});
  assert.deepEqual(seats[1].seen.map(d=>d.version),[0,1]);
  assert.deepEqual(seats[0].seen.map(d=>d.version),[0]);
  seats[5].controller.abort();
  t.mock.timers.tick(350);
  await turn();
  assert.equal(reads.length,1);
  assert.equal(reads[0].length,4);
  for (const [i,s] of seats.entries()) {
    assert.ok(s.seen.every(d=>d._id===s.code));
    assert.equal(s.seen.at(-1).version,i===5?1:2);
    s.controller.abort();
  }
  t.mock.timers.tick(1000);
  assert.equal(reads.length,1);
});

test('late database responses cannot rewind a local answer or affect a reopened room', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let reply;
  const feed=createRoomChangeFeed(()=>new Promise(resolve=>{reply=resolve}),100);
  const a=new AbortController(), b=new AbortController(), c=new AbortController(), seen=[], reopened=[];
  feed.subscribe('a',a.signal,d=>seen.push(d.version));
  feed.subscribe('b',b.signal,()=>{});
  t.mock.timers.tick(100);
  feed.publish('a',{_id:'a',version:4});
  b.abort();
  feed.subscribe('b',c.signal,d=>reopened.push(d.version));
  reply([{_id:'a',version:2},{_id:'b',version:2}]);
  await turn();
  assert.deepEqual(seen,[4]);
  assert.deepEqual(reopened,[]);
  t.mock.timers.tick(100);
  reply([{_id:'b',version:3}]);
  await turn();
  assert.deepEqual(reopened,[3]);
  a.abort();c.abort();
});
