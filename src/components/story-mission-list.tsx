import { STORY_CHAPTERS, hasAcceptedStory, type CampaignProgress } from '@/lib/campaign';
import { useStudent } from './student-support';
import { Icon } from './icon';

export function StoryMissionList({state, active, select}: {
  state: CampaignProgress; active: number; select: (chapterId: string) => void;
}) {
  const {t} = useStudent();
  const current = STORY_CHAPTERS[active];
  const completed = active < 0 ? STORY_CHAPTERS : STORY_CHAPTERS.slice(0,active);
  const upcoming = current ? STORY_CHAPTERS.slice(active+1) : [];
  return <div className="mission-board">
    {current && <section>
      <h3>{t(hasAcceptedStory(state,current) ? 'In progress' : 'Available mission')}</h3>
      <button className="mission-board-current" onClick={()=>select(current.id)}>
        <Icon name="flag" size={23}/><span><strong>{t(current.title)}</strong><small>{t(current.place)} · +{current.xp} XP</small></span>
        <Icon name="arrow" size={18}/>
      </button>
    </section>}
    {completed.length > 0 && <section><h3>{t('Completed missions')}</h3><ol className="story-chapters">
      {completed.map(chapter=><li key={chapter.id}>
        <Icon name="check" size={17}/><div><strong>{t(chapter.title)}</strong><small>{t(chapter.place)} · {state.records[chapter.id].best}/100</small></div>
        <button onClick={()=>select(chapter.id)} aria-label={t('Review')+' · '+t(chapter.title)}>{t('Review')}</button>
      </li>)}
    </ol></section>}
    {upcoming.length > 0 && <details className="mission-upcoming"><summary>{t('Upcoming missions')} ({upcoming.length})</summary>
      <p>{t('Each report unlocks the next mission.')}</p><ol start={active+2}>
      {upcoming.map(chapter=><li key={chapter.id}>{t(chapter.title)} <small>· {t(chapter.place)}</small></li>)}</ol>
    </details>}
  </div>;
}
