import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Dispatch, StateUpdater } from 'preact/hooks';
import type { ContentManifest, ContentResource, Subject, YearLevel } from '../../types/content';
import { modeUrl, reviewerCatalogUrl } from '../../app/routes';
import { Icon } from '../../ui/Icon';
import { CatalogKeyboard } from './CatalogKeyboard';
import { ModeMaterials } from './ModeApp';
import { yearTitle } from './YearChooser';

type ShelfSubject = { subject: Subject; modules: ContentResource[]; description: string };
const modulePreviewLimit = 3;
const coverPageSize = 3;
const catalogPageSize = 3;
const libraryRoomArt = new URL('../../assets/reviewer-library-room.webp', import.meta.url).href;
const catalogTableArt = new URL('../../assets/reviewer-catalog-table.webp', import.meta.url).href;
const catalogComputerArt = new URL('../../assets/reviewer-reference-computer.webp', import.meta.url).href;

export const initialReviewerBrowse = { shelfPage: 0, catalogPage: 0, query: '' };
type ReviewerBrowse = typeof initialReviewerBrowse;
export const reviewerCatalogSearchId = 'reviewer-catalog-search';

function reviewerSubjects(manifest: ContentManifest, year: YearLevel): ShelfSubject[] {
  const bySubject = new Map<string, ContentResource[]>();
  for (const resource of manifest.resources) {
    if (resource.kind !== 'reviewer') continue;
    const modules = bySubject.get(resource.subjectId);
    if (modules) modules.push(resource);
    else bySubject.set(resource.subjectId, [resource]);
  }
  return manifest.subjects.flatMap(subject => {
    const modules = bySubject.get(subject.id);
    if (!modules || !subject.yearLevels.includes(year)) return [];
    modules.sort((a, b) => a.title.localeCompare(b.title));
    return [{ subject, modules, description: subject.description?.trim() || `Topics: ${subject.topics.map(topic => topic.title).join(', ')}.` }];
  }).sort((a, b) => a.subject.title.localeCompare(b.subject.title));
}

const moduleCount = (count: number) => `${count} ${count === 1 ? 'module' : 'modules'}`;
const subjectHref = (year: YearLevel, id: string) => modeUrl(year, 'reviewers', id);
const pagesFor = (count: number, pageSize: number) => Math.max(1, Math.ceil(count / pageSize));
const pageItems = <T,>(items: T[], page: number, pageSize: number) => items.slice(page * pageSize, (page + 1) * pageSize);

function PageControls({ label, page, pages, onPage }: { label: 'Shelf' | 'Results'; page: number; pages: number; onPage: (page: number) => void }) {
  return <div class="library-pager" aria-label={`${label} pages`} role="group">
    {pages > 1 && <button type="button" aria-label={`Previous ${label.toLowerCase()} page`} disabled={page === 0} onClick={() => onPage(page - 1)}>‹</button>}
    <span aria-live="polite"><span class="sr-only">Page </span>{page + 1} / {pages}</span>
    {pages > 1 && <button type="button" aria-label={`Next ${label.toLowerCase()} page`} disabled={page + 1 === pages} onClick={() => onPage(page + 1)}>›</button>}
  </div>;
}

function CatalogComputer({ year }: { year: YearLevel }) {
  return <div class="library-table-side">
    <a id="reviewer-open-catalog" class="library-table-card" href={reviewerCatalogUrl(year)} aria-label="Library catalog (OPAC)">
      <span class="library-computer-art" aria-hidden="true">
        <span class="library-reference-computer">
          <img src={catalogComputerArt} alt="" width={972} height={583} />
          <span class="library-crt-screen">OPAC</span>
        </span>
        <span class="library-desk-art"><img src={catalogTableArt} alt="" width={600} height={512} /></span>
      </span>
      <span class="library-table-label">Library catalog</span>
    </a>
  </div>;
}

