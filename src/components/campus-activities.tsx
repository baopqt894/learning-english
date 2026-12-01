'use client';
import { speakEnglish, stopClassroomVoice } from '@/lib/classroom-voice';
import { useStudent } from './student-support';
import { useEffect, useRef, useState } from 'react';
import { ACTIVITIES, ACTIVITY_IDS, academyReview, activityRounds, activityUnlocked, type ActivityAnswer, type ActivityId, type ActivityQuestion } from '@/lib/activities';
import { LEVEL_MISSIONS, LEVEL_MISSION_IDS, englishTier, type EnglishTier, type LevelMissionId } from '@/lib/cadet-tiers';
import type { QuizHistory } from '@/lib/browser-quiz-history';
import { canResumeWork, nextWorkTask, workReady } from '@/lib/fieldwork';
import type { Progress } from '@/lib/game';
import { Icon } from './icon';
import { ResidentMissionIndex } from './resident-mission-index';
import type { ResidentKind } from '@/lib/resident-missions';
import type { ZoneId } from '@/lib/campus-map';

type Props={level:number;quizHistory:QuizHistory;onLevelMission:(id:LevelMissionId)=>void;onWalkToBeam:()=>void;onWalkToResident:(id:ResidentKind)=>void;onStudy:(active:boolean)=>void;onFieldwork:(kind:'garden'|'duty')=>void;inClassroom:boolean;onStudyTravel:()=>void;progress:Progress;saveAvailable:boolean;onClose:()=>void;onTravel:(zone:ZoneId)=>void;onComplete:(id:ActivityId,answers:ActivityAnswer[],tier:EnglishTier)=>void;initial?:ActivityId};
export function CampusActivities({progress,saveAvailable,onClose,onTravel,onComplete,initial,onFieldwork,inClassroom,onStudyTravel,onStudy,level,quizHistory,onLevelMission,onWalkToBeam,onWalkToResident}:Props){
  const { t, settings } = useStudent();
 const panelRef=useRef<HTMLElement>(null);
 const [selected,setSelected]=useState<ActivityId|null>(initial||null);
 const [runTier,setRunTier]=useState<EnglishTier>(()=>englishTier(level));
 const [run,setRun]=useState<ReturnType<typeof activityRounds>|null>(null);
 const [answers,setAnswers]=useState<ActivityAnswer[]>([]);
 const [choice,setChoice]=useState<string|null>(null);
 const [done,setDone]=useState(false);
 const [earned,setEarned]=useState(0);
 const [voiceNotice,setVoiceNotice]=useState('');
 useEffect(()=>{panelRef.current?.scrollTo(0,0);},[selected,run,answers.length,done]);
 const activity=selected?ACTIVITIES[selected]:null;
 const work = selected && selected !== 'academy' ? selected : null;
 const resuming = !!work && canResumeWork(progress.fieldwork, work);
 const completedWork = !!work && !!progress.fieldwork?.[work].reported;
 const awaitingReport = !!work && !!progress.fieldwork && workReady(progress.fieldwork, work);
 const workButton = !work || !resuming ? 'Start English quiz'
   : completedWork ? 'View completed assignment'
   : awaitingReport ? 'Go to the report board'
   : 'Resume field practice';
 const workGuide = completedWork ? 'Your report was accepted. You can review the assignment or practise again.'
   : awaitingReport ? 'The practical work is done. Go to the board to write your report in English.'
   : resuming ? 'Your progress is saved. Continue at your next work spot.'
   : 'Pass the English quiz, do the practical work, then report in English.';
 const nextTask = work && resuming && progress.fieldwork ? nextWorkTask(progress.fieldwork, work) : null;
 const question=run?.[answers.length];
 const submitted = useRef(-1);
 const questionHeading = useRef<HTMLHeadingElement>(null);
 useEffect(() => {
   if (run) questionHeading.current?.focus({preventScroll:true});
 }, [run, answers.length]);
 const score=run?Math.round(answers.filter(a=>run.find(q=>q.id===a.questionId)?.answer===a.answer).length/run.length*100):0;
 function start() {
  if (!selected || !activityUnlocked(selected,progress.activities)) return;
  if (selected !== 'academy') { onFieldwork(selected); return; }
  if (!inClassroom && !run) { onStudyTravel(); return; }
  const tier = englishTier(level), key = `academy/${tier}`;
  const questions = activityRounds(selected, tier, quizHistory.previous(key));
  quizHistory.record(key, questions.map(question => question.id));
  onStudy(true);
  submitted.current = -1;
  setRunTier(tier);
  setRun(questions);
  setAnswers([]);
  setChoice(null);
  setDone(false);
  setVoiceNotice('');
 }
 function next(){if(!selected||!question||!choice||!run||submitted.current===answers.length)return;
  submitted.current=answers.length;
  stopClassroomVoice();
  const updated=[...answers,{questionId:question.id,answer:choice}];
  if (updated.length===run.length) {
    const result=Math.round(updated.filter((reply,i)=>reply.answer===run[i].answer).length/run.length*100);
    setEarned(result>=ACTIVITIES[selected].pass&&!progress.activities?.[selected]?.passed?ACTIVITIES[selected].xp:0);
    onComplete(selected,updated,runTier);
    onStudy(false);
    setDone(true);
  }
  setAnswers(updated);setChoice(null);setVoiceNotice('');
 }
 function listen(){if(question)speakEnglish(question.instruction,settings,{error:()=>setVoiceNotice('Audio is unavailable. Read the instruction below.')});}
 function back(){onStudy(false);stopClassroomVoice();setSelected(null);setRun(null);setDone(false);}
 return <div className={`modal-backdrop${run&&!done&&selected==='academy'?' academy-in-world':''}`}><section ref={panelRef} className={`cadet-activities${selected?'':' cadet-mission-index'}`} role="dialog" aria-modal="true" aria-labelledby="activities-title" lang={settings.language}>
  <header className="activities-heading"><div><h2 id="activities-title">{activity ? t(activity.title) : t('Cadet activities')}</h2><p>{activity?`${t(activity.location)} · ${t(activity.minutes)}`:`Level ${level} · ${englishTier(level)} English`}</p></div><button className="hud-button" aria-label={t("Close activities")} onClick={onClose}><Icon name="close"/></button></header>
  {!saveAvailable&&<p className="activity-warning" role="status">Progress cannot be saved on this browser. Keep this page open.</p>}
  {!selected ? <>
    <LevelMissionIndex level={level} challenges={progress.challenges} onChoose={onLevelMission}/>
    <ResidentMissionIndex progress={progress} onWalk={onWalkToResident}/>
    <details className="mission-disclosure campus-practice-disclosure">
      <summary><span>{t("Campus practice")}</span><Icon name="chevron" size={18}/></summary>
      <p>{t('Finish garden and dormitory duty to unlock the classroom challenge.')}</p>
      <ol className="activity-list">{ACTIVITY_IDS.map(id=>{
        const a=ACTIVITIES[id], record=progress.activities?.[id], unlocked=activityUnlocked(id,progress.activities);
        return <li key={id}>
          <Icon name={a.icon} size={22}/><div><h3>{t(a.title)}</h3><p>{t(a.location)} · +{a.xp} XP {t('once')}</p>
            {record && <small>{t("Best")} {record.best}/100</small>}</div>
          <button className="activity-button" disabled={!unlocked} onClick={()=>setSelected(id)}>
            {id!=='academy' ? t('View assignment') : record?.passed ? t('Replay') : unlocked ? t('View assignment') : t('Locked')}
          </button>
        </li>;
      })}</ol>
      <button className="activity-back" onClick={onWalkToBeam}>{t("Walk to balance beam")} <Icon name="arrow" size={16}/></button>
    </details>
  </> :
  !run && activity ? <div className="activity-brief">
    <button className="activity-back" onClick={back}>← {t('All activities')}</button>
    <h3>{t(resuming && nextTask ? 'Next work step' : 'Your assignment')}</h3>
    {nextTask && <p className="activity-next-task" lang="en">{nextTask.instruction}</p>}
    {!resuming && <p>{t(activity.brief)}</p>}
    <p>{t(work ? workGuide : 'Submit the test to see your score and explanations.')}</p>
    <div className="activity-actions">
      <button className="activity-button" onClick={start} disabled={!activityUnlocked(selected,progress.activities)}>
        {t(work ? workButton : inClassroom ? 'Start classroom challenge' : 'Walk to the A1 test desk')} <Icon name="arrow" size={17}/>
      </button>
      <button className="activity-back" onClick={()=>onTravel(activity.zone)}>{t('Visit')} {t(activity.location)}</button>
    </div>
    {selected==='academy' && <AcademyReview rows={academyReview(progress.activities?.academy?.paper)}/>}
    <details className="activity-words" key={selected}>
      <summary>{t('Useful English')}</summary>
      <p lang="en">{activity.pattern}</p>
      <ul>{activity.words.map(word=><li key={word}>{word}</li>)}</ul>
    </details>
    {selected==='academy' && <details className="activity-words">
      <summary>{t('Study before the challenge')}</summary>
      <ul className="activity-study" lang="en"><li><strong>Meet &amp; ask:</strong> My name is An. / Could you repeat that, please?</li><li><strong>Find &amp; borrow:</strong> Turn left at the courtyard. / Could I borrow this book, please?</li><li><strong>Check details:</strong> I will return it next Monday. / Do you have another book?</li><li><strong>Buy:</strong> Sandwich 20,000 + water 5,000 = 25,000 dong. Change from 30,000 = 5,000.</li><li><strong>Work together:</strong> Prepare soil → sow seeds → water. Sweep with a broom. Ask: Could you help me carry this basket, please?</li><li><strong>Read the schedule:</strong> Study at 14:00 = study at two in the afternoon.</li></ul>
    </details>}
  </div> :
  done && activity && run ? <div className="activity-result">
    <Icon name={score>=activity.pass ? 'trophy' : 'book'} size={42}/>
    <h3 ref={questionHeading} tabIndex={-1}>{t(score>=activity.pass ? 'Assignment complete' : 'A little more practice')}</h3>
    <p className="activity-score">{score}<span>/100</span></p>
    <p>{t(score>=activity.pass ? activity.badge : 'Reach 80/100 to pass. Review the questions before trying again.')}</p>
    {earned>0 && <p>+{earned} XP</p>}
    <AcademyReview rows={run.map((question,i)=>({question,answer:answers[i].answer}))}/>
    <div className="activity-actions">
      <button className="activity-button" onClick={start}>{t('Try again')}</button>
      <button className="activity-back" onClick={back}>{t('All activities')}</button>
    </div>
  </div> :
  question && run && <div className="activity-play">
    <div className="activity-meter"><span>{t('Question')} {answers.length+1}/{run.length} · {runTier}</span></div>
    <progress max={run.length} value={answers.length} aria-label={t('Questions answered')}/>
    <div className="activity-instruction">
      <h3 ref={questionHeading} tabIndex={-1} lang="en">{question.instruction}</h3>
      <button className="activity-back" onClick={listen}><Icon name="sound" size={17}/> {t('Listen')}</button>
    </div>
    {voiceNotice && <p role="status">{t(voiceNotice)}</p>}
    <fieldset className="activity-choices">
      <legend>{t('Choose one answer')}</legend>
      {question.choices.map(option=><label key={option} data-selected={choice===option}>
        <input type="radio" name="activity-answer" checked={choice===option} onChange={()=>setChoice(option)}/>
        <span lang="en">{option}</span>
      </label>)}
    </fieldset>
    <div className="activity-actions">
      <button className="activity-button" disabled={!choice} onClick={next}>
        {t(answers.length===run.length-1?'Submit test':'Next')} <Icon name="arrow" size={17}/>
      </button>
      <button className="activity-back" onClick={back}>{t('Leave attempt')}</button>
    </div>
    {answers.length===0 && <small className="activity-save-note">{t('Finish all ten questions to save your result and review your answers.')}</small>}
  </div>}
 </section></div>;
}
function AcademyReview({rows}:{rows?:{question:ActivityQuestion;answer:string}[]}) {
  const {t} = useStudent();
  if (!rows) return null;
  return <details className="activity-words academy-review">
    <summary>{t('Review answers')}</summary>
    <ol>{rows.map(({question,answer},index)=><li key={question.id} data-correct={answer===question.answer}>
      <small>{t('Question')} {index+1} · {t(answer===question.answer?'Correct':'Needs practice')}</small>
      <h4 lang="en">{question.instruction}</h4>
      <p>{t('Your answer')} · <span lang="en">{answer}</span></p>
      {answer!==question.answer && <p>{t('Correct answer')} · <strong lang="en">{question.answer}</strong></p>}
      <p lang="en">{question.explanation}</p>
    </li>)}</ol>
  </details>;
}

