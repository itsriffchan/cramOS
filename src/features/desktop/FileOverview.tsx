import { useEffect, useState } from 'preact/hooks';
import type { ContentClient } from '../../content/loader';
import type { ContentDocument, ContentResource, YearLevel } from '../../types/content';
import { subjectUrl } from '../../app/routes';
import { Icon } from '../../ui/Icon';

export function FileOverview({ client, resource, year, onOpened }: { client: ContentClient; resource: ContentResource; year: YearLevel; onOpened: (id: string) => void }) {
  const [state, setState] = useState<{ document?: ContentDocument; error?: string }>({});
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({});
    void client.document(resource, controller.signal).then(document => {
      if (!controller.signal.aborted) { setState({ document }); onOpened(resource.id); }
    }).catch((error: unknown) => { if (!controller.signal.aborted) setState({ error: error instanceof Error ? error.message : 'This file could not be opened.' }); });
    return () => controller.abort();
  }, [client, resource, retry, onOpened]);
  const collection = resource.kind === 'reviewer' ? 'reviewers' : resource.kind === 'assessment' ? 'assessments' : 'practice';
  return <article class="file-overview"><a class="back-link" href={subjectUrl(year, resource.subjectId, collection)}>Back to folder</a>
    {state.error ? <div class="empty-state" role="alert"><Icon name="info" /><h3>This file couldn't be opened</h3><p>{state.error}</p><button onClick={() => setRetry(value => value + 1)}>Try again</button></div>
      : !state.document ? <p role="status">Opening study file…</p>
      : <><p class="eyebrow">{resource.kind === 'reviewer' ? 'Reviewer' : resource.kind === 'assessment' ? 'Assessment' : 'Practice exam'} · File overview</p><h3>{state.document.title}</h3>{state.document.description && <p>{state.document.description}</p>}
        {state.document.kind === 'reviewer' ? <><p class="muted">A structured guide for reading, examples and recall.</p><h4>Inside this reviewer</h4><ol class="section-list">{state.document.sections.map(section => <li key={section.id}>{section.heading}</li>)}</ol><div class="sample-banner"><Icon name="book" /><p>The reading view is coming next. Your file is ready in the library.</p></div></>
          : state.document.kind === 'assessment' || state.document.kind === 'practice-exam' ? <><dl class="file-facts"><div><dt>Selection</dt><dd>{state.document.kind === 'assessment' ? `${state.document.selection.questionIds.length} curated questions` : 'Assembled from your selected topics'}</dd></div><div><dt>Time</dt><dd>Elapsed time · no countdown</dd></div><div><dt>Answer review</dt><dd>After submission</dd></div><div><dt>Passing threshold</dt><dd>{state.document.settings.scoring.passingPercent}%</dd></div></dl><div class="sample-banner"><Icon name="check" /><p>Study sessions are coming soon. For now, explore your files and folders.</p></div></> : null}
      </>}
  </article>;
}
