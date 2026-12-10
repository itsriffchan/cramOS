import { useEffect, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';
import type { ContentClient } from '../../content/loader';
import type { ContentDocument, ContentResource, YearLevel } from '../../types/content';
import { subjectUrl } from '../../app/routes';
import { Icon } from '../../ui/Icon';
import type { ReaderProps } from '../reviewers/ReviewerReader';
import type { ReviewerSessions } from '../reviewers/session';
import type { ContentManifest } from '../../types/content';

export function FileOverview({ client, resource, year, onOpened, manifest, sessions }: { client: ContentClient; resource: ContentResource; year: YearLevel; onOpened: (id: string) => void; manifest: ContentManifest; sessions: ReviewerSessions }) {
  const [state, setState] = useState<{ document?: ContentDocument; Reader?: ComponentType<ReaderProps>; error?: string }>({});
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({});
    void client.document(resource, controller.signal).then(async document => {
      const reader = document.kind === 'reviewer' ? await import('../reviewers/ReviewerReader') : null;
      if (!controller.signal.aborted) { setState({ document, ...(reader ? { Reader: reader.ReviewerReader } : {}) }); onOpened(resource.id); }
    }).catch((error: unknown) => { if (!controller.signal.aborted) setState({ error: error instanceof Error ? error.message : 'This file could not be opened.' }); });
    return () => controller.abort();
  }, [client, resource, retry, onOpened]);
  const collection = resource.kind === 'reviewer' ? 'reviewers' : resource.kind === 'assessment' ? 'assessments' : 'practice';
  return <article class="file-overview"><a class="back-link" href={subjectUrl(year, resource.subjectId, collection)}>Back to folder</a>
    {state.error ? <div class="empty-state" role="alert"><Icon name="info" /><h3>This file couldn't be opened</h3><p>{state.error}</p><button onClick={() => setRetry(value => value + 1)}>Try again</button></div>
      : !state.document ? <p role="status">Opening study file…</p>
      : <>{state.document.kind !== 'reviewer' && <><p class="eyebrow">{resource.kind === 'assessment' ? 'Assessment' : 'Practice exam'} · File overview</p><h3>{state.document.title}</h3>{state.document.description && <p>{state.document.description}</p>}</>}
        {state.document.kind === 'reviewer' && state.Reader ? <state.Reader key={`${state.document.id}@${state.document.revision}`} reviewer={state.document} resource={resource} manifest={manifest} client={client} sessions={sessions} />
          : state.document.kind === 'assessment' || state.document.kind === 'practice-exam' ? <><dl class="file-facts"><div><dt>Selection</dt><dd>{state.document.kind === 'assessment' ? `${state.document.selection.questionIds.length} curated questions` : 'Assembled from your selected topics'}</dd></div><div><dt>Time</dt><dd>Elapsed time · no countdown</dd></div><div><dt>Answer review</dt><dd>After submission</dd></div><div><dt>Passing threshold</dt><dd>{state.document.settings.scoring.passingPercent}%</dd></div></dl><div class="sample-banner"><Icon name="check" /><p>Study sessions are coming soon. For now, explore your files and folders.</p></div></> : null}
      </>}
  </article>;
}