function LevelMissionIndex({ level, challenges, onChoose }: {
  level: number; challenges?: readonly string[]; onChoose: (id: LevelMissionId) => void;
}) {
  const { t } = useStudent();
  const completed = new Set(challenges);
  const ready = LEVEL_MISSION_IDS.filter(id => LEVEL_MISSIONS[id].level <= level && !completed.has(`mission/${id}`)).reverse();
  const locked = LEVEL_MISSION_IDS.filter(id => LEVEL_MISSIONS[id].level > level);
  const done = LEVEL_MISSION_IDS.filter(id => completed.has(`mission/${id}`)).reverse();
  const next = locked[0];

  function list(ids: LevelMissionId[], status: 'ready' | 'complete' | 'locked') {
    return <ul className="mission-index-list">
      {ids.map(id => {
        const mission = LEVEL_MISSIONS[id];
        return <li key={id} data-status={status}>
          <span className="mission-index-level" aria-hidden="true">{status === 'complete' ? <Icon name="check" size={17}/> : mission.level}</span>
          <div><h4>{t(mission.title)}</h4><p>{t("Level")} {mission.level} · {t(mission.place)}</p>
            {status === 'ready' && ready[0] === id && <p className="mission-index-brief">{mission.brief}</p>}</div>
          {status !== 'locked' && <button className={status === 'ready' ? 'activity-button' : 'activity-back'} type="button"
            onClick={() => onChoose(id)}>{status === 'ready' ? t('Go to mission') : t('Replay')}</button>}
        </li>;
      })}
    </ul>;
  }

  return <section className="level-missions" aria-labelledby="level-missions-title">
    <div className="mission-index-title">
      <h3 id="level-missions-title">{t("Level missions")}</h3>
      <span>{done.length}/{LEVEL_MISSION_IDS.length} {t("complete")}</span>
    </div>
    {ready.length ? list(ready.slice(0, 3), 'ready') : <p className="mission-index-empty">
      {next ? `Reach Level ${LEVEL_MISSIONS[next].level} to unlock your next mission.` : 'All level missions complete.'}</p>}
    {ready.length > 3 && <details className="mission-disclosure">
      <summary><span>{t("More available")} <small>{ready.length - 3}</small></span><Icon name="chevron" size={18}/></summary>
      {list(ready.slice(3), 'ready')}
    </details>}
    {next && <details className="mission-disclosure">
      <summary><span>{t("Upcoming")} <small>{t("Next at Level")} {LEVEL_MISSIONS[next].level}</small></span><Icon name="chevron" size={18}/></summary>
      {list(locked, 'locked')}
    </details>}
    {done.length > 0 && <details className="mission-disclosure">
      <summary><span>{t("Completed")} <small>{done.length}</small></span><Icon name="chevron" size={18}/></summary>
      {list(done, 'complete')}
    </details>}
  </section>;
}
