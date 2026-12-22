import { useEffect, useRef, useState } from 'preact/hooks';
import { contentUrl, savedUrl } from '../../app/routes';
import type { ContentClient } from '../../content/loader';
import type { Assessment, PracticeExam, ContentManifest, ContentResource, YearLevel } from '../../types/content';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { AssessmentView } from './AssessmentView';
import { Results } from './Results';
import { loadAssessment } from './loadAssessment';
import { useStudySessions, type StudySessions } from './session';
import { downloadJson } from '../../persistence/download';
import { PracticeSetup } from './PracticeSetup';
import { StudyOptions } from './StudyOptions';
import type { ResolvedQuestion } from '../../engine/attempt';
import type { PracticeRequest } from '../../engine/practice';

export interface StudyProps { client: ContentClient; resource: ContentResource; manifest: ContentManifest; year: YearLevel; sessions: StudySessions; attemptId?: string; navigate: (href: string) => void }
export function StudyWindow({ client, resource, manifest, year, sessions, attemptId, navigate }: StudyProps) {
  useStudySessions(sessions);
  const [definition, setDefinition] = useState<Assessment | PracticeExam>(), [retry, setRetry] = useState(0);
  const [error, setError] = useState(''), [starting, setStarting] = useState(false), [examMode, setExamMode] = useState(false);
  const [retaking, setRetaking] = useState(() => sessions.takeRetake(resource.id)), [abandon, setAbandon] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const latest = attemptId ? sessions.find(attemptId) : sessions.latest(resource.id), active = sessions.active();
  const conflict = !!active && (retaking || !latest || latest.status === 'abandoned');
  const showAttempt = latest && (latest.status !== 'abandoned' || !!attemptId) && !retaking;
  const needsSetup = !showAttempt && !conflict;
  useEffect(() => {
    if (!needsSetup) return;
    const controller = new AbortController(); setDefinition(undefined); setError('');
    void client.document(resource, controller.signal).then(document => {
      if (controller.signal.aborted) return;
      if (document.kind !== 'assessment' && document.kind !== 'practice-exam') throw new Error('This file cannot start a study session.');
      setDefinition(document); setExamMode(document.settings.navigation === 'forward-only' || (document.settings.allowExamMode && latest?.settings.navigation === 'forward-only'));
    }).catch((error: unknown) => { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'This study file could not be opened.'); });
    return () => controller.abort();
  }, [client, resource, needsSetup, retry]);
  useEffect(() => () => pending.current?.abort(), []);
  const start = async (practice?: { pool: ResolvedQuestion[]; request: PracticeRequest }) => {
    if (!definition || !sessions.canEdit() || starting) return;
    const controller = new AbortController(); pending.current = controller; setStarting(true); setError('');
    try {
      const questions = definition.kind === 'assessment' ? await loadAssessment(client, manifest, resource, definition, controller.signal) : practice?.pool;
      if (!questions) throw new Error('Load the practice pool and choose your settings first.');
      controller.signal.throwIfAborted(); const attempt = await sessions.start(definition, questions, year, examMode, practice?.request); if (attempt) setRetaking(false);
    } catch (error) { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'This study session could not start.'); }
    finally { if (!controller.signal.aborted) setStarting(false); }
  };
  const download = () => {
    if (!latest) return;
    downloadJson(sessions.backup(), `cramos-recovery-${latest.id}.json`);
  };
  const retake = () => {
    if (attemptId && latest) { sessions.requestRetake(resource.id); navigate(contentUrl(year, latest.kind === 'practice-exam' ? 'practice' : 'assessment', resource.id)); }
    else setRetaking(true);
  };
  if (conflict) return <section class="study-setup"><h3>You have an active session</h3><p>{active.title} is still running. Resume it or abandon it before starting another study session.</p><a class="button primary" href={savedUrl(active.year, active.id)}>Resume active {active.kind === 'practice-exam' ? 'practice exam' : 'assessment'}</a><button disabled={!sessions.canEdit()} onClick={() => setAbandon(true)}>Abandon active session</button>
    {abandon && <ConfirmDialog title="Abandon the active session?" confirm="Abandon session" onCancel={() => setAbandon(false)} onConfirm={() => { setAbandon(false); void sessions.commit(active.id, { type: 'abandon' }); }}><p>Its answers will not produce a submitted result. This cannot be undone.</p></ConfirmDialog>}
  </section>;
  if (showAttempt) return <>{latest.status === 'active' ? <AssessmentView attempt={latest} sessions={sessions} client={client} /> : latest.status === 'submitted' ? <Results key={latest.id} attempt={latest} client={client} onRetake={retake} /> : <section class="study-results"><h3>Session abandoned</h3><p>This session has no submitted result. Its saved snapshot is kept in your history.</p><button onClick={retake}>Retake {latest.kind === 'practice-exam' ? 'practice exam' : 'assessment'}</button></section>}
    {latest.kind === 'practice-exam' && <div class="visit-export"><button onClick={download}>Download session snapshot</button><small>Import from Continue studying when browser saving is available.</small></div>}</>;
  if (definition?.kind === 'assessment') return <div class="assessment-paper-spread">
    <section class="study-setup assessment-cover"><p class="eyebrow">Assessment · overview</p><h3>{definition.title}</h3><p>{definition.description}</p>
      <dl class="file-facts"><div><dt>Questions</dt><dd>{definition.selection.questionIds.length} fixed questions</dd></div></dl>
      <StudyOptions part="facts" settings={definition.settings} examMode={examMode} onExamMode={setExamMode} disabled={!sessions.canEdit() || starting} />

    </section>
    <section class="study-setup assessment-cover" aria-label="Assessment instructions"><p class="eyebrow">Before you begin</p><h3>Instructions</h3>
      <StudyOptions part="controls" settings={definition.settings} examMode={examMode} onExamMode={setExamMode} disabled={!sessions.canEdit() || starting} />
      <button class="primary" disabled={!sessions.canEdit() || starting} onClick={() => void start()}>{starting ? 'Preparing questions…' : 'Start assessment'}</button>
      {error && <div role="alert"><p>{error}</p><button disabled={starting} onClick={() => { client.clear(); setRetry(value => value + 1); }}>Reload assessment</button></div>}
    </section>
  </div>;
  return <section class={resource.kind === 'assessment' ? 'study-setup assessment-cover' : 'study-setup'}><p class="eyebrow">{resource.kind === 'practice-exam' ? 'Practice exam' : 'Assessment'} · setup</p><h3>{definition?.title ?? resource.title}</h3>
    {definition ? <><p>{definition.description}</p>{definition.kind === 'practice-exam' ? <PracticeSetup key={definition.id + '@' + definition.revision} definition={definition} client={client} manifest={manifest} starting={starting} enabled={sessions.canEdit()} examMode={examMode} onExamMode={setExamMode} onStart={(pool, request) => void start({ pool, request })} {...(latest?.practice ? { previous: latest.practice } : {})} /> : null}</> : !error && <p role="status">Opening study setup…</p>}
    {error && <div role="alert"><p>{error}</p><button disabled={starting} onClick={() => { client.clear(); setRetry(value => value + 1); }}>Reload {resource.kind === 'practice-exam' ? 'practice exam' : 'assessment'}</button></div>}
  </section>;
}
