'use client';
import {useEffect,useRef,useState} from 'react';
import {listeningBank,roundScore,wordScore,type ListeningDraft,type LabRecord,type LabReply,type ListeningLine} from '@/lib/listening-lab';
import {missionAudioPath} from '@/lib/mission-exercises';
import {SpeechRepeat} from './speech-repeat';
import {useStudent} from './student-support';
import {Icon} from './icon';
import './listening-lab.css';

function Review({record}:{record:LabRecord}){
  const {t,settings}=useStudent();
  const [playingId,setPlayingId]=useState<string|null>(null);
  const spoken=record.replies.every(r=>r.mode==='mic');
  return <article className="listening-review" onPlayCapture={event=>{
    for(const player of event.currentTarget.querySelectorAll('audio')) if(player!==event.target)player.pause();
  }}>
    <h3>{t(spoken?'Speaking result':'Practice result')} · {roundScore(record.replies)}/100</h3>
    <p>{t('Score measures how closely the words match the recording.')}</p>
    {record.best!==undefined && <p>{t('Best spoken score')} · {record.best}/100</p>}
    <ol>{record.replies.map((r,index)=>{
      const q=listeningBank.find(line=>line.id===r.id)!;
      const number=index+1;
      return <li key={r.id} data-playing={playingId===r.id}>
        <div className="listening-review-heading"><strong>{t('Sentence')} {number}</strong><span>{wordScore(q.line,r.text)}/100</span></div>
        <p lang="en">{q.line}</p>
        <p><small>{t(r.mode==='mic'?'Heard':'Written response')}</small> · <span lang="en">{r.text}</span></p>
        <audio controls preload="none" aria-label={t('Listen again')+' · '+t('Sentence')+' '+number} src={missionAudioPath(q.id)}
          onPlay={e=>{e.currentTarget.playbackRate=settings.pace==='slow'?.84:1;setPlayingId(r.id);}}
          onPause={()=>setPlayingId(id=>id===r.id?null:id)} onEnded={()=>setPlayingId(id=>id===r.id?null:id)}/>
      </li>;
    })}</ol>
  </article>;
}

function RepeatLine({item,reply,onAnswer,next,last}:{item:ListeningLine;reply?:LabReply;onAnswer:(reply:LabReply)=>void;next:(reply:LabReply)=>void;last:boolean}){
  const {t,settings}=useStudent();
  const audio=useRef<HTMLAudioElement>(null);
  const [ready,setReady]=useState(!!reply), [playing,setPlaying]=useState(false), [mic,setMic]=useState(false);
  const [time,setTime]=useState(0),[duration,setDuration]=useState(0);
  const clock=(seconds:number)=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
  const [error,setError]=useState(false), [editing,setEditing]=useState(false);
  useEffect(()=>{
    const player=audio.current;
    const pauseInBackground=()=>{if(document.hidden) player?.pause();};
    document.addEventListener('visibilitychange',pauseInBackground);
    return ()=>{document.removeEventListener('visibilitychange',pauseInBackground);player?.pause();};
  },[]);
  function play(restart=false){
    const player=audio.current;if(!player || mic)return;
    if(playing && !restart){player.pause();return;}
    if(player.error)player.load();
    if(restart || player.ended)player.currentTime=0;
    player.playbackRate=settings.pace==='slow'?.84:1;
    void player.play().catch(()=>setError(true));
  }
  return <>
    <div className="listening-deck" data-playing={playing}>
      <div className="listening-deck-title"><Icon name="headphones" size={25}/><div>
        <small>{t('Step 1 · Listen')}</small><h3 aria-live="polite">{t(playing?'Playing the recording':time>0 && time<duration?'Audio paused':reply && time===0?'Ready to replay':ready?'Recording complete':'Listen to the sentence')}</h3>
      </div></div>
      <audio ref={audio} src={missionAudioPath(item.id)} preload="auto" onLoadedMetadata={e=>setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)}
        onTimeUpdate={e=>setTime(e.currentTarget.currentTime)} onPlaying={()=>{setError(false);setPlaying(true);}}
        onPause={()=>setPlaying(false)} onEnded={()=>{setPlaying(false);setReady(true);}} onError={()=>{setPlaying(false);setError(true);}}/>
      <div className="listening-timeline"><progress value={time} max={duration||1} aria-label={t('Recording progress')}/><span>{duration>0 ? clock(time)+' / '+clock(duration) : '—'}</span></div>
      <div className="listening-controls"><button type="button" className="practice-audio-button" disabled={mic} onClick={()=>play()}><Icon name="sound" size={17}/>{t(playing?'Pause audio':time>0 && time<duration?'Resume audio':ready?'Listen again':'Listen')}</button>
      {time>0 && (playing || time<duration) && <button className="practice-text-action" type="button" disabled={mic} onClick={()=>play(true)}>{t('Restart recording')}</button>}</div>
    </div>
    {error && <p role="status">{t('Audio couldn’t play. Try again or read the transcript to continue.')} <button onClick={()=>setReady(true)}>{t('Read transcript')}</button>{ready && <span lang="en">{item.line}</span>}</p>}
    <section className="listening-response"><h3>{t('Step 2 · Repeat in English')}</h3>
    {!ready && <p>{t('Listen to the end to unlock the microphone or keyboard.')}</p>}
    <SpeechRepeat expected={item.line} ready={ready} playback={playing} passed={false} onMicrophone={setMic}
      checkedReply={reply} onUnconfirmedEdit={setEditing} onAnswer={(text,mode)=>onAnswer({id:item.id,text,mode})}/>
    {reply?.mode==='typed' && <p className="practice-heard" role="status">{t('Written response')} · <span lang="en">{reply.text}</span></p>}
    </section>
    <button type="button" className="practice-primary listening-next" disabled={!reply || editing || mic || playing}
      onClick={()=>reply&&next(reply)}>{t(last?'Submit test':'Next')}</button>
  </>;
}