function SubjectShelves({ subjects, year, browse, onBrowse }: {
  subjects: ShelfSubject[]; year: YearLevel; browse: ReviewerBrowse; onBrowse: Dispatch<StateUpdater<ReviewerBrowse>>;
}) {
  const pages = pagesFor(subjects.length, coverPageSize);
  const page = Math.min(browse.shelfPage, pages - 1);
  const covers = pageItems(subjects, page, coverPageSize);
  const [focused, setFocused] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const active = hovered ?? focused;
  const preview = covers.find(item => item.subject.id === active);
  const cabinet = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const shelf = cabinet.current;
    const cover = active ? document.getElementById(`reviewer-cover-${active}`) : null;
    if (!shelf || !cover) return;
    const position = () => {
      const area = shelf.getBoundingClientRect();
      const book = cover.getBoundingClientRect();
      shelf.style.setProperty('--preview-x', `${book.left + book.width / 2 - area.left}px`);
      shelf.style.setProperty('--preview-above', `${area.bottom - book.top + 6}px`);
      shelf.style.setProperty('--preview-below', `${book.bottom - area.top + 6}px`);
    };
    position();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(position);
    observer.observe(shelf);
    observer.observe(cover);
    return () => observer.disconnect();
  }, [active]);

  useEffect(() => {
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable], dialog, .start-launcher')) return;
      setHovered(null);
      setFocused(null);
    };
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, []);

  const first = Array.from(covers[0]?.subject.title.trim() ?? '')[0]?.toLocaleUpperCase();
  const last = Array.from(covers.at(-1)?.subject.title.trim() ?? '')[0]?.toLocaleUpperCase();
  const range = first === last ? first : `${first}–${last}`;

  return <div class="reviewer-shelf-layout" ref={cabinet} onPointerLeave={() => setHovered(null)}>
    <div class="reviewer-dim-shelf" aria-hidden="true">
      <div class="cabinet-decor"><span class="cabinet-vase" /><span class="cabinet-clock" /><span class="cabinet-globe" /><span class="cabinet-books cabinet-books-upright" /></div>
    </div>
    <section class="reviewer-shelf" aria-labelledby="reviewer-shelf-label">
      <header class="reviewer-shelf-sign">
        <h3 id="reviewer-shelf-label">Subjects</h3>
        {pages > 1 && <PageControls label="Shelf" page={page} pages={pages} onPage={shelfPage => { setHovered(null); setFocused(null); onBrowse(previous => ({ ...previous, shelfPage })); }} />}
        {range && <span class="shelf-range" aria-hidden="true">{range}</span>}
      </header>
      {covers.length ? <ul class="subject-bookshelf" aria-label="Reviewer subjects">
        {covers.map(({ subject, modules, description }) => {
          const coverId = `reviewer-cover-${subject.id}`;
          return <li key={subject.id}>
            <a id={coverId} class="subject-cover" href={subjectHref(year, subject.id)}
              aria-labelledby={`${coverId}-title ${coverId}-code ${coverId}-count`} aria-describedby={`${coverId}-details`}
              data-preview={active === subject.id || undefined}
              onPointerEnter={event => { if (event.pointerType !== 'touch') setHovered(subject.id); }}
              onFocus={() => { setHovered(null); setFocused(subject.id); }} onBlur={() => setFocused(null)}>
              <small id={`${coverId}-code`} class="subject-cover-code">{subject.courseCode ?? 'Course code TBA'}</small>
              <strong id={`${coverId}-title`}>{subject.title}</strong>
              <span class="subject-cover-art" aria-hidden="true"><Icon name="paper" /></span>
              <span id={`${coverId}-count`} class="sr-only">{moduleCount(modules.length)}</span>
            </a>
            <span id={`${coverId}-details`} class="reviewer-cover-details">
              {description} <span>Modules: {modules.slice(0, modulePreviewLimit).map(module => module.title).join(', ')}.{modules.length > modulePreviewLimit && ` Plus ${modules.length - modulePreviewLimit} more.`}</span>
            </span>
          </li>;
        })}
      </ul> : <div class="subject-shelf-empty"><h4>No subjects yet</h4><p>Reviewers for this year are still to come.</p></div>}
    </section>
    <div class="reviewer-dim-shelf" aria-hidden="true">
      <div class="cabinet-decor"><span class="cabinet-books cabinet-books-stacked" /><span class="cabinet-picture" /><span class="cabinet-box" /><span class="cabinet-plant" /></div>
    </div>
    {preview && <>
      <div class="reviewer-preview reviewer-module-card" aria-hidden="true">
        <p class="reviewer-preview-label">Module preview <small>{moduleCount(preview.modules.length)}</small></p>
        <ul>{preview.modules.slice(0, modulePreviewLimit).map(module => <li key={module.id}>{module.title}</li>)}</ul>
        {preview.modules.length > modulePreviewLimit && <small>+{preview.modules.length - modulePreviewLimit} more</small>}
      </div>
      <div class="reviewer-preview reviewer-description-card" aria-hidden="true">
        <p class="reviewer-preview-label">{preview.subject.title}</p><p>{preview.description}</p>
      </div>
    </>}
  </div>;
}

function bookMatches(subject: Subject, words: string[]) {
  const text = [subject.title, subject.courseCode, ...subject.topics.map(topic => topic.title), ...(subject.tags ?? [])].join(' ').toLowerCase();
  return words.every(word => text.includes(word));
}

