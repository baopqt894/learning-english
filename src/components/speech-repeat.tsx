'use client';
import { useStudent } from './student-support';

import { useEffect, useState, type FormEvent } from 'react';
import { matchesSpokenAnswer } from '@/lib/speaking-answer';
import { createEnglishMicrophone, micMessages, type MicPhase } from '@/lib/english-microphone';
import { Icon } from './icon';

export function SpeechRepeat({ expected, ready, playback, passed, checkedReply, onUnconfirmedEdit, onAnswer, onMicrophone }: {
  checkedReply?: {mode:'mic'|'typed'; text:string};
  onUnconfirmedEdit?: (dirty:boolean)=>void;
  expected: string; ready: boolean; playback: boolean; passed: boolean;
  onAnswer: (transcript: string, mode: 'mic' | 'typed') => void; onMicrophone: (active: boolean) => void;
}) {
  const { t } = useStudent();
  const [phase, setPhase] = useState<MicPhase>('idle');
  const [message, setMessage] = useState('');
  const [typed, setTyped] = useState(false);
  const [draft, setDraft] = useState(checkedReply?.mode==='typed' ? checkedReply.text : '');
  const [heard, setHeard] = useState(checkedReply?.mode==='mic' ? checkedReply.text : '');
  const [partial, setPartial] = useState('');
  const [capture] = useState(createEnglishMicrophone);
  useEffect(() => () => capture.cancel(), [capture]);

  function editDraft(text: string) {
    setDraft(text);
    onUnconfirmedEdit?.(!!checkedReply && text.trim() !== checkedReply.text);
  }

  function start() {
    if (!ready || playback || passed) return;
    setMessage('');
    setPartial('');
    capture.start({
      phase: value => { setPhase(value); onMicrophone(value !== 'idle'); },
      complete: text => matchesSpokenAnswer(expected, text),
      preview: setPartial,
      error: (reason, partialText) => {
        setMessage(micMessages[reason] ?? micMessages.interrupted);
        if (partialText) {
          const words = partialText.slice(0,350);
          if (draft.trim() && draft !== checkedReply?.text && draft !== words) {
            setPartial(words);
          } else {
            editDraft(words);
            setPartial('');
          }
        }
        if (partialText || ['unavailable','not-allowed','service-not-allowed','audio-capture','language-not-supported'].includes(reason)) setTyped(true);
      },
      words: alternatives => {
        const transcript = (alternatives.find(item => matchesSpokenAnswer(expected, item)) ?? alternatives[0]).slice(0,350);
        setDraft('');
        setTyped(false);
        onUnconfirmedEdit?.(false);
        setHeard(transcript);
        onAnswer(transcript, 'mic');
      },
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ready && phase === 'idle' && draft.trim() && !passed) { onUnconfirmedEdit?.(false); setHeard(''); setMessage(''); setPartial(''); onAnswer(draft.trim(), 'typed'); }
  }

  if (passed && !heard) return null;
  return <div className="practice-repeat">
    {!passed && <div className="practice-repeat-actions">
      <button className="practice-audio-button" type="button"
        disabled={(!ready || playback) || phase === 'checking'}
        onClick={phase === 'idle' ? start : capture.stop}>
        <Icon name="mic" size={18}/>
        {phase === 'starting' ? t('Cancel mic') : phase === 'listening' ? t('Finish speaking') : phase === 'checking' ? t('Checking…') : t('Use microphone')}
      </button>
      <button className="practice-text-action" type="button" disabled={!ready}
        aria-expanded={typed} onClick={() => {
          capture.cancel();
          onUnconfirmedEdit?.(!typed && !!checkedReply && draft.trim()!==checkedReply.text);
          setTyped(!typed);
        }}>{typed ? t('Hide typing') : t('Type instead')}</button>
    </div>}
    {phase !== 'idle' && <p role="status">{phase === 'listening' ? t('Listening… repeat the whole message.') : phase === 'checking' ? t('Checking the words you said…') : t('Waiting for microphone access…')}</p>}
    {phase !== 'idle' && partial && <p className="practice-heard">{t('Heard')} · <span lang="en">{partial}</span></p>}
    {message && <p className="practice-mic-error" role="status">{t(message)}</p>}
    {phase === 'idle' && heard && <p className="practice-heard">{t('Heard')} · <span>{heard}</span></p>}
    {!typed && !passed && phase === 'idle' && !message && !heard && <p className="practice-mic-note">{t("Your browser may use an online service to recognise your voice.")}</p>}
    {typed && !passed && <form className="practice-fill" onSubmit={submit}>
      <label htmlFor="practice-repeat-text">{t("Repeat the message in writing")}</label>
      {message && partial && phase==='idle' && <div className="practice-heard">
        <span lang="en">{partial}</span> <button type="button" className="practice-text-action" onClick={() => {
          editDraft(partial); setPartial('');
        }}>{t('Use the words I said')}</button>
      </div>}
      <textarea disabled={phase !== 'idle'} id="practice-repeat-text" value={draft} onChange={event => editDraft(event.target.value)}
        rows={3} maxLength={350} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done"/>
      <button type="submit" className="practice-primary" disabled={!ready || phase !== 'idle' || !draft.trim()}>{t("Check answer")}</button>
    </form>}
  </div>;
}
