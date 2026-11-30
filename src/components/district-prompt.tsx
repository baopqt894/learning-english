"use client";
import { speakEnglish, stopClassroomVoice } from '@/lib/classroom-voice';
import { useStudent } from './student-support';
import {useEffect,useRef,useState} from 'react';
import {Icon} from './icon';
import type {DistrictFrame} from '@/lib/campus-districts-layout';
import { BALANCE_TIERS } from '@/lib/balance-challenge';
import { ENGLISH_TIERS, TIER_LEVEL, type EnglishTier } from '@/lib/cadet-tiers';

function BalancePrompt({frame,level,tier,onTier,onStart,onAnswer,onCancel}:{
  frame:DistrictFrame;level:number;tier:EnglishTier;onTier:(tier:EnglishTier)=>void;
  onStart:()=>void;onAnswer:(answer:string)=>void;onCancel:()=>void;
}) {
  const { t, settings } = useStudent();
  const run = frame.balance?.run;
  const stage = run?.stage;
  const config = BALANCE_TIERS[tier];
  const question = run?.questions[run.index];
  const active = stage?.kind === 'quiz' || stage?.kind === 'walk' || stage?.kind === 'fall';
  const heading = useRef<HTMLParagraphElement>(null);
  const questionIndex = stage?.kind === 'quiz' ? run!.index : -1;
  useEffect(() => { if (questionIndex >= 0) heading.current?.focus(); }, [questionIndex]);
  return <aside className="district-prompt balance-prompt" lang={settings.language} aria-label={t(frame.title)}>
    <div className="district-prompt-heading">
      <strong>{t(frame.title)}</strong>
      {active && <button className="balance-close" type="button" aria-label={t("Leave balance challenge")} onClick={onCancel}><Icon name="close" size={18}/></button>}
    </div>
    {stage?.kind === 'quiz' && question ? <>
      <div className="balance-quiz-meta"><span>{t("Question")} {run!.index + 1} / {run!.questions.length} · {run!.tier}</span><strong>{frame.balance!.remaining}s</strong></div>
      <progress className="balance-timer" aria-label={t("Time remaining")} max={BALANCE_TIERS[run!.tier].seconds} value={frame.balance!.remaining}/>
      <p lang="en" className="balance-question" tabIndex={-1} ref={heading}>{question.prompt}</p>
      <div className="balance-choices" lang="en">
        {question.choices.map((choice,i) => <button type="button" key={choice} onClick={()=>onAnswer(choice)}><kbd>{i+1}</kbd>{choice}</button>)}
      </div>
    </> : stage?.kind === 'walk' ? <p role="status">{t(run!.index ? 'Correct. Keep your balance!' : 'Stepping onto the beam…')}</p>
      : stage?.kind === 'fall' ? <p role="status">{t(stage.reason === 'timeout' ? 'Time ran out. Try the crossing again.' : 'You lost your balance. Try again.')}</p>
      : <>
        <p role={stage?.kind === 'failed' || stage?.kind === 'done' ? 'status' : undefined}>
          {stage?.kind === 'failed' ? t(stage.reason === 'timeout' ? 'Time ran out. Try the crossing again.' : 'You lost your balance. Try again.')
            : stage?.kind === 'done' ? t(frame.instruction) : t('Correct answers to cross the beam') + ' · ' + (config.positions.length - 1) + '. ' + t('A wrong answer or timeout makes you fall.')}
        </p>
        {stage?.kind === 'done' && run && <details className="balance-review">
          <summary>{t('Review your answers')}</summary>
          <ol lang="en">{run.questions.map(item=><li key={item.prompt}>
            <p>{item.prompt}</p><strong>{item.answer}</strong><p>{item.explanation}</p>
          </li>)}</ol>
        </details>}
        <label className="balance-tier">{t("Difficulty")}
          <select value={tier} onChange={event=>onTier(event.target.value as EnglishTier)}>
            {ENGLISH_TIERS.map(id=><option key={id} value={id} disabled={level < TIER_LEVEL[id]}>
              {id} · {level < TIER_LEVEL[id] ? t('Unlocks at Level') + ' ' + TIER_LEVEL[id] : BALANCE_TIERS[id].seconds + ' ' + t('seconds per question')}
            </option>)}
          </select>
        </label>
        <button type="button" className="balance-start" onClick={onStart} onKeyDown={event => {
          if (event.key.toLowerCase() === 'e' && !event.repeat) { event.preventDefault(); onStart(); }
        }}>{t(stage?.kind === 'done' ? 'Cross again' : stage ? 'Try again' : 'Start balance challenge')}<kbd>E</kbd></button>
      </>}
  </aside>;
}

export function DistrictPrompt({frame,level,balanceTier,onBalanceTier,onHold,onAnswer,onCancel}:{
  frame:DistrictFrame;level:number;balanceTier:EnglishTier;onBalanceTier:(tier:EnglishTier)=>void;
  onHold:(hold:boolean)=>void;onAnswer:(answer:string)=>void;onCancel:()=>void;
}){
  const { t, settings } = useStudent();
  const button=useRef<HTMLButtonElement>(null),[voiceStatus,setVoiceStatus]=useState('');
  const listen=()=>speakEnglish(frame.sentence,settings,{error:()=>setVoiceStatus('Audio is unavailable. Read the sentence above.')});
  useEffect(()=>()=>{onHold(false);stopClassroomVoice();},[onHold]);
  if(frame.id==='balance')return <BalancePrompt frame={frame} level={level} tier={balanceTier} onTier={onBalanceTier} onStart={()=>onHold(true)} onAnswer={onAnswer} onCancel={onCancel}/>;
  return <aside className="district-prompt" lang={settings.language} aria-label={t(frame.title)}>
    <div className="district-prompt-heading"><strong>{t(frame.title)}</strong><span>{frame.done?t('Complete'):`${frame.percent}%`}</span></div>
    <p>{t(frame.instruction)}</p>
    <blockquote><span lang="en">{frame.sentence}</span><button type="button" className="district-listen" onClick={listen} aria-label={t("Listen to the English sentence")}><Icon name="sound" size={14}/> {t("Listen")}</button></blockquote>
    <button ref={button} type="button" className="district-hold" style={{'--action-progress':`${frame.percent}%`} as React.CSSProperties}
      onPointerDown={e=>{if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);onHold(true);}}
      onPointerUp={()=>onHold(false)} onPointerCancel={()=>onHold(false)} onLostPointerCapture={()=>onHold(false)} onBlur={()=>onHold(false)}
      onKeyDown={e=>{if([' ','Enter','e','E'].includes(e.key)){e.preventDefault();if(!e.repeat)onHold(true);}}}
      onKeyUp={e=>{if([' ','Enter','e','E'].includes(e.key)){e.preventDefault();onHold(false);}}}>
      {t(frame.done?'Hold to practise again':frame.busy?frame.verb:`Hold to ${frame.verb.toLowerCase()}`)}<kbd>E</kbd>
    </button>
    <small aria-live="polite">{t(voiceStatus||(frame.done?'Practice complete. You can repeat or explore another area.':'Release early to cancel.'))}</small>
  </aside>;
}
