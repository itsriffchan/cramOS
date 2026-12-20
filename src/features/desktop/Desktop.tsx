import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ContentManifest, ContentResource, YearLevel } from '../../types/content';
import type { ContentClient } from '../../content/loader';
import { modeUrl, parseRoute, reviewerCatalogUrl, routeError, yearHome, type Collection, type Route } from '../../app/routes';
import { WindowFrame } from '../../ui/WindowFrame';
import { Icon } from '../../ui/Icon';
import { Brand } from '../../ui/Brand';
import { Taskbar } from '../../ui/Taskbar';
import { UtilityApp } from './UtilityApp';
import { SubjectApp } from './SubjectApp';
import { ModeApp } from './ModeApp';
import { initialReviewerBrowse, ReviewerLibrary, reviewerCatalogSearchId } from './ReviewerLibrary';
import { collectionInfo } from './library';
import { FileOverview } from './FileOverview';
import { restoreWindows, updateWindows, type WindowAction } from './windows';
import { preference } from './preferences';
import { yearTitle } from './YearChooser';
import type { ReviewerSessions } from '../reviewers/session';
import type { StudySessions } from '../study/session';

const emptyManifest: ContentManifest = { formatVersion: '1.0.0', subjects: [], resources: [] };
type WorkspacePage = { route: Route; returnFocus?: string | undefined };

function reviewerBrowseHref(route: Route | undefined): string | undefined {
  if (route?.type !== 'mode' || route.collection !== 'reviewers' || route.subjectId) return;
  return route.catalog ? reviewerCatalogUrl(route.year) : modeUrl(route.year, 'reviewers');
}

function loadRecent(): Record<string, number> {
  const value = preference.read('cramos-recent');
  return value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).filter(([, time]) => typeof time === 'number' && Number.isFinite(time) && time > 0).slice(-100)) : {};
}

