import { useEffect, useRef, useState } from 'preact/hooks';
import { contentUrl } from '../../app/routes';
import type { ContentClient } from '../../content/loader';
import type { Assessment, ContentManifest, ContentResource, YearLevel } from '../../types/content';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { AssessmentView } from './AssessmentView';
import { Results } from './Results';
import { loadAssessment } from './loadAssessment';
import { useStudySessions, type StudySessions } from './session';
import { downloadJson } from '../../persistence/download';

export interface StudyProps { client: ContentClient; resource: ContentResource; manifest: ContentManifest; year: YearLevel; sessions: StudySessions; attemptId?: string }
export function StudyWindow({ client, resource, manifest, year, sessions, attemptId }: StudyProps) {
  useStudySessions(sessions);
  const [definition, setDefinition] = useState<Assessment>(), [retry, setRetry] = useState(0);
  const [error, setError] = useState(''), [starting, setStarting] = useState(false), [examMode, setExamMode] = useState(false);
  const [retaking, setRetaking] = useState(() => sessions.takeRetake(resource.id)), [abandon, setAbandon] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const latest = attemptId ? sessions.find(attemptId) : sessions.latest(resource.id), active = sessions.active();
  const conflict = !!active && active.definitionId !== resource.id && (!latest || retaking);
  const showAttempt = latest && latest.status !== 'abandoned' && !retaking;
  const needsSetup = !showAttempt && !conflict;
  useEffect(() => {
    if (!needsSetup) return;
    const controller = new AbortController(); setDefinition(undefined); setError('');
    void client.document(resource, controller.signal).then(document => {
      if (controller.signal.aborted) return;
      if (document.kind !== 'assessment') throw new Error('This file is not an assessment.');
      setDefinition(document); setExamMode(document.settings.navigation === 'forward-only');
    }).catch((error: unknown) => { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'This assessment could not be opened.'); });
    return () => controller.abort();
  }, [client, resource, needsSetup, retry]);
  useEffect(() => () => pending.current?.abort(), []);
  const start = async () => {
    if (!definition || !sessions.canEdit() || starting) return;
    const controller = new AbortController(); pending.current = controller; setStarting(true); setError('');
    try {
      const questions = await loadAssessment(client, manifest, resource, definition, controller.signal);
      controller.signal.throwIfAborted(); const attempt = await sessions.start(definition, questions, year, examMode); if (attempt) setRetaking(false);
    } catch (error) { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'This assessment could not start.'); }
    finally { if (!controller.signal.aborted) setStarting(false); }
  };
  const download = () => {
    if (!latest) return;
    downloadJson(sessions.backup(), `cramos-recovery-${latest.id}.json`);
  };
  if (conflict) return <section class="study-setup"><h3>You have an active session</h3><p>{active.title} is still running. Resume it or abandon it before starting another assessment.</p><a class="button primary" href={contentUrl(active.year, 'assessment', active.definitionId)}>Resume active assessment</a><button disabled={!sessions.canEdit()} onClick={() => setAbandon(true)}>Abandon active session</button>
    {abandon && <ConfirmDialog title="Abandon the active session?" confirm="Abandon session" onCancel={() => setAbandon(false)} onConfirm={() => { setAbandon(false); void sessions.commit(active.id, { type: 'abandon' }); }}><p>Its answers will not produce a submitted result. This cannot be undone.</p></ConfirmDialog>}
  </section>;
  if (showAttempt) return <>{latest.status === 'active' ? <AssessmentView attempt={latest} sessions={sessions} client={client} /> : <Results key={latest.id} attempt={latest} client={client} onRetake={() => { if (attemptId) { sessions.requestRetake(resource.id); location.hash = contentUrl(year, 'assessment', resource.id); } else setRetaking(true); }} />}
    <div class="visit-export"><button onClick={download}>Download session snapshot</button><small>Keep a recovery copy. Import it from Continue studying when browser saving is available.</small></div></>;
  return <section class="study-setup"><p class="eyebrow">Assessment · setup</p><h3>{definition?.title ?? resource.title}</h3>
    {definition ? <><p>{definition.description}</p><dl class="file-facts"><div><dt>Questions</dt><dd>{definition.selection.questionIds.length} fixed questions</dd></div><div><dt>Passing threshold</dt><dd>{definition.settings.scoring.passingPercent}%</dd></div><div><dt>Time</dt><dd>Elapsed only · includes time away · no pause</dd></div><div><dt>Review</dt><dd>Answers and explanations after submission</dd></div><div><dt>Scoring</dt><dd>Full points for exact answers; zero for wrong or incomplete answers</dd></div><div><dt>Options</dt><dd>{definition.settings.allowSkip ? 'Skipping allowed' : 'Complete answers before moving forward'} · {definition.settings.allowFlag ? 'Flags available' : 'Flags disabled'} · unlimited retakes</dd></div></dl>
      {definition.settings.navigation === 'forward-only' ? <p>Exam mode is required for this assessment. Confirming Next permanently locks that answer.</p> : definition.settings.allowExamMode ? <label class="study-setting"><input type="checkbox" checked={examMode} disabled={starting} onChange={event => setExamMode(event.currentTarget.checked)} /><span>Exam mode · forward only<small>Confirming Next locks your answer. You cannot return to earlier questions.</small></span></label> : <p>Free navigation · change your answers until submission.</p>}
      <p class="memory-notice">Answers save on this browser. Wait for Saved before leaving. Browser data can be cleared; export a recovery copy to keep a backup. Optional account sync is coming later.</p>
      <p class="muted">Sample study content. Answer keys are available to the browser; exam mode is a study aid.</p>
      <button class="primary" disabled={!sessions.canEdit() || starting} onClick={() => void start()}>{starting ? 'Preparing questions…' : 'Start assessment'}</button>
    </> : !error && <p role="status">Opening assessment setup…</p>}
    {error && <div role="alert"><p>{error}</p><button disabled={starting} onClick={() => { client.clear(); setRetry(value => value + 1); }}>Reload assessment</button></div>}
  </section>;
}