function ReviewerCatalog({ subjects, year, browse, onBrowse }: {
  subjects: ShelfSubject[]; year: YearLevel; browse: ReviewerBrowse; onBrowse: Dispatch<StateUpdater<ReviewerBrowse>>;
}) {
  const search = useRef<HTMLInputElement>(null);
  const [pressed, setPressed] = useState<ReadonlySet<string>>(() => new Set());
  const { query } = browse;
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = words.length ? subjects.filter(({ subject }) => bookMatches(subject, words)) : subjects;
  const pages = pagesFor(results.length, catalogPageSize);
  const page = Math.min(browse.catalogPage, pages - 1);
  const visible = pageItems(results, page, catalogPageSize);

  const changeQuery = (value: string) => onBrowse(previous => ({ ...previous, query: value, catalogPage: 0 }));
  const setKey = (code: string, down: boolean) => {
    if (!code || code === 'Unidentified') return;
    setPressed(previous => {
      if (previous.has(code) === down) return previous;
      const next = new Set(previous);
      if (down) next.add(code);
      else next.delete(code);
      return next;
    });
  };

  const panel = <section class="reviewer-catalog" aria-labelledby="reviewer-catalog-heading">
    <div class="catalog-console">
      <div class="catalog-heading">
        <h3 id="reviewer-catalog-heading">Library catalog</h3>
        <span>{yearTitle(year)}</span>
      </div>
      <div class="catalog-search" role="search" aria-label="Library catalog">
        <label for={reviewerCatalogSearchId}>Search books</label>
        <div class="catalog-query">
          <input id={reviewerCatalogSearchId} ref={search} type="search" value={query} placeholder="Title, course code, topic or tag"
            onInput={event => changeQuery(event.currentTarget.value)} onKeyDown={event => setKey(event.code, true)}
            onKeyUp={event => setKey(event.code, false)} onBlur={() => setPressed(previous => previous.size ? new Set() : previous)} />
          <button type="button" onClick={() => { changeQuery(''); search.current?.focus(); }} disabled={!query}>Clear search</button>
        </div>
      </div>
    </div>
    <div class="catalog-results">
      <table class="catalog-table" aria-label="Catalog results">
        <thead><tr><th scope="col">Course code</th><th scope="col">Subject</th><th scope="col">Modules</th></tr></thead>
        <tbody>
          {visible.map(({ subject, modules, description }) => <tr key={subject.id}>
            <td class="catalog-course-code">{subject.courseCode ?? 'TBA'}</td>
            <td>
              <a class="catalog-entry" id={`reviewer-result-${subject.id}`} href={subjectHref(year, subject.id)} aria-describedby={`catalog-details-${subject.id}`}>
                {subject.title}
              </a>
              <span id={`catalog-details-${subject.id}`} class="sr-only">{description} {moduleCount(modules.length)}.</span>
            </td>
            <td class="catalog-module-count">{modules.length}<Icon name="chevron" /></td>
          </tr>)}
          {!visible.length && <tr><td class="catalog-empty" colSpan={3}>{subjects.length ? 'No matching subjects.' : 'No subjects for this year yet.'}</td></tr>}
        </tbody>
      </table>
    </div>
    <footer class="catalog-footer">
      <a class="catalog-back" href={modeUrl(year, 'reviewers')}><Icon name="arrow" />Back to shelves</a>
      <p role="status">{results.length} {results.length === 1 ? 'result' : 'results'}</p>
      {results.length > 0 && <PageControls label="Results" page={page} pages={pages} onPage={catalogPage => onBrowse(previous => ({ ...previous, catalogPage }))} />}
    </footer>
  </section>;

  return <div class="catalog-workstation">
    <div class="catalog-terminal-frame">{panel}</div>
    <span class="catalog-tower" aria-hidden="true"><img src={catalogComputerArt} alt="" width={972} height={583} /></span>
    <CatalogKeyboard pressed={pressed} />
  </div>;
}

export function ReviewerLibrary({ manifest, year, subjectId, recent, catalog, browse, onBrowse, backHref }: {
  manifest: ContentManifest; year: YearLevel; subjectId: string | null; recent: Record<string, number>;
  catalog: boolean; browse: ReviewerBrowse; onBrowse: Dispatch<StateUpdater<ReviewerBrowse>>; backHref?: string | undefined;
}) {
  const subjects = useMemo(() => reviewerSubjects(manifest, year), [manifest, year]);
  const subject = manifest.subjects.find(item => item.id === subjectId && item.yearLevels.includes(year));
  const shelvesHref = modeUrl(year, 'reviewers');
  const catalogHref = reviewerCatalogUrl(year);
  const showShelves = !subjectId && !catalog;

  return <div class={`reviewer-library${showShelves || catalog ? ' reviewer-library-single-page' : ''}`}>
    {subjectId && <nav class="reviewer-wayfinding" aria-label="Reviewer library">
      <span class="reviewer-wayfinding-year"><Icon name="shelf" />{yearTitle(year)}</span>
      {subject && <a href={backHref ?? shelvesHref}><Icon name="arrow" />{backHref === catalogHref ? 'Back to catalog' : 'All subjects'}</a>}
    </nav>}
    <div class={`reviewer-library-body${showShelves ? ' reviewer-library-browse' : catalog ? ' reviewer-library-catalog' : ''}`}>
      {(showShelves || catalog) && <img class="library-room-art" src={libraryRoomArt} alt="" width={1280} height={720} />}
      {catalog ? <ReviewerCatalog year={year} subjects={subjects} browse={browse} onBrowse={onBrowse} />
        : subject ? <section class="reviewer-library-materials"><ModeMaterials key={subject.id} manifest={manifest} year={year} collection="reviewers" subject={subject} recent={recent} /></section>
        : subjectId ? <div class="empty-state"><h3>No reviewers yet</h3><p>Materials for this subject are still to come.</p></div>
        : <>
          <SubjectShelves key={year} year={year} subjects={subjects} browse={browse} onBrowse={onBrowse} />
          <CatalogComputer year={year} />
        </>}
    </div>
  </div>;
}
