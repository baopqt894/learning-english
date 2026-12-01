'use client';
import {useStudent} from './student-support';
export function MissionGuide() {
 const {t}=useStudent();
 return <ol className="mission-guide">
   <li><strong>{t('Find your assignment')}</strong><span>{t('Open the mission under your name, then choose its destination.')}</span></li>
   <li><strong>{t('Accept mission')}</strong><span>{t('At the destination, open the mission and accept the briefing.')}</span></li>
   <li><strong>{t('Follow the clues')}</strong><span>{t('Read or listen, fill in five words, then do the marked task if there is one.')}</span></li>
   <li><strong>{t('Turn in mission')}</strong><span>{t('Open the journal, finish the English report and choose where to go next.')}</span></li>
 </ol>;
}