export function ListeningLab({station,items,initialDraft,onSave,previous,onFinish,onExit}:{station:string;items:ListeningLine[];initialDraft?:ListeningDraft;onSave:(draft:ListeningDraft)=>void;previous?:LabRecord;
  onFinish:(record:LabRecord)=>void;onExit:()=>void}){
  const {t}=useStudent(), tier=items[0].tier;
  const [draft,setDraft]=useState<ListeningDraft>(()=>initialDraft ?? {tier,ids:items.map(q=>q.id),replies:[]});
  const {replies}=draft;
  const [result,setResult]=useState<LabRecord|null>(null);
  function checkpoint(replies:LabReply[],pending?:LabReply) {
    const updated={tier,ids:draft.ids,replies,pending};
    setDraft(updated);
    onSave(updated);
  }
  const [review,setReview]=useState(false);
  const current=items[replies.length];
  return <div className="practice-backdrop language-backdrop"><section role="dialog" aria-modal="true" aria-labelledby="listening-title" className="practice-modal language-session">
    <header><div><h2 id="listening-title">{t('Headset practice')}</h2><div className="practice-header-progress">{t('Headset desk')} {station} · {t('English level')} {tier}
      {!review && !result && current && <><span>{t('Sentence')} {replies.length+1}/{items.length}</span><progress value={replies.length} max={items.length}/></>}
    </div></div><button aria-label={t('Close')} onClick={onExit}><Icon name="close"/></button></header>
    {review && previous ? <><button onClick={()=>setReview(false)}>{t('Back to practice')}</button><Review record={previous}/></>
      :result ? <><button className="practice-primary" onClick={onExit}>{t('Back to classroom')}</button><Review record={result}/></>
      :<>{previous && !replies.length && <button className="practice-text-action" onClick={()=>setReview(true)}>{t('Review last attempt')}</button>}
      {initialDraft && current.id===initialDraft.ids[initialDraft.replies.length] && <p className="story-muted" role="status">{t('Continue your saved listening practice.')}</p>}
      <RepeatLine key={current.id} item={current} reply={draft.pending} onAnswer={reply=>checkpoint(replies,reply)} last={replies.length+1===items.length} next={reply=>{
        const answers=[...replies,reply];
        if(answers.length===items.length){
          const best=answers.every(r=>r.mode==='mic')?Math.max(previous?.best??0,roundScore(answers)):previous?.best;
          const record={tier,replies:answers,best}; setResult(record);onFinish(record);
        } else checkpoint(answers);
      }}/></>}
  </section></div>;
}
