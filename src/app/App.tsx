import { useEffect, useState } from 'preact/hooks';
import { createContentClient, type ContentClient } from '../content/loader';
import { Desktop } from '../features/desktop/Desktop';
import { preference } from '../features/desktop/preferences';
import { YearChooser, yearTitle } from '../features/desktop/YearChooser';
import type { YearLevel } from '../types/content';
import { Brand } from '../ui/Brand';
import { Icon } from '../ui/Icon';
import { InfoDialog } from '../ui/InfoDialog';
import { Wallpaper } from '../ui/Wallpaper';
import { contentUrl, parseRoute, yearHome } from './routes';
import { createReviewerSessions } from '../features/reviewers/session';
import { createStudySessions } from '../features/study/session';
import { createIndexedDbRepository } from '../persistence/indexedDb';
import type { ProgressRepository } from '../persistence/repository';
import { ProgressNotice } from '../ui/ProgressNotice';
import { Taskbar } from '../ui/Taskbar';

export function App({ client: injectedClient, repository }: { client?: ContentClient; repository?: ProgressRepository }) {
  const [client] = useState(() => injectedClient ?? createContentClient(new URL(import.meta.env?.BASE_URL ?? './', location.href).href));
  const [studySessions] = useState(() => createStudySessions(undefined, repository ?? createIndexedDbRepository()));
  const [sessions] = useState(() => createReviewerSessions(studySessions));
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let mounted = true;
    const stop = studySessions.subscribe(() => { if (mounted && studySessions.status().loaded) setLoaded(true); });
    void studySessions.initialize().then(() => { if (mounted) setLoaded(studySessions.status().loaded); });
    const flush = () => { void studySessions.flush(); }, checkpoint = () => { void studySessions.checkpoint(); };
    window.addEventListener('pagehide', checkpoint); document.addEventListener('visibilitychange', checkpoint); document.addEventListener('focusout', flush);
    // pagehide owns clock checkpoints. Unmount only flushes existing drafts, so it cannot
    // create a late clock-only revision after a replacement App has already loaded.
    return () => { mounted = false; stop(); flush(); window.removeEventListener('pagehide', checkpoint); document.removeEventListener('visibilitychange', checkpoint); document.removeEventListener('focusout', flush); };
  }, [studySessions]);
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  const [theme, setTheme] = useState<'light' | 'dark'>(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const [info, setInfo] = useState<{ title: string; text: string } | null>(null);
  const [lastYear, setLastYear] = useState<YearLevel | null>(() => { const value = preference.read('cramos-last-year'); return value === 1 || value === 2 || value === 3 ? value : null; });
  useEffect(() => { const listener = () => setRoute(parseRoute(location.hash)); window.addEventListener('hashchange', listener); return () => window.removeEventListener('hashchange', listener); }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('cramos-theme', theme); } catch { /* Session-only appearance. */ } }, [theme]);
  const year = route.type === 'library' || route.type === 'mode' || route.type === 'utility' || route.type === 'content' || route.type === 'saved' ? route.year : null;
  useEffect(() => { if (year) { setLastYear(year); preference.write('cramos-last-year', year); } }, [year]);
  useEffect(() => { document.title = year ? `CramOS — ${yearTitle(year)} workspace` : 'CramOS — your study space'; }, [year]);
  const onInfo = (title: string, text: string) => setInfo({ title, text });
  const toggleTheme = () => setTheme(previous => previous === 'dark' ? 'light' : 'dark');
  return <main class={year ? 'desktop-shell' : 'workspace'} onClick={event => {
    // Reopening a file/folder at its current hash still needs to restore its window.
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const anchor = event.target instanceof Element ? event.target.closest('a') : null;
    const href = anchor?.getAttribute('href');
    if (href?.startsWith('#/') && href === location.hash && (!anchor?.target || anchor.target === '_self')) { event.preventDefault(); setRoute(parseRoute(href)); }
  }}><Wallpaper />
    <a class="skip-link" href="#main-heading" onClick={event => { event.preventDefault(); (document.querySelector<HTMLElement>('.window.focused h2') ?? document.getElementById('main-heading'))?.focus(); }}>Skip to main content</a>
    {year ? <ProgressNotice sessions={studySessions} /> : <header class="app-header"><Brand /><ProgressNotice sessions={studySessions} /><div class="header-actions">
      <button aria-pressed={theme === 'dark'} onClick={toggleTheme}><Icon name="moon" />Dark mode</button>
      <button onClick={() => onInfo('Your progress stays on this browser.', 'CramOS is local-only for now. The save indicator shows whether progress is saved. Use Export progress to keep a recovery copy, and import it from Continue studying on another browser. Accounts and cloud sync are deferred.')}><Icon name="user" />Local progress</button>
    </div></header>}
    {route.type === 'invalid' ? <section class="route-recovery"><h1 id="main-heading" tabIndex={-1}>Let's find your place</h1><p role="alert">{route.message}</p><a class="button" href="#/">Choose a year</a></section>
      : year && !loaded ? <section class="desktop-stage" aria-label={`${yearTitle(year)} desktop`}><section class="library-notice"><h1 id="main-heading" tabIndex={-1}>Your saved study space</h1><p>Opening browser progress. Use Retry if storage is unavailable.</p></section><Taskbar theme={theme} onToggleTheme={toggleTheme}><a class="button quiet" href="#/">Choose a year</a></Taskbar></section>
      : year ? <Desktop key={year} year={year} route={route} client={client} onInfo={onInfo} sessions={sessions} studySessions={studySessions} theme={theme} onToggleTheme={toggleTheme} />
      : <><YearChooser lastYear={lastYear} pending={route.type === 'content'} onChoose={year => { location.hash = route.type === 'content' ? contentUrl(year, route.kind, route.id) : yearHome(year); }} /><footer class="entry-footer"><span>One workspace. A little more focus.</span><span>Guest workspace · sample content</span></footer></>}
    {info && <InfoDialog title={info.title} text={info.text} onClose={() => setInfo(null)} />}
  </main>;
}
