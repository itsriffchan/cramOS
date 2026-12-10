import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ContentClient } from '../../content/loader';
import type { ContentManifest, ContentResource, Reviewer } from '../../types/content';
import { Markdown } from '../../ui/Markdown';
import { Sources } from '../../ui/Sources';
import { StudyMedia } from '../../ui/StudyMedia';
import { SelfChecks } from './SelfChecks';
import type { ReviewerSession, ReviewerSessions } from './session';

export interface ReaderProps { reviewer: Reviewer; resource: ContentResource; manifest: ContentManifest; client: ContentClient; sessions: ReviewerSessions }
export function ReviewerReader({ reviewer, resource, manifest, client, sessions }: ReaderProps) {
  const [session, setSession] = useState(() => sessions.read(reviewer.id, reviewer.revision));
  const prefix = useId();
  const root = useRef<HTMLDivElement>(null);
  const initialSection = useRef(session.sectionId);
  const update = useCallback((change: (previous: ReviewerSession) => ReviewerSession) => setSession(previous => {
    const next = change(previous); sessions.write(next); return next;
  }), [sessions]);
  const sectionElement = (id: string) => document.getElementById(`${prefix}-${id}`);
  useLayoutEffect(() => { if (initialSection.current) sectionElement(initialSection.current)?.scrollIntoView?.({ block: 'start' }); }, []);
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
    <div class="reader-read-state"><button aria-pressed={session.read} onClick={() => update(previous => ({ ...previous, read: !previous.read }))}>Mark as read</button><span role="status">{session.read ? 'Marked as read for this visit.' : 'Not marked as read.'}</span></div><p class="visit-note">Your place, read mark and self-checks are temporary. They are not saved across reloads yet.</p>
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
