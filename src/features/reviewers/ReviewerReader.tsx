import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ContentClient } from '../../content/loader';
import type { ContentManifest, ContentResource, Reviewer } from '../../types/content';
import { Markdown } from '../../ui/Markdown';
import { Sources } from '../../ui/Sources';
import { StudyMedia } from '../../ui/StudyMedia';
import { SelfChecks } from './SelfChecks';
import type { ReviewerSession, ReviewerSessions } from './session';
import { ConfirmDialog } from '../../ui/ConfirmDialog';

export interface ReaderProps { reviewer: Reviewer; resource: ContentResource; manifest: ContentManifest; client: ContentClient; sessions: ReviewerSessions }
export function ReviewerReader({ reviewer, resource, manifest, client, sessions }: ReaderProps) {
  const [session, setSession] = useState(() => sessions.read(reviewer.id, reviewer.revision));
  const [resetRead, setResetRead] = useState(false);
  const currentSession = useRef(session);
  const [, redraw] = useState(0);
  useEffect(() => sessions.progress?.subscribe(() => redraw(value => value + 1)), [sessions]);
  const prefix = useId();
  const root = useRef<HTMLDivElement>(null);
  const initialSection = useRef(session.sectionId);
  const update = useCallback((change: (previous: ReviewerSession) => ReviewerSession) => setSession(previous => {
    if (sessions.progress && !sessions.progress.canEdit()) return previous;
    const next = change({ ...previous, scrollOffset: currentSession.current.scrollOffset ?? 0 }); currentSession.current = next; sessions.write(next); return next;
  }), [sessions]);
  const sectionElement = (id: string) => document.getElementById(`${prefix}-${id}`);
  useLayoutEffect(() => { if (initialSection.current) sectionElement(initialSection.current)?.scrollIntoView?.({ block: 'start' }); const scroll = root.current?.closest('.window-content'); if (scroll && session.scrollOffset) scroll.scrollTop = session.scrollOffset; }, []);
  useEffect(() => {
    const scroll = root.current?.closest('.window-content'); if (!scroll) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const save = () => { if (timer) clearTimeout(timer); timer = undefined; const next = { ...currentSession.current, scrollOffset: Math.max(0, scroll.scrollTop) }; sessions.write(next); currentSession.current = next; };
    const flush = () => { save(); void sessions.progress?.flush(); };
    const listener = () => { if (timer) clearTimeout(timer); timer = setTimeout(save, 100); };
    scroll.addEventListener('scroll', listener); window.addEventListener('pagehide', flush);
    return () => { if (timer) flush(); scroll.removeEventListener('scroll', listener); window.removeEventListener('pagehide', flush); };
  }, [sessions]);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    let active = true;
    const visibleSections = new Set<string>();
    const observer = new IntersectionObserver(entries => {
      if (!active) return;
      for (const entry of entries) {
        const id = entry.target.getAttribute('data-section-id');
        if (id) { if (entry.isIntersecting) visibleSections.add(id); else visibleSections.delete(id); }
      }
      const id = reviewer.sections.find(section => visibleSections.has(section.id))?.id;
      if (id) update(previous => previous.sectionId === id ? previous : { ...previous, sectionId: id });
    }, { root: root.current?.closest('.window-content') ?? null, rootMargin: '0px 0px -40px 0px' });
    root.current?.querySelectorAll('[data-section-id]').forEach(element => observer.observe(element));
    return () => { active = false; observer.disconnect(); };
  }, [reviewer.id, update]);
  const jump = (id: string) => {
    update(previous => ({ ...previous, sectionId: id }));
    const heading = sectionElement(id); heading?.focus({ preventScroll: true }); heading?.scrollIntoView?.({ block: 'start' });
  };
  const sources = reviewer.sources ?? [];
  return <div class="reviewer-reader" ref={root}><header class="reader-header"><p class="eyebrow">Reviewer · Read, recall, revisit</p><p class="reader-title">{reviewer.title}</p>{reviewer.description && <p>{reviewer.description}</p>}
    <div class="reader-read-state"><button disabled={sessions.progress && !sessions.progress.canEdit()} aria-pressed={session.read} onClick={() => { if (session.read) setResetRead(true); else update(previous => ({ ...previous, read: true })); }}>Mark as read</button><span role="status">{session.read ? 'Marked as read.' : 'Not marked as read.'}</span></div><p class="visit-note">Your place and read mark save on this browser. Self-check answers last for this visit only. Check progress saving before leaving.</p>
    {resetRead && <ConfirmDialog title="Clear this read mark?" confirm="Clear read mark" onCancel={() => setResetRead(false)} onConfirm={() => { update(previous => ({ ...previous, read: false })); setResetRead(false); }}><p>Your reading place and assessment history are kept.</p></ConfirmDialog>}
  </header><div class="reader-layout"><nav class="reader-sections" aria-label="Reviewer sections"><h3>Inside this reviewer</h3>{reviewer.sections.map(section => <button key={section.id} aria-current={session.sectionId === section.id ? 'location' : undefined} onClick={() => jump(section.id)}>{section.heading}</button>)}</nav>
    <div class="reader-material">{reviewer.sections.map(section => <section key={section.id} class="reader-section" aria-labelledby={`${prefix}-${section.id}`}><h3 data-section-id={section.id} id={`${prefix}-${section.id}`} tabIndex={-1}>{section.heading}</h3>
      {section.blocks.map(block => <div key={block.id} class={`reviewer-block block-${block.type}`}>
        {block.heading ? <h4>{block.heading}</h4> : block.type !== 'text' && <p class="block-kind">{block.type === 'example' ? 'Example' : 'Summary'}</p>}
        <Markdown body={block.body} headingBase={block.heading ? 4 : 3} /><StudyMedia items={block.media ?? []} sources={sources} client={client} /><Sources sources={sources} ids={block.sourceIds ?? []} />
      </div>)}
      <SelfChecks ids={section.selfCheckQuestionIds ?? []} resource={resource} manifest={manifest} client={client} session={session} opened={session.openChecks.includes(section.id)}
        onOpenChange={opened => update(previous => ({ ...previous, openChecks: opened ? [...new Set([...previous.openChecks, section.id])] : previous.openChecks.filter(id => id !== section.id) }))}
        onChange={(id, state) => update(previous => ({ ...previous, checks: { ...previous.checks, [id]: state } }))} />
    </section>)}<footer class="reader-sources"><Sources sources={sources} full /></footer></div>
  </div></div>;
}
