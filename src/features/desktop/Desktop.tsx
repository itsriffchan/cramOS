import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ContentManifest, ContentResource, YearLevel } from '../../types/content';
import type { ContentClient } from '../../content/loader';
import { modeUrl, routeError, yearHome, type Collection, type Route } from '../../app/routes';
import { WindowFrame } from '../../ui/WindowFrame';
import { Icon } from '../../ui/Icon';
import { Brand } from '../../ui/Brand';
import { Taskbar } from '../../ui/Taskbar';
import { UtilityApp } from './UtilityApp';
import { Explorer } from './Explorer';
import { SubjectApp } from './SubjectApp';
import { ModeApp } from './ModeApp';
import { collectionInfo } from './library';
import { FileOverview } from './FileOverview';
import { restoreWindows, updateWindows, windowIds, type WindowAction, type WindowId } from './windows';
import { preference } from './preferences';
import { yearTitle } from './YearChooser';
import type { ReviewerSessions } from '../reviewers/session';
import type { StudySessions } from '../study/session';

function loadRecent(): Record<string, number> {
  const value = preference.read('cramos-recent');
  return value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).filter(([, time]) => typeof time === 'number' && Number.isFinite(time) && time > 0).slice(-100)) : {};
}

export function Desktop({ year, route, client, onInfo, sessions, studySessions, theme, onToggleTheme }: { year: YearLevel; route: Route; client: ContentClient; onInfo: (title: string, text: string) => void; sessions: ReviewerSessions; studySessions: StudySessions; theme: 'light' | 'dark'; onToggleTheme: () => void }) {
  const [catalog, setCatalog] = useState<{ value?: ContentManifest; error?: string }>({});
  const [retry, setRetry] = useState(0);
  const [windows, setWindows] = useState(() => updateWindows(restoreWindows(preference.read('cramos-windows')), { type: 'close', id: 'explorer' }));
  const [focusRequest, setFocusRequest] = useState({ id: 'explorer' as WindowId, ticket: 1 });
  const [fileIds, setFileIds] = useState<{ reader: string | null; study: string | null }>({ reader: null, study: null });
  const [folder, setFolder] = useState<{ subjectId: string | null; collection: Collection | null; view: 'library' | 'guide' | 'continue' }>({ subjectId: null, collection: null, view: 'library' });
  const [modeSubjects, setModeSubjects] = useState<Record<Collection, string | null>>({ reviewers: null, assessments: null, practice: null });
  const [recent, setRecent] = useState(loadRecent);
  const [startOpen, setStartOpen] = useState(false);
  const openers = useRef<Partial<Record<WindowId, HTMLElement>>>({});
  const focusFrame = useRef<number | null>(null);
  useEffect(() => () => { if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current); }, []);
  const dispatch = useCallback((action: WindowAction) => setWindows(state => updateWindows(state, action)), []);
  const show = useCallback((id: WindowId) => {
    if (focusFrame.current !== null) { cancelAnimationFrame(focusFrame.current); focusFrame.current = null; }
    dispatch({ type: 'open', id });
    setFocusRequest(previous => ({ id, ticket: previous.ticket + 1 }));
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

  const saved = route.type === 'saved' ? studySessions.find(route.id) : undefined;
  const manifest = catalog.value ?? (saved ? { formatVersion: '1.0.0' as const, subjects: [], resources: [] } : undefined);
  const error = route.type === 'saved' && (!saved || saved.year !== route.year) ? 'This saved session is unavailable in your workspace.' : manifest ? routeError(route, manifest) : null;
  useLayoutEffect(() => {
    if (!manifest || error) return;
    if (route.type === 'saved' && saved) {
      setFileIds(previous => ({ ...previous, study: `attempt:${saved.id}` })); show('study');
    } else if (route.type === 'content') {
      const resource = manifest.resources.find(resource => resource.id === route.id)!;
      const id = route.kind === 'reviewer' ? 'reader' : 'study';
      if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) openers.current[id] = document.activeElement;
      setFileIds(previous => ({ ...previous, [id]: resource.id }));
      setFolder({ subjectId: resource.subjectId, collection: route.kind === 'reviewer' ? 'reviewers' : route.kind === 'assessment' ? 'assessments' : 'practice', view: 'library' });
      show(id);
    } else if (route.type === 'library') {
      setFolder({ subjectId: route.subjectId, collection: route.collection, view: 'library' });
      if (route.subjectId) markOpened(route.subjectId);
      if (route.subjectId) show('explorer');
    } else if (route.type === 'mode') {
      setModeSubjects(previous => ({ ...previous, [route.collection]: route.subjectId })); show(route.collection);
    } else if (route.type === 'utility') {
      setFolder({ subjectId: null, collection: null, view: route.view }); show('explorer');
    }
  }, [route, catalog.value, error, show, markOpened]);

  useEffect(() => { preference.write('cramos-windows', Object.fromEntries(windowIds.map(id => [id, { snap: windows.items[id].snap, maximized: windows.items[id].maximized }]))); }, [windows.items]);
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
      const opener = openers.current[action.id];
      if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current);
      focusFrame.current = requestAnimationFrame(() => {
        focusFrame.current = null;
        if (action.type === 'close' && opener?.isConnected && !opener.closest('[hidden]')) opener.focus();
        else document.getElementById(`task-${action.id}`)?.focus();
      });
    }
  };
  const savedFile = fileIds.study?.startsWith('attempt:') ? studySessions.find(fileIds.study.slice(8)) : undefined;
  const savedResource = useMemo<ContentResource | undefined>(() => savedFile ? { id: savedFile.definitionId, kind: savedFile.kind ?? 'assessment', title: savedFile.title, revision: savedFile.definitionRevision, subjectId: savedFile.subjectId, tags: [], url: '' } : undefined, [savedFile?.id]);
  const resourceFor = (id: WindowId): ContentResource | undefined => {
    if (id === 'explorer' || id === 'reviewers' || id === 'assessments' || id === 'practice') return undefined;
    if (id === 'study' && fileIds.study?.startsWith('attempt:')) {
      return savedResource;
    }
    return manifest?.resources.find(resource => resource.id === fileIds[id]);
  };
  const titleFor = (id: WindowId) => id === 'reviewers' || id === 'assessments' || id === 'practice' ? collectionInfo[id].title : id === 'explorer' ? (folder.subjectId ? manifest?.subjects.find(subject => subject.id === folder.subjectId)?.title ?? 'Subject app' : folder.view === 'continue' ? 'Continue studying' : folder.view === 'guide' ? 'Study guide' : 'Subject apps') : resourceFor(id)?.title ?? 'Study file';
  function windowIcon(id: WindowId) {
    if (id === 'reviewers' || id === 'assessments' || id === 'practice') return collectionInfo[id].icon;
    if (id === 'reader') return 'shelf';
    if (id === 'study') return resourceFor(id)?.kind === 'practice-exam' ? 'deck' : 'paper';
    if (folder.view === 'continue') return 'resume';
    if (folder.view === 'guide') return 'compass';
    return folder.subjectId ? 'subject' : 'folder';
  }
  const focus = windows.order.at(-1);
  return <section class="desktop-stage" aria-label={`${yearTitle(year)} desktop`}>
    <h1 id="main-heading" class="sr-only" tabIndex={-1}>{yearTitle(year)} study desktop</h1>
    <nav class="desktop-shortcuts" aria-label="Desktop apps">{(Object.entries(collectionInfo) as [Collection, typeof collectionInfo[Collection]][]).map(([collection, info]) => <a key={collection} href={modeUrl(year, collection)}><Icon name={info.icon} /><span>{info.title}</span></a>)}<a href={`${yearHome(year)}/continue`}><Icon name="resume" /><span>Continue studying</span></a><a href={`${yearHome(year)}/guide`}><Icon name="compass" /><span>Study guide</span></a></nav>
    <div class="wallpaper-brand" aria-hidden="true"><Brand caption={yearTitle(year)} /></div>
    {!manifest || error ? <section class="library-notice" aria-label="Library status">{catalog.error || error ? <><Icon name="info" /><h2>Let's find your place</h2><p role="alert">{catalog.error ?? error}</p>{catalog.error && <button onClick={() => { client.clear(); setRetry(value => value + 1); }}>Reload library</button>}<a class="button" href={yearHome(year)}>Back to subjects</a><a class="button" href="#/">Choose a year</a></> : <p role="status">Opening your study library…</p>}</section>
      : windowIds.map(id => {
        const state = windows.items[id]; const resource = resourceFor(id);
        if (!state.open || state.minimized || (id === 'reader' || id === 'study') && !resource) return null;
        return <WindowFrame key={id} id={id} title={titleFor(id)} icon={windowIcon(id)} state={state} focused={focus === id} level={windows.order.indexOf(id)} focusTicket={focusRequest.id === id ? focusRequest.ticket : 0} onAction={action}>
          {id === 'reviewers' || id === 'assessments' || id === 'practice' ? <ModeApp manifest={manifest!} year={year} collection={id} subjectId={modeSubjects[id]} recent={recent} /> : id === 'explorer' ? folder.view !== 'library' ? <UtilityApp view={folder.view} year={year} sessions={studySessions} /> : folder.subjectId ? <SubjectApp manifest={manifest!} year={year} subjectId={folder.subjectId} collection={folder.collection} recent={recent} /> : <Explorer manifest={manifest!} year={year} subjectId={null} collection={null} view={folder.view} recent={recent} studySessions={studySessions} /> : <FileOverview key={`${resource!.id}:${fileIds[id]}`} client={client} resource={resource!} year={year} onOpened={markOpened} manifest={manifest!} sessions={sessions} studySessions={studySessions} {...(id === 'study' && fileIds.study?.startsWith('attempt:') ? { attemptId: fileIds.study.slice(8) } : {})} />}
        </WindowFrame>;
      })}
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
      {windowIds.filter(id => windows.items[id].open).map(id => <button id={`task-${id}`} key={id} class="running" aria-label={`Show ${titleFor(id)}`} aria-pressed={focus === id && !windows.items[id].minimized} title={titleFor(id)} onClick={() => show(id)}><Icon name={windowIcon(id)} /></button>)}
    </Taskbar>
  </section>;
}
