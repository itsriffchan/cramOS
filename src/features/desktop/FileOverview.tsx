import { useEffect, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';
import type { ContentClient } from '../../content/loader';
import type { ContentDocument, ContentResource, YearLevel } from '../../types/content';
import { subjectUrl } from '../../app/routes';
import { Icon } from '../../ui/Icon';
import type { ReaderProps } from '../reviewers/ReviewerReader';
import type { ReviewerSessions } from '../reviewers/session';
import type { ContentManifest } from '../../types/content';
import type { StudyProps } from '../study/StudyWindow';
import type { StudySessions } from '../study/session';

export function FileOverview({ client, resource, year, onOpened, manifest, sessions, studySessions, attemptId }: { client: ContentClient; resource: ContentResource; year: YearLevel; onOpened: (id: string) => void; manifest: ContentManifest; sessions: ReviewerSessions; studySessions: StudySessions; attemptId?: string }) {
  const [state, setState] = useState<{ document?: ContentDocument; Reader?: ComponentType<ReaderProps>; Study?: ComponentType<StudyProps>; error?: string }>({});
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({});
    if (resource.kind === 'assessment' || resource.kind === 'practice-exam') {
      void import('../study/StudyWindow').then(module => { if (!controller.signal.aborted) { setState({ Study: module.StudyWindow }); onOpened(resource.id); } }).catch(() => { if (!controller.signal.aborted) setState({ error: 'The study session could not be opened. Please try again.' }); });
      return () => controller.abort();
    }
    void client.document(resource, controller.signal).then(async document => {
      const reader = document.kind === 'reviewer' ? await import('../reviewers/ReviewerReader') : null;
      if (!controller.signal.aborted) { setState({ document, ...(reader ? { Reader: reader.ReviewerReader } : {}) }); onOpened(resource.id); }
    }).catch((error: unknown) => { if (!controller.signal.aborted) setState({ error: error instanceof Error ? error.message : 'This file could not be opened.' }); });
    return () => controller.abort();
  }, [client, resource, retry, onOpened]);
  const collection = resource.kind === 'reviewer' ? 'reviewers' : resource.kind === 'assessment' ? 'assessments' : 'practice';
  return <article class="file-overview"><a class="back-link" href={subjectUrl(year, resource.subjectId, collection)}>Back to study apps</a>
    {state.error ? <div class="empty-state" role="alert"><Icon name="info" /><h3>This file couldn't be opened</h3><p>{state.error}</p><button onClick={() => setRetry(value => value + 1)}>Try again</button></div>
      : state.Study ? <state.Study client={client} resource={resource} manifest={manifest} year={year} sessions={studySessions} {...(attemptId ? { attemptId } : {})} />
      : !state.document ? <p role="status">Opening study file…</p>
      : state.document.kind === 'reviewer' && state.Reader ? <state.Reader key={`${state.document.id}@${state.document.revision}`} reviewer={state.document} resource={resource} manifest={manifest} client={client} sessions={sessions} /> : null}
  </article>;
}
