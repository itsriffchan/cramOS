import { contentUrl, yearHome } from '../../app/routes';
import type { YearLevel } from '../../types/content';
import { useStudySessions, type StudySessions } from './session';

export function ContinueSession({ sessions, year }: { sessions: StudySessions; year: YearLevel }) {
  useStudySessions(sessions);
  const active = sessions.active();
  return <div class="empty-state">{active ? <><h4>{active.title}</h4><p>Your active assessment is still running. It lasts for this visit only.</p><a class="button primary" href={contentUrl(active.year, 'assessment', active.definitionId)}>Resume active assessment</a></> : <><h4>No active assessment</h4><p>Start an assessment to continue it here during this visit. Durable saving is coming next.</p><a class="button" href={yearHome(year)}>Browse subjects</a></>}</div>;
}