export function Desktop({ year, route, client, onInfo, sessions, studySessions, theme, onToggleTheme }: { year: YearLevel; route: Route; client: ContentClient; onInfo: (title: string, text: string) => void; sessions: ReviewerSessions; studySessions: StudySessions; theme: 'light' | 'dark'; onToggleTheme: () => void }) {
  const [catalog, setCatalog] = useState<{ value?: ContentManifest; error?: string }>({});
  const [retry, setRetry] = useState(0);
  const [windows, setWindows] = useState(() => updateWindows(restoreWindows(preference.read('cramos-windows')), { type: 'close', id: 'explorer' }));
  const [focus, setFocus] = useState<{ ticket: number; target?: string | undefined }>({ ticket: 1 });
  const [pages, setPages] = useState<WorkspacePage[]>([{ route }]);
  const entry = pages[pages.length - 1]!;
  const page = entry.route;
  const browseParent = reviewerBrowseHref(pages[pages.length - 2]?.route);
  const [reviewerBrowse, setReviewerBrowse] = useState(initialReviewerBrowse);
  const [recent, setRecent] = useState(loadRecent);
  const [startOpen, setStartOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const focusFrame = useRef<number | null>(null);
  useEffect(() => () => { if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current); }, []);
  const dispatch = useCallback((action: WindowAction) => setWindows(state => updateWindows(state, action)), []);
  const show = useCallback(() => {
    if (focusFrame.current !== null) { cancelAnimationFrame(focusFrame.current); focusFrame.current = null; }
    dispatch({ type: 'open', id: 'explorer' });
    setFocus(previous => ({ ticket: previous.ticket + 1 }));
  }, [dispatch]);
  const markOpened = useCallback((id: string) => setRecent(previous => {
    const next = Object.fromEntries([...Object.entries(previous).filter(([key]) => key !== id), [id, Date.now()]].slice(-100));
    preference.write('cramos-recent', next); return next;
  }), []);

  useEffect(() => {
    const controller = new AbortController(); setCatalog({});
    void client.manifest(controller.signal).then(value => { if (!controller.signal.aborted) setCatalog({ value }); }).catch((error: unknown) => {
      if (!controller.signal.aborted) setCatalog({ error: error instanceof Error ? error.message : 'The library could not be opened.' });
    });
    return () => controller.abort();
  }, [client, retry]);

  // The URL selects a desktop entry point. Each ordinary action inside the
  // window changes only its local page, including cross-year saved sessions.
  useLayoutEffect(() => {
    setPages([{ route }]);
    setReviewerBrowse(initialReviewerBrowse);
    if (route.type === 'library' && !route.subjectId) {
      dispatch({ type: 'close', id: 'explorer' });
      return;
    }
    show();
  }, [route, dispatch, show]);

  const navigate = (href: string, source?: string) => {
    if (href === browseParent) { back(); return; }
    const next = parseRoute(href);
    const fromBrowse = reviewerBrowseHref(page) && 'year' in page && next.type === 'mode'
      && next.collection === 'reviewers' && page.year === next.year && (next.catalog || next.subjectId);
    if (next.type === 'mode' && next.catalog) setReviewerBrowse(previous => ({ ...initialReviewerBrowse, shelfPage: previous.shelfPage }));
    const destination = { route: next, returnFocus: fromBrowse ? source : undefined };
    setPages(previous => fromBrowse || next.type === 'content' || next.type === 'saved' ? [...previous, destination] : [destination]);
    setFocus(previous => ({ ticket: previous.ticket + 1, target: next.type === 'mode' && next.catalog ? reviewerCatalogSearchId : undefined }));
  };
  const saved = page.type === 'saved' ? studySessions.find(page.id) : undefined;
  const manifest = catalog.value ?? (saved || page.type === 'utility' ? emptyManifest : undefined);
  const error = page.type === 'saved' && (!saved || saved.year !== page.year)
    ? 'This saved session is unavailable in your workspace.'
    : manifest ? routeError(page, manifest) : null;
  const savedResource = useMemo<ContentResource | undefined>(() => saved ? {
    id: saved.definitionId, kind: saved.kind ?? 'assessment', title: saved.title, revision: saved.definitionRevision,
    subjectId: saved.subjectId, tags: [], url: '',
  } : undefined, [saved?.id]);
  const resource = error ? undefined : page.type === 'content' ? manifest?.resources.find(item => item.id === page.id) : savedResource;
  const pageYear = 'year' in page ? page.year ?? year : year;
  const subject = !error && page.type === 'library' ? manifest?.subjects.find(item => item.id === page.subjectId) : undefined;
  const reviewerPage = (page.type === 'mode' || page.type === 'library') && page.collection === 'reviewers' ? page : null;
  const collection = reviewerPage ? 'reviewers' : page.type === 'mode' ? page.collection : resource?.kind === 'reviewer' ? 'reviewers'
    : resource?.kind === 'assessment' ? 'assessments' : resource?.kind === 'practice-exam' ? 'practice' : null;
  const title = resource?.title ?? (collection ? collectionInfo[collection].title : subject?.title
    ?? (page.type === 'utility' && page.view === 'continue' ? 'Continue studying' : page.type === 'utility' ? 'Study guide' : 'Study workspace'));
  const icon = collection ? collectionInfo[collection].icon : page.type === 'utility' ? (page.view === 'continue' ? 'resume' : 'compass') : 'subject';
  const back = () => {
    if (pages.length > 1) setPages(previous => previous.slice(0, -1));
    else if (page.type === 'saved') setPages([{ route: { type: 'utility', year, view: 'continue' } }]);
    else if (collection && resource) setPages([{ route: { type: 'mode', year: pageYear, collection, subjectId: resource.subjectId } }]);
    setFocus(previous => ({ ticket: previous.ticket + 1, target: entry.returnFocus }));
  };
  const state = windows.items.explorer;
  useEffect(() => { preference.write('cramos-windows', { explorer: { snap: state.snap, maximized: state.maximized } }); }, [state.snap, state.maximized]);
  useEffect(() => {
    if (!startOpen) return;
    document.getElementById('start-subjects')?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setStartOpen(false); document.getElementById('start-button')?.focus(); }
    };
    const pointer = (event: PointerEvent) => { if (event.target instanceof Element && !event.target.closest('.start-launcher, #start-button')) setStartOpen(false); };
    document.addEventListener('keydown', key); document.addEventListener('pointerdown', pointer);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', pointer); };
  }, [startOpen]);

  const action = (action: WindowAction) => {
    dispatch(action);
    if (action.type === 'minimize' || action.type === 'close') {
      if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current);
      focusFrame.current = requestAnimationFrame(() => {
        focusFrame.current = null;
        if (action.type === 'close') (opener.current?.isConnected ? opener.current : document.getElementById('start-button'))?.focus();
        else document.getElementById(`task-${action.id}`)?.focus();
      });
    }
  };
  const notice = (!manifest || error) && <section class="library-notice" aria-label="Library status">
    {catalog.error || error ? <>
      <Icon name="info" /><h2>Let's find your place</h2><p role="alert">{error ?? catalog.error}</p>
      {catalog.error && <button onClick={() => { client.clear(); setRetry(value => value + 1); }}>Reload library</button>}
      {pages.length > 1 ? <button onClick={back}>Back</button> : <a class="button" href="#/">Choose a year</a>}
    </> : <p role="status">Opening your study library...</p>}
  </section>;
  return <section class="desktop-stage" aria-label={`${yearTitle(year)} desktop`} onClickCapture={event => {
    const launch = event.target instanceof Element ? event.target.closest<HTMLElement>('.desktop-shortcuts a, .start-app') : null;
    if (launch) opener.current = launch;
  }}>
    <h1 id="main-heading" class="sr-only" tabIndex={-1}>{yearTitle(year)} study desktop</h1>
    <nav class="desktop-shortcuts" aria-label="Desktop apps">{(Object.entries(collectionInfo) as [Collection, typeof collectionInfo[Collection]][]).map(([collection, info]) => <a key={collection} href={modeUrl(year, collection)}><Icon name={info.icon} /><span>{info.title}</span></a>)}<a href={`${yearHome(year)}/continue`}><Icon name="resume" /><span>Continue studying</span></a><a href={`${yearHome(year)}/guide`}><Icon name="compass" /><span>Study guide</span></a></nav>
    <div class="wallpaper-brand" aria-hidden="true"><Brand caption={yearTitle(year)} /></div>
    {!state.open && page.type === 'library' && !page.subjectId && notice}
    {state.open && !state.minimized && <WindowFrame id="explorer" title={title} icon={icon} state={state} focused level={0} focusTicket={focus.ticket} focusTarget={focus.target} onAction={action}>
        <div class="workspace-page" onClick={event => {
          if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          const anchor = event.target instanceof Element ? event.target.closest('a') : null;
          const href = anchor?.getAttribute('href');
          if (href?.startsWith('#/year/') && (!anchor?.target || anchor.target === '_self')) {
            event.preventDefault();
            navigate(href, anchor?.id);
          }
        }}>
          {!manifest || error ? notice : resource ? <FileOverview key={page.type === 'saved' ? page.id : resource.id} client={client} resource={resource} year={pageYear} onOpened={markOpened} manifest={manifest} sessions={sessions} studySessions={studySessions} onBack={back} navigate={navigate} {...(page.type === 'saved' ? { attemptId: page.id } : {})} />
            : reviewerPage ? <ReviewerLibrary manifest={manifest} year={reviewerPage.year} subjectId={reviewerPage.subjectId} catalog={reviewerPage.type === 'mode' && Boolean(reviewerPage.catalog)} browse={reviewerBrowse} onBrowse={setReviewerBrowse} recent={recent} backHref={browseParent} />
            : page.type === 'mode' && page.collection !== 'reviewers' ? <ModeApp manifest={manifest} year={page.year} collection={page.collection} subjectId={page.subjectId} recent={recent} />
            : page.type === 'utility' ? <UtilityApp view={page.view} sessions={studySessions} />
            : page.type === 'library' && subject ? <SubjectApp manifest={manifest} year={pageYear} subjectId={subject.id} collection={page.collection} recent={recent} />
            : null}
        </div>
      </WindowFrame>}
    {startOpen && <section id="start-launcher" class="start-launcher" aria-labelledby="start-title">
      <div class="start-rail">
        <div class="start-rail-top">
          <p class="eyebrow">Workspace</p>
          <p class="start-year">{yearTitle(year)}</p>
        </div>
        <div class="start-rail-actions">
          <button class="start-profile-button" aria-label="About local progress" onClick={() => { setStartOpen(false); document.getElementById('start-button')?.focus(); onInfo('Your progress stays on this browser.', 'CramOS is local-only for now. The save indicator shows whether progress is saved. Use Export progress to keep a recovery copy, and import it from Continue studying on another browser. Accounts and cloud sync are deferred.'); }}><Icon name="user" /><span><strong>Guest workspace</strong><small>Local progress</small></span></button>
          <a class="button quiet" href="#/"><Icon name="arrow" />Switch year</a>
        </div>
      </div>
      <div class="start-main">
        <div class="start-header"><h2 id="start-title">A good place to start.</h2><p>{yearTitle(year)} study tools</p></div>
        <div class="start-apps">
          {(Object.entries(collectionInfo) as [Collection, typeof collectionInfo[Collection]][]).map(([collection, info], index) => <a id={index === 0 ? 'start-subjects' : undefined} key={collection} class="start-app" href={modeUrl(year, collection)} onClick={() => setStartOpen(false)}><Icon name={info.icon} /><span><strong>{info.title}</strong><small>{info.description}</small></span></a>)}
          <a class="start-app" href={`${yearHome(year)}/continue`} onClick={() => setStartOpen(false)}><Icon name="resume" /><span><strong>Continue studying</strong><small>Resume or import</small></span></a>
          <a class="start-app" href={`${yearHome(year)}/guide`} onClick={() => setStartOpen(false)}><Icon name="compass" /><span><strong>Study guide</strong><small>How modes work</small></span></a>
        </div>
      </div>
    </section>}
    <Taskbar theme={theme} onToggleTheme={onToggleTheme}><button id="start-button" aria-label="Open Start launcher" aria-expanded={startOpen} aria-controls={startOpen ? 'start-launcher' : undefined} onClick={() => setStartOpen(open => !open)}><span class="start-mark" aria-hidden="true"><i /><i /><i /><i /></span></button>
      {state.open && <button id="task-explorer" class="running" aria-label={`Show ${title}`} aria-pressed={!state.minimized} title={title} onClick={show}><Icon name={icon} /></button>}
    </Taskbar>
  </section>;
}
