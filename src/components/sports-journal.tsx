'use client';
import { useStudent } from './student-support';

import { campusDayLabel, currentDaily, dailyMissions, type DailyProgress } from '@/lib/daily-missions';
import type { RaceRegistrationSelection } from '@/lib/competition-catalog';
import { SPORTS_VENUES, SPORTS_VENUE_IDS, type SportsVenueId } from '@/lib/sports-layout';
import { Icon } from './icon';
import './sports-journal.css';

const courses = {
  pool: '25 m freestyle',
  track: '40 m sprint and hurdles',
  field: 'Sack race and baton dash',
};

export function SportsJournal({ kind, day, progress, onClose, onWalk, onQuiz }: {
  kind: 'venues' | 'daily';
  day: number;
  progress?: DailyProgress;
  onClose: () => void;
  onWalk: (venue: SportsVenueId, selection?: RaceRegistrationSelection) => void;
  onQuiz: () => void;
}) {
  const { t, settings } = useStudent();
  const daily = currentDaily(progress, day);
  const missions = dailyMissions(daily.day);
  return (
    <div className="modal-backdrop sports-backdrop">
      <section className="sports-journal sports-mission-journal" lang={settings.language} role="dialog" aria-modal="true" aria-labelledby="sports-journal-title">
        <header>
          <div>
            <h2 id="sports-journal-title">{kind === 'venues' ? t('English competitions') : t('Daily missions')}</h2>
            <p>{kind === 'venues'
              ? t('Walk to a registration desk to start a practice or meet your friends.')
              : campusDayLabel(daily.day, settings.language)}</p>
          </div>
          <button type="button" className="sports-journal-close" onClick={onClose} aria-label={t("Close")}><Icon name="close" size={21}/></button>
        </header>
        {kind === 'venues' ? (
          <ul className="sports-venues">
            {SPORTS_VENUE_IDS.map(id => (
              <li key={id}>
                <button onClick={() => onWalk(id)}>
                  <span className="sports-venue-icon" data-venue={id}><Icon name={SPORTS_VENUES[id].icon} size={24}/></span>
                  <span><strong>{t(SPORTS_VENUES[id].name)}</strong><small>{t(courses[id])}</small></span>
                  <span className="sports-walk-label">{t("Walk there")} <Icon name="arrow" size={17}/></span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <p className="daily-summary"><strong>{daily.completed.length}/{missions.length} {t("complete")}</strong><span>{t('New missions at midnight, Vietnam time')}</span></p>
            <ul className="sports-missions">
              {missions.map(mission => {
                const done = daily.completed.includes(mission.id);
                const team = 'team' in mission;
                const venue = mission.venue ?? missions[0].venue;
                const walk = () => onWalk(venue, {
                  mode: venue === 'pool' ? 'swimming' : 'sprint', difficulty: 'basic', format: team ? 'online' : 'practice',
                });
                return <li key={mission.id} data-complete={done}>
                  <span className="daily-icon"><Icon name={done ? 'check' : mission.id === 'course' ? SPORTS_VENUES[mission.venue].icon : team ? 'users' : mission.id === 'streak' ? 'star' : 'book'} size={20}/></span>
                  <div><strong>{t(mission.title)}</strong>{team && <span className="daily-team-label">{t("Team")}</span>}<p>{t(mission.description)}</p>
                    {!done && (mission.id === 'practice'
                      ? <button onClick={onQuiz}>{t('Walk to a computer')} <Icon name="arrow" size={14}/></button>
                      : <button onClick={walk}>{t('Walk to')} {t(SPORTS_VENUES[venue].name)} <Icon name="arrow" size={14}/></button>)}
                  </div>
                  <span className="daily-xp">{done ? t('Earned {n} XP').replace('{n}', String(mission.xp)) : '+' + mission.xp + ' XP'}</span>
                </li>;
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
