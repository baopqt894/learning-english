'use client';
import { speakEnglish, stopClassroomVoice } from '@/lib/classroom-voice';
import { useStudent } from './student-support';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {STORY_CHAPTERS,hasAcceptedStory,hasStoryProof,freshCampaign,storyChapterIndex,storyScore,storySolved,nextStoryExercise,type CampaignProgress,type StoryChapter,type StoryLocation,type Cloze} from '@/lib/campaign';
import type {Progress} from '@/lib/game';
import {Icon} from './icon';
import './campaign.css';
import Image from 'next/image';
import {StoryMissionList} from './story-mission-list';
type Props={initialList?:boolean;progress:Progress;nearby:boolean;saveAvailable:boolean;onClose:()=>void;onAccept:(id:string)=>void;onTravel:(where:StoryLocation)=>void;onAnswer:(chapter:string,word:string)=>boolean;onHint:(chapter:string)=>void;onRetry:(chapter:string)=>void;onFinish:(chapter:string,word:string)=>boolean;onPractical:(chapter:StoryChapter)=>void};
export function CampaignTracker({state,onOpen,onList,onTravel,onPractical,nearby,proof}:{
  state?:CampaignProgress; nearby:boolean; proof:boolean; onOpen:()=>void; onList:()=>void;
  onTravel:(location:StoryLocation)=>void; onPractical:(chapter:StoryChapter)=>void;
}) {
  const {t} = useStudent();
  const index = storyChapterIndex(state), chapter = STORY_CHAPTERS[index];
  const accepted = chapter && hasAcceptedStory(state,chapter);
  const solved = chapter && state && storySolved(state,chapter) && storyScore(state,chapter)>=80;
  const action = !chapter ? 'Story complete' : !accepted ? (nearby ? 'View and accept' : 'View assignment') : !nearby
    ? (solved && proof ? 'Return to report' : 'Walk to mission')
    : solved ? (proof ? 'Turn in mission' : 'Go to the practical task') : 'Continue mission';
  function followMission() {
    if (chapter && accepted && !nearby) onTravel(chapter.location);
    else if (chapter && accepted && solved && !proof) onPractical(chapter);
    else onOpen();
  }
  return <section className="story-tracker mission-hud-card" aria-label={t("Story mission")}>
    <div className="mission-hud-heading">
      <span><Icon name="flag" size={14}/>{t('Main mission')}</span>
      <button className="story-travel" aria-label={t('Mission journal')} onClick={onList}>{t('Mission list')} <Icon name="chevron" size={12}/></button>
    </div>
    <strong className="mission-hud-title">{t(chapter?.title ?? 'Discovery Day is open!')}</strong>
    <button className="quest-heading mission-hud-action" onClick={followMission}>{t(action)} <Icon name="arrow" size={16}/></button>
  </section>;
}
const issuers: Record<string,string> = {
 orders:'Minh',room:'Khoa',guide:'Ms. Lan',schedule:'Discovery Day team',harvest:'Phúc',
 animals:'Yến',pond:'Quang',course:'Mr. Hải',safety:'Vy',exhibition:'Minh',
};
function proofReady(chapter: StoryChapter, progress: Progress) {
  return hasStoryProof(chapter, progress.campaign, {
    garden: !!progress.fieldwork?.garden.reported,
    duty: !!progress.fieldwork?.duty.reported,
  });
}
export function CampaignJournal({initialList=false,progress,nearby,saveAvailable,onClose,onAccept,onTravel,onAnswer,onHint,onRetry,onFinish,onPractical}:Props){
  const { t, settings } = useStudent();
 const state=progress.campaign||freshCampaign(),active=storyChapterIndex(state);
 const [indexView,setIndexView]=useState(initialList),[review,setReview]=useState<string|null>(null),[finished,setFinished]=useState<string|null>(null),[draft,setDraft]=useState(''),[report,setReport]=useState(''),[reportError,setReportError]=useState(''),[audioNotice,setAudioNotice]=useState('');
 const [justAccepted,setJustAccepted]=useState<string|null>(null);
 const [feedback,setFeedback]=useState<{correct:boolean;question:Cloze;index:number;word:string}|null>(null),[hint,setHint]=useState(false);
 const input=useRef<HTMLInputElement>(null),panel=useRef<HTMLElement>(null);
 const chapter=STORY_CHAPTERS.find(c=>c.id===(review||finished))||STORY_CHAPTERS[active];
 const readOnly=!!review||!!finished||active<0;
 const questionIndex=chapter?nextStoryExercise(state,chapter):-1,question=feedback?.question||(questionIndex>=0?chapter.exercises[questionIndex]:null);
 const questionNumber=feedback?feedback.index:questionIndex;
 const hintShown = hint || !!(chapter && state.exercises[chapter.id+'.'+questionNumber]?.hinted);
 const mastered = chapter ? chapter.exercises.filter((_,i)=>state.exercises[chapter.id+'.'+i]?.firstCorrect).length : 0;
 const solved=chapter?storySolved(state,chapter):false,score=chapter?storyScore(state,chapter):0,ready=chapter?proofReady(chapter,progress):false;
 useEffect(()=>()=>{stopClassroomVoice();},[chapter?.id,indexView,finished,review]);
 useEffect(()=>{panel.current?.scrollTo(0,0);},[chapter?.id,indexView,finished,review]);
 function listen(text:string){setAudioNotice('');speakEnglish(text,settings,{error:()=>setAudioNotice('Audio is unavailable. You can read the text.')});}
 function check(event:FormEvent){event.preventDefault();if(!question||!chapter||!nearby||feedback?.correct||!draft.trim())return;const correct=onAnswer(chapter.id,draft);setFeedback({correct,question,index:questionIndex,word:draft});}
 function next(){stopClassroomVoice();setAudioNotice('');setFeedback(null);setDraft('');setHint(false);requestAnimationFrame(()=>input.current?.focus());}
 function submitReport(e:FormEvent){e.preventDefault();if(!chapter)return;if(onFinish(chapter.id,report)){setFinished(chapter.id);setReport('');setFeedback(null);setReportError('');}else setReportError(t('Check the report word and try again.'));}
 function chooseCurrent(){setReportError('');setAudioNotice('');setReview(null);setFinished(null);setIndexView(false);setDraft('');setReport('');setFeedback(null);setHint(false);}
 return <div className="story-backdrop"><section className="story-journal" ref={panel} role="dialog" aria-modal="true" aria-labelledby="story-title" lang={settings.language}>
  <header><div><h2 id="story-title">{indexView?t('Mission journal'):t(chapter?.title||'Discovery Day is open!')}</h2><p>{indexView?'English Discovery Day':chapter?t(chapter.place):t('Your English helped the whole team.')}</p></div><button className="hud-button" aria-label={t("Close mission journal")} onClick={onClose}><Icon name="close"/></button></header>
  {!saveAvailable&&<p className="story-warning" role="status">{t("Progress cannot be saved in this browser. Keep this page open.")}</p>}
  <nav className="story-navigation">
    <button type="button" onClick={()=>{if(indexView){chooseCurrent();}else{setIndexView(true);setReview(null);setFinished(null);}}}>
      <Icon name={indexView?'flag':'book'} size={15}/>{t(indexView?(active<0?'Story complete':'Current mission'):'Mission journal')}
    </button>
    <span>{active<0?STORY_CHAPTERS.length:active} {t("of 10 completed")}</span>
  </nav>
  {indexView?<StoryMissionList active={active} state={state} select={id=>{
    chooseCurrent();
    if(id!==STORY_CHAPTERS[active]?.id)setReview(id);
  }}/>:
  !chapter?<div className="story-ending"><Icon name="trophy" size={42}/><h3>{t("Your team made it happen.")}</h3><p>{t('The exhibition is open. Visitors can follow your schedule, read the garden notes and try the safety tour.')}</p><p>{t('Open a chapter to review its English words and your final report.')}</p><button className="story-primary" onClick={()=>setIndexView(true)}>{t("Review the story")}</button><button className="story-secondary" onClick={onClose}>{t("Explore the campus")}</button></div>:
  finished?<div className="story-ending">
    <Icon name="trophy" size={40}/><h3 role="status">{t(active<0?'Discovery Day is open!':'Assignment complete')}</h3>
    <p lang="en">{chapter.report.sentence.replace('___',chapter.report.answers[0])}</p>
    <strong>{state.records[chapter.id]?.best}/100 · +{chapter.xp} XP</strong>
    <p>{active<0?t('The visitors are here. Your team can now guide them around campus.'):t(STORY_CHAPTERS[active].title)}</p>
    <div className="story-ending-actions">
      <button className="story-primary" onClick={()=>{if(active<0){setIndexView(true);setFinished(null);}else if(!nearby)onTravel(STORY_CHAPTERS[active].location);else chooseCurrent();}}>{active<0?t('Review the story'):t('Go to')+' '+t(STORY_CHAPTERS[active].place)}</button>
      <button className="story-secondary" onClick={onClose}>{t("Back to campus")}</button>
      <button className="story-secondary" onClick={()=>{setReview(chapter.id);setFinished(null);}}>{t('Review this chapter')}</button>
    </div>
  </div>:
  !readOnly && !hasAcceptedStory(state,chapter)?<div className="mission-offer">
    <div className="mission-issuer">
      {issuers[chapter.id]==='Minh' ? <Image src="/art/portraits/minh-560.webp" alt="" width={54} height={54}/> : <Icon name="chat" size={28}/>}
      <div><small>{t('Assignment from')}</small><strong>{t(issuers[chapter.id])}</strong></div>
      <span>+{chapter.xp} XP</span>
    </div>
    <p className="mission-story">{t(chapter.story)}</p>
    <h3>{t('What to do')}</h3>
    <ol className="mission-task-list">
      <li>{t('Read the clues and fill in five English words.')}</li>
      {chapter.proof!=='visit' && <li>{t(chapter.physical)}</li>}
      <li>{t('Complete the English report.')}</li>
    </ol>
    <button className="story-primary mission-accept" onClick={()=>{
      if(!nearby){onTravel(chapter.location);return;}
      onAccept(chapter.id);setJustAccepted(chapter.id);
      requestAnimationFrame(()=>input.current?.focus({preventScroll:true}));
    }}><Icon name={nearby?'check':'compass'} size={17}/>{nearby?t('Accept mission'):t('Walk to')+' '+t(chapter.place)}</button>
  </div>:
  <>{!readOnly && <p className="mission-active-state" role="status"><Icon name="check" size={15}/>{t(justAccepted===chapter.id?'Mission accepted':'In progress')}</p>}<div className="story-brief"><p>{t(chapter.story)}</p><div className="story-source"><div><strong>{t("Read the evidence")}</strong><button onClick={()=>listen(chapter.reading)} aria-label={t("Listen to the mission briefing")}><Icon name="sound" size={15}/> {t("Listen")}</button></div><p lang="en">{chapter.reading}</p></div></div>
   {audioNotice&&<p className="story-muted" role="status">{t(audioNotice)}</p>}
   {readOnly?<div className="story-review">
     <h3>{t('English you used')}</h3>
     {chapter.exercises.map((q,i)=>{
       const record=state.exercises[chapter.id+'.'+i];
       const support=record?.hinted?'Solved with a hint':record && record.attempts>1?'Solved after a retry':null;
       return <p key={i}><span lang="en">{q.sentence.replace('___',q.answers[0])}</span>
         <small>{t(q.explanation)}</small>{support&&<small className="story-review-support">{t(support)}</small>}</p>;
     })}
     <p lang="en">{chapter.report.sentence.replace('___',chapter.report.answers[0])}</p>
     <button className="story-secondary" onClick={active<0?()=>setIndexView(true):chooseCurrent}>{t(active<0?'All chapters':'Current mission')}</button>
   </div>:
   !nearby?<div className="story-travel-card"><Icon name="target" size={28}/><h3>{t(solved && score >= 80 && ready ? "Report at" : "Your clue is at")} {t(chapter.place)}</h3><p>{t(solved && score >= 80 ? (ready ? "Your work is saved. Return here to hand in your English report." : chapter.physical) : "Walk there to solve the English clues in the game world. Your completed answers will stay saved.")}</p><button className="story-primary" onClick={()=>onTravel(chapter.location)}>{t("Go to")} {t(chapter.place)}<Icon name="arrow" size={16}/></button></div>:
   question?<div className="story-puzzle"><div className="story-step"><strong>{t("Word clue")} {questionNumber+1} {t("of 5")}</strong><span>{t("80/100 to pass · No timer")}</span></div><form onSubmit={check}><label htmlFor="story-word">{t("Fill in the missing word")}</label><p className="story-sentence" lang="en">{question.sentence}</p><div className="story-answer"><input ref={input} id="story-word" value={draft} onChange={e=>setDraft(e.target.value)} disabled={feedback?.correct} required maxLength={100} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder={t("Type the missing word")}/><button type="button" className="story-icon" aria-label={t("Listen to the sentence")} onClick={()=>listen(question.sentence)}><Icon name="sound" size={18}/></button></div>{feedback&&<div className={`story-feedback ${feedback.correct?'correct':'retry'}`} role="status"><strong>{feedback.correct?t('That’s right.'):t('Try once more.')}</strong><p>{feedback.correct?question.sentence.replace('___',feedback.word):t('Read the evidence and try the word again.')}</p>{feedback.correct && <small>{t(question.explanation)}</small>}</div>}{hintShown&&<p className="story-hint">{t(question.hint)}</p>}<div className="story-actions">{feedback?.correct?<button type="button" className="story-primary" onClick={next}>{solved?t('Continue to assignment'):t('Next word clue')}<Icon name="arrow" size={16}/></button>:<button className="story-primary" type="submit" disabled={!draft.trim()}>{t("Check word")}</button>}<button type="button" className="story-secondary" disabled={hintShown || feedback?.correct} onClick={()=>{onHint(chapter.id);setHint(true);}}>{t("Hint")}</button></div></form><small className="story-muted">{t("Four of five words must be correct on your first try without a hint. You can practise missed words again.")}</small></div>:
   solved&&score<80?<div className="story-revision"><h3>{t('Practise the missed words')}</h3><p><strong>{score}/100</strong> · {t('Words to practise')} {chapter.exercises.length-mastered}. {t('Your correct first answers and practical work stay saved.')}</p><button className="story-primary" onClick={()=>{onRetry(chapter.id);setDraft('');setFeedback(null);setHint(false);}}>{t('Practise the missed words')}</button></div>:
   <div className="story-practical"><div className="story-step"><strong>{t('Word clues passed')}</strong><span>{score}/100</span></div><h3>{t(ready?'Write your mission report':'Put your English into action')}</h3><p>{t(chapter.physical)}</p>{!ready?<><button className="story-primary" onClick={()=>onPractical(chapter)}>{t("Go to the practical task")}<Icon name="arrow" size={16}/></button><p className="story-muted">{t('Finish the marked task, then open the mission journal to report.')}</p></>:<form onSubmit={submitReport}><label htmlFor="story-report">{t("Complete your English report")}</label><p className="story-sentence" lang="en">{chapter.report.sentence}</p><input id="story-report" value={report} onChange={e=>{setReport(e.target.value);setReportError('');}} maxLength={100} required autoComplete="off" placeholder={t("Type the report’s missing word")}/>{reportError&&<p role="alert" className="story-hint">{reportError}</p>}<button type="button" className="story-secondary" onClick={()=>setReportError(t(chapter.report.hint))}>{t("Report hint")}</button><button className="story-primary" type="submit">{t('Submit report')} · +{chapter.xp} XP</button></form>}</div>}
  </>}
 </section></div>;
}
