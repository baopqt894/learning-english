'use client';
import { useState } from 'react';
import { useStudent } from './student-support';
import { Icon } from './icon';
import {
  adoptionLevel,
  companionGrowth,
  growthStep,
  growthStages,
  speciesList,
  speciesNames,
  type Companion,
  type CompanionSpecies,
} from '@/lib/campus-companion';
import { song, songScore } from '@/lib/music-room-song';
import './place-practice.css';

export function CompanionPanel({
  level,
  xp,
  pet,
  onAdopt,
  onClose,
}: {
  level: number;
  xp: number;
  pet?: Companion;
  onAdopt: (species: CompanionSpecies) => void;
  onClose: () => void;
}) {
  const { t } = useStudent();
  const growth = pet && companionGrowth(pet, xp);
  function portrait(species: CompanionSpecies, row: number) {
    return (
      <span
        className="companion-portrait"
        aria-hidden="true"
        style={{ backgroundPosition: `${speciesList.indexOf(species) * 20}% ${(row * 100) / 3}%` }}
      />
    );
  }
  return (
    <div className="practice-backdrop">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="companion-title"
        className="practice-modal companion-panel"
      >
        <header>
          <h2 id="companion-title">{t('My companion')}</h2>
          <button onClick={onClose} aria-label={t('Close')}>
            <Icon name="close" />
          </button>
        </header>
        {pet && growth ? (
          <>
            <div className="companion-current">
              {portrait(pet.species, growth.level - 1)}
              <div>
                <h3>{t(speciesNames[pet.species])}</h3>
                <strong>
                  {t('Level')} {growth.level} · {t(growthStages[growth.level - 1])}
                </strong>
                {growth.level < growthStages.length && (
                  <p>
                    <progress aria-label={t('Companion growth')} value={growth.progress} max={growthStep} />{' '}
                    {growth.progress}/{growthStep} XP
                  </p>
                )}
              </div>
            </div>
            <p>
              {t(
                growth.level === growthStages.length
                  ? 'All three upgrades earned.'
                  : 'Earn mission XP together to help your companion grow.',
              )}
            </p>
            <ol className="companion-road">
              {growthStages.slice(1).map((stage, i) => (
                <li key={stage} aria-current={growth.level === i + 2 ? 'step' : undefined}>
                  {portrait(pet.species, i + 1)}
                  <strong>{t(stage)}</strong>
                  <small>
                    {(i + 1) * growthStep} XP {growth.level >= i + 2 ? '✓' : ''}
                  </small>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <p>
              {t(
                level < adoptionLevel
                  ? 'Reach level 5 to adopt a companion.'
                  : 'Choose a friend to follow you around campus.',
              )}
            </p>
            <div className="companion-options">
              {speciesList.map((s) => (
                <button
                  key={s}
                  disabled={level < adoptionLevel}
                  onClick={() => onAdopt(s)}
                  aria-label={t('Adopt') + ' · ' + t(speciesNames[s])}
                >
                  {portrait(s, 0)}
                  <strong>{t(speciesNames[s])}</strong>
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export function SongChallenge({
  best,
  onFinish,
  onClose,
}: {
  best?: number;
  onFinish: (score: number) => void;
  onClose: () => void;
}) {
  const { t } = useStudent();
  const [answers, setAnswers] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState(false);
  const [played, setPlayed] = useState(false);
  const q = song.questions[answers.length];
  return (
    <div className="practice-backdrop">
      <section className="practice-modal" role="dialog" aria-modal="true" aria-labelledby="song-title">
        <header>
          <div>
            <h2 id="song-title">{t('Song challenge')}</h2>
            <strong lang="en">{song.title}</strong>
          </div>
          <button onClick={onClose} aria-label={t('Close')}>
            <Icon name="close" />
          </button>
        </header>
        <p>{t('Listen to the first verse. Replay it whenever you need.')}</p>
        <audio
          style={{ width: '100%' }}
          aria-label={song.title}
          controls
          preload="metadata"
          src={song.audio}
          onPlaying={() => setPlayed(true)}
          onError={() => setError(true)}
        />
        {error && <p role="alert">{t('Audio unavailable')}</p>}
        {q ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim() || !played) return;
              const next = [...answers, draft.trim()];
              setAnswers(next);
              setDraft('');
              if (next.length === song.questions.length) onFinish(songScore(next));
            }}
          >
            <p>
              {t('Question')} {answers.length + 1}/{song.questions.length}
            </p>
            <h3 lang="en">{q.prompt}</h3>
            {q.choices ? (
              <div className="practice-choices">
                {q.choices.map((c) => (
                  <button
                    type="button"
                    aria-pressed={draft === c}
                    key={c}
                    onClick={() => setDraft(c)}
                    lang="en"
                  >
                    {c}
                  </button>
                ))}
              </div>
            ) : (
              <label className="practice-fill">
                {t('Missing word')}
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={40}
                />
              </label>
            )}
            <button className="practice-primary" disabled={!draft.trim() || !played}>
              {t(answers.length === song.questions.length - 1 ? 'Submit test' : 'Next')}
            </button>
          </form>
        ) : (
          <>
            <h3>
              {t('Test result')} · {songScore(answers)}/{answers.length}
            </h3>
            <p>
              {t('Personal best')} · {Math.max(best ?? 0, songScore(answers))}/{answers.length}
            </p>
            <details>
              <summary>{t('Review answers')}</summary>
              <ol>
                {song.questions.map((item, i) => (
                  <li key={item.prompt}>
                    <p lang="en">{item.prompt}</p>
                    {t('Your answer')} · {answers[i]}
                    <br />
                    {t('Correct answer')} · {item.answer}
                  </li>
                ))}
              </ol>
            </details>
            <button className="practice-primary" onClick={onClose}>
              {t('Back to classroom')}
            </button>
          </>
        )}
        <p>
          <small>
            <a href={song.source} target="_blank" rel="noreferrer">
              Dcoetzee · CC0
            </a>
          </small>
        </p>
      </section>
    </div>
  );
}
