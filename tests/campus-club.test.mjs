import assert from 'node:assert/strict';
import test from 'node:test';
import { freshProgress, restoreProgress, earnedXP } from '../src/lib/game.ts';
import {
  adoptCompanion,
  companionGrowth,
  restoreCompanion,
  speciesList,
} from '../src/lib/campus-companion.ts';
import { classroomDaily } from '../src/lib/daily-missions.ts';
import { petArea, PETS } from '../src/lib/pet-care.ts';
import { songScore, restoreSongBest } from '../src/lib/music-room-song.ts';
import { completeChallenge, challengeXP } from '../src/lib/challenge-xp.ts';

test('companion adoption unlocks at level five and grows only on subsequent XP', () => {
  assert.equal(adoptCompanion('dog', 599), undefined);
  const pet = adoptCompanion('cat', 600);
  assert.equal(adoptCompanion('dog', 700, pet), pet);
  assert.deepEqual(companionGrowth(pet, 749), { level: 1, progress: 149 });
  assert.deepEqual(companionGrowth(pet, 750), { level: 2, progress: 0 });
  for (const species of speciesList) {
    const adopted = adoptCompanion(species, 600);
    assert.deepEqual(restoreCompanion(adopted, 1050), adopted);
    assert.deepEqual(
      [0, 150, 300, 450, 750].map((delta) => companionGrowth(adopted, 600 + delta).level),
      [1, 2, 3, 4, 4],
    );
  }
  assert.equal(speciesList.length, 6);
  assert.equal(restoreCompanion({ ...pet, adoptedAtXP: 590 }, 900), undefined);
  assert.equal(restoreCompanion(pet, 490), undefined);
  const save = {
    ...freshProgress(),
    name: 'Student',
    completed: [0, 1, 2, 3, 4, 5],
    challenges: ['song/twinkle'],
  };
  save.companion = adoptCompanion('dog', earnedXP(save));
  assert.ok(save.companion);
  assert.deepEqual(restoreProgress(JSON.stringify(save)).companion, save.companion);
  assert.equal(restoreProgress(JSON.stringify(freshProgress())).companion, undefined);
});
test('song scores include cloze and first clear cannot pay XP twice', () => {
  assert.equal(songScore(['little', ' ARE ', 'wrong', 'A diamond']), 3);
  assert.equal(restoreSongBest(5), undefined);
  assert.equal(restoreSongBest(0), 0);
  const clear = completeChallenge(undefined, 'song/twinkle');
  assert.equal(clear, completeChallenge(clear, 'song/twinkle'));
  assert.equal(challengeXP(clear), 40);
});

test('daily classroom credit requires a passing attempt and is earned only once', () => {
  const day = 20_000;
  for (const [score, total] of [[0, 4], [2, 4], [74, 100], [0, 0]]) {
    assert.equal(classroomDaily(undefined, day, score, total), undefined);
  }
  const passed = classroomDaily(undefined, day, 3, 4);
  assert.deepEqual(passed.completed, ['practice']);
  assert.equal(classroomDaily(passed, day, 75, 100), passed);
  assert.equal(classroomDaily(passed, day + 1, 0, 4), passed);
});

test('each animal care station uses the care list for its own area', () => {
  assert.deepEqual(Object.keys(PETS).filter(id => petArea(id) === 'fish-pond'), ['fish']);
  assert.deepEqual(Object.keys(PETS).filter(id => petArea(id) === 'livestock'), ['chickens', 'pigs', 'goats', 'ducks']);
});
