import { useState } from 'preact/hooks';
import { savedUrl, yearHome } from '../../app/routes';
import type { YearLevel } from '../../types/content';
import { useStudySessions, type StudySessions } from './session';

export function ContinueSession({ sessions, year }: { sessions: StudySessions; year: YearLevel }) {
  useStudySessions(sessions);
  const [error, setError] = useState(''), [importing, setImporting] = useState(false);
  const active = sessions.active(), history = sessions.history().filter(attempt => attempt.status !== 'active');
  return <div class="saved-sessions">{active ? <div class="empty-state"><h4>{active.title}</h4><p>Your active {active.kind === 'practice-exam' ? 'practice exam' : 'assessment'} is ready to resume with the same questions, answers and locks.</p><a class="button primary" href={savedUrl(active.year, active.id)}>Resume active {active.kind === 'practice-exam' ? 'practice exam' : 'assessment'}</a></div> : <div class="empty-state"><h4>No active study session</h4><a class="button" href={yearHome(year)}>Browse subjects</a></div>}
    <h4>Study history</h4>{history.length ? <ul>{history.map(attempt => <li key={attempt.id}><a href={savedUrl(attempt.year, attempt.id)}>{attempt.title}</a> · {attempt.status === 'submitted' ? `${attempt.result!.percent.toFixed(1)}% · Submitted` : 'Abandoned'} · {new Date(attempt.startedAt).toLocaleDateString()}</li>)}</ul> : <p>No completed study sessions yet.</p>}
    <label class="recovery-import">Import recovery JSON<input type="file" accept="application/json,.json" disabled={!sessions.canEdit() || importing || sessions.status().state === 'memory'} onChange={event => {
      const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (!file) return;
      setError(''); setImporting(true);
      void (async () => { if (file.size > 10 * 1024 * 1024) throw new Error('Choose a recovery file smaller than 10 MB.'); await sessions.restore(await file.text()); })().catch((error: unknown) => setError((error as Error).message)).finally(() => setImporting(false));
    }} /></label>{importing && <p role="status">Checking recovery records…</p>}{error && <p role="alert">{error}</p>}
  </div>;
}
