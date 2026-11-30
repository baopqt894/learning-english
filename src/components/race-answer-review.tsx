'use client';

import { useRef, useState } from 'react';
import { raceQuestion, type CompetitionMember, type CompetitionRoom } from '@/lib/competition-engine';
import { useStudent } from './student-support';

export function RaceAnswerReview({room, member, words}: {
  room: CompetitionRoom;
  member: CompetitionMember;
  words: Record<number,string>;
}) {
  const { t, settings } = useStudent();
  const missed = member.answers.filter(answer => !answer.correct).length;
  const [open, setOpen] = useState(false);
  const [missedOnly, setMissedOnly] = useState(missed > 0);
  const playing = useRef<HTMLAudioElement | null>(null);
  return <details className="race-answer-review" onToggle={event => {
    if (event.target !== event.currentTarget) return;
    setOpen(event.currentTarget.open);
    if (!event.currentTarget.open) playing.current?.pause();
  }}>
    <summary>{t('Review your answers')}</summary>
    {open && <>
      {missed > 0 && <div className="race-review-filter" role="group" aria-label={t('Review your answers')}>
        <button aria-pressed={missedOnly} onClick={() => setMissedOnly(true)}>{t('Missed attempts')} ({missed})</button>
        <button aria-pressed={!missedOnly} onClick={() => setMissedOnly(false)}>{t('All attempts')} ({member.answers.length})</button>
      </div>}
      {member.answers.map((answer, index) => {
        if (missedOnly && answer.correct) return null;
        const question = raceQuestion(room, member, index);
        const correct = question.choices[question.answer];
        const given = answer.choice === null ? undefined : (question.kind === 'fill' ? words[index] : undefined) ?? question.choices[answer.choice];
        return <article key={index}>
          <small className="race-review-meta">{index + 1} · {t(question.kind === 'listen' ? 'Listening' : question.kind === 'fill' ? 'Word gap' : 'Multiple choice')} · {t(answer.correct ? 'Correct' : 'Practise')}</small>
          <strong lang="en">{question.sentence}</strong>
          {question.audio && <audio controls preload="none" src={question.audio} aria-label={t('Play the listening question')}
            onLoadedMetadata={event => { event.currentTarget.playbackRate = settings.pace === 'slow' ? .82 : 1; }}
            onPlay={event => {
              if (playing.current !== event.currentTarget) playing.current?.pause();
              playing.current = event.currentTarget;
            }}/>}
          <p>{given !== undefined ? <>{t('Your answer')} · <span lang="en">{given}</span></> : t(answer.choice === null ? 'Time ran out.' : 'Your entry did not match.')}</p>
          {!answer.correct && <p><b>{t('Correct answer')}</b> · <span lang="en">{correct}</span></p>}
          {question.audio
            ? <details className="race-review-transcript"><summary>{t('Read transcript')}</summary><p lang="en">{question.explanation}</p></details>
            : !question.sentence.startsWith(question.explanation) && <small lang="en">{question.explanation}</small>}
        </article>;
      })}
    </>}
  </details>;
}
