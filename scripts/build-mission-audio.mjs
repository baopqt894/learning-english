// Offline asset build. Install kokoro-js@1.2.1 in a separate tools directory
// and set CAMPUS_KOKORO_MODULE to its absolute dist/kokoro.js path if needed.
// Node and ffmpeg are required. No synthesis code is shipped to the browser.
import { mkdtemp, mkdir, readFile, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { MISSION_EXERCISES } from '../src/lib/mission-exercises.ts';
import { SPEAKING_MISSIONS } from '../src/lib/speaking-missions.ts';
import { listeningBank } from '../src/lib/listening-lab.ts';
import { competitionQuestions, COMPETITION_IDS, DIFFICULTY_IDS } from '../src/lib/competition-catalog.ts';

const { KokoroTTS } = await import(process.env.CAMPUS_KOKORO_MODULE || 'kokoro-js');
const root = fileURLToPath(new URL('../public/', import.meta.url));
const clips = JSON.parse(await readFile(new URL('../src/lib/narration-clips.json', import.meta.url), 'utf8'));
const jobs = new Map();
for (const event of COMPETITION_IDS)
  for (const tier of DIFFICULTY_IDS) {
    for (const q of competitionQuestions(event, tier)) if (q.audio) jobs.set(q.audio, q.explanation);
  }
const speaking = new Set();
for (const bank of [MISSION_EXERCISES, SPEAKING_MISSIONS]) {
  for (const item of Object.values(bank).flat()) {
    if (!item.transcript) continue;
    const path = '/mission-audio/' + item.id + '.mp3';
    jobs.set(path, item.transcript);
    if (bank === SPEAKING_MISSIONS) speaking.add(path);
  }
}
for (const q of listeningBank) jobs.set('/mission-audio/' + q.id + '.mp3', q.line);
for (const [line, path] of Object.entries(clips)) jobs.set(path, line);

const model = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
  dtype: 'q8',
  device: 'cpu',
});
const temp = await mkdtemp(join(tmpdir(), 'campus-voice-'));
const wav = join(temp, 'line.wav');
try {
  let index = 0;
  for (const [path, text] of jobs) {
    const voice = index++ % 3 === 1 ? 'am_michael' : 'af_heart';
    if (process.argv.includes('--speaking-only') && !speaking.has(path)) continue;
    const output = join(root, path);
    await mkdir(dirname(output), { recursive: true });
    const clip = await model.generate(text, { voice, speed: 0.97 });
    await clip.save(wav);
    const pending = output + '.pending.mp3';
    execFileSync('ffmpeg', [
      '-loglevel',
      'error',
      '-y',
      '-i',
      wav,
      '-af',
      'loudnorm=I=-18:TP=-1.5:LRA=9',
      '-ar',
      '24000',
      '-b:a',
      '64k',
      pending,
    ]);
    await rename(pending, output);
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}
