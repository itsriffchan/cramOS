import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ContentClient } from '../../content/loader';
import type { ContentManifest, ContentResource } from '../../types/content';
import { correctAnswerText, emptyResponse, evaluateResponse } from '../../engine/answers';
import { Markdown } from '../../ui/Markdown';
import { Sources } from '../../ui/Sources';
import { StudyMedia } from '../../ui/StudyMedia';
import { QuestionFields } from '../study/questions/QuestionFields';
import { loadSelfChecks, type LoadedSelfCheck } from './loadSelfChecks';
import type { ReviewerSession, SelfCheckState } from './session';

function Check({ item, state, onChange, client }: { item: LoadedSelfCheck; state: SelfCheckState | undefined; onChange: (state: SelfCheckState) => void; client: ContentClient }) {
  const titleId = useId();
  const answer = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const revealed = state?.revealed ?? false;
  const previousReveal = useRef(revealed);
  useLayoutEffect(() => {
    if (previousReveal.current !== revealed) { if (revealed) answer.current?.focus(); else title.current?.focus(); }
    previousReveal.current = revealed;
  }, [revealed]);
  if ('error' in item) return <p class="content-warning" role="status">{item.error}</p>;
  const { question, sources } = item;
  const response = state?.response ?? emptyResponse(question);
  let result: ReturnType<typeof evaluateResponse>;
  try { result = evaluateResponse(question, response); } catch { return <p class="content-warning" role="alert">This self-check could not be displayed. The reading material is still available.</p>; }
  return <section class="self-check-card" aria-labelledby={titleId}><h4 ref={title} tabIndex={-1} id={titleId}>Check your understanding</h4><Markdown body={question.prompt} headingBase={4} /><StudyMedia items={question.media ?? []} sources={sources} client={client} />
    <QuestionFields question={question} response={response} disabled={revealed} onChange={response => { if (!revealed) onChange({ response, revealed: false }); }} />
    {!revealed ? <button class="primary" onClick={() => onChange({ response, revealed: true })}>Reveal answer and explanation</button>
      : <div ref={answer} class="self-check-feedback" tabIndex={-1} role="region" aria-label="Self-check feedback"><p role="status">{result.correct ? 'That’s right.' : result.complete ? 'A little more to revisit.' : 'Here is the answer for your review.'}</p><h5>Correct answer</h5><ul>{correctAnswerText(question).map(text => <li key={text}>{text}</li>)}</ul><h5>Explanation</h5><Markdown body={question.explanation} headingBase={5} /><Sources sources={sources} ids={question.sourceIds} full /><button onClick={() => onChange({ response: emptyResponse(question), revealed: false })}>Reset self-check</button></div>}
  </section>;
}

export function SelfChecks({ ids, resource, manifest, client, session, onChange, opened, onOpenChange }: {
  ids: string[]; resource: ContentResource; manifest: ContentManifest; client: ContentClient; session: ReviewerSession; onChange: (id: string, state: SelfCheckState) => void; opened: boolean; onOpenChange: (opened: boolean) => void;
}) {
  const openButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousOpen = useRef(opened);
  useLayoutEffect(() => {
    if (previousOpen.current !== opened) { if (opened) heading.current?.focus(); else openButton.current?.focus(); }
    previousOpen.current = opened;
  }, [opened]);
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<{ items?: LoadedSelfCheck[]; error?: string }>({});
  const idsKey = ids.join(',');
  useEffect(() => {
    if (!opened) return;
    const controller = new AbortController(); setState({});
    void loadSelfChecks(client, manifest, resource, ids, controller.signal).then(items => { if (!controller.signal.aborted) setState({ items }); }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ error: error instanceof Error ? error.message : 'Self-checks could not be loaded.' });
    });
    return () => controller.abort();
  }, [opened, retry, client, manifest, resource, idsKey]);
  if (!ids.length) return null;
  return <div class="self-checks"><h4 ref={heading} tabIndex={-1}>Optional self-checks</h4><p class="muted">Try recalling first. Reveal an answer when you’re ready; reset to try again. These are ungraded.</p>
    {!opened ? <button ref={openButton} onClick={() => onOpenChange(true)}>Open self-checks</button> : <>
      {state.error ? <p role="alert">{state.error}</p> : !state.items ? <p role="status">Loading self-checks…</p> : state.items.map(item => <Check key={item.id} item={item} state={Object.hasOwn(session.checks, item.id) ? session.checks[item.id] : undefined} onChange={state => onChange(item.id, state)} client={client} />)}
      {(state.error || state.items?.some(item => 'error' in item)) && <button onClick={() => { client.clear(); setRetry(value => value + 1); }}>Retry self-checks</button>}
      <button class="hide-self-checks" onClick={() => onOpenChange(false)}>Hide self-checks</button>
    </>}
  </div>;
}
