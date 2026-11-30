import test from 'node:test';
import assert from 'node:assert/strict';
import {createEnglishMicrophone} from '../src/lib/english-microphone.ts';

function browser(t) {
  const document = new EventTarget();
  const sessions = [];
  class Recognizer {
    constructor() { sessions.push(this); }
    start() { this.onstart?.(); }
    stop() {}
    abort() { this.aborted = true; this.onend?.(); }
  }
  globalThis.document = document;
  globalThis.window = {isSecureContext:true, SpeechRecognition:Recognizer, setTimeout};
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  const capture = createEnglishMicrophone();
  const phases = [], errors = [], words = [];
  const start = () => capture.start({phase:p=>phases.push(p), error:e=>errors.push(e), words:w=>words.push(w)});
  const result = value => ({resultIndex:0,results:[[{transcript:value}]]});
  t.after(capture.cancel);
  return {capture, sessions, phases, errors, words, start, result};
}

test('late callbacks from a cancelled mic cannot overwrite typed words or the next recording', t => {
  const b = browser(t);
  b.start();
  const first = b.sessions[0];
  const staleResult = first.onresult, staleEnd = first.onend;
  b.capture.cancel();
  b.start();
  staleResult(b.result('from the previous exercise'));
  staleEnd();
  assert.deepEqual(b.words, []);
  const second = b.sessions[1];
  b.capture.stop();
  second.onresult(b.result('new spoken answer'));
  assert.deepEqual(b.phases,['starting','listening','idle','starting','listening','checking','idle']);
  assert.deepEqual(b.words,[['new spoken answer']]);
  assert.deepEqual(b.errors,[]);
  assert.ok(first.aborted && second.aborted);
});

test('mic failures and a hidden tab release capture and allow a new attempt', t => {
  const b = browser(t);
  for (const reason of ['not-allowed','no-speech','network']) {
    b.start();
    b.sessions.at(-1).onerror({error:reason});
    assert.equal(b.phases.at(-1),'idle');
  }
  b.start();
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.ok(b.sessions.at(-1).aborted);
  assert.deepEqual(b.errors,['not-allowed','no-speech','network']);
  window.SpeechRecognition = class { constructor() {throw Error('service unavailable');} };
  b.start();
  assert.equal(b.errors.at(-1),'start');
  assert.deepEqual(b.words,[]);
});

test('finishing without a browser result times out and can be retried', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const b = browser(t);
  b.start();
  b.capture.stop();
  t.mock.timers.tick(5000);
  assert.equal(b.errors.at(-1),'timeout');
  assert.ok(b.sessions[0].aborted);
  b.start();
  b.sessions[1].onresult(b.result('second try'));
  assert.deepEqual(b.words,[['second try']]);
});
