import assert from 'node:assert/strict';
import { after, afterEach, beforeEach, test } from 'node:test';
import { JSDOM } from 'jsdom';
import { fixture } from '../helpers/catalog';
import { createContentClient } from '../../src/content/loader';

// DOM integration checks, not browser rendering, native dialog trapping or an a11y audit.
const dom = new JSDOM('<!doctype html><html data-theme="light"><body></body></html>', { url: 'https://example.test/cramos/', pretendToBeVisual: true });
for (const key of ['window', 'document', 'location', 'history', 'navigator', 'HTMLElement', 'Element', 'Node', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame'] as const) {
  const value = key === 'window' ? dom.window : dom.window[key];
  Object.defineProperty(globalThis, key, { configurable: true, value: typeof value === 'function' && ['getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame'].includes(key) ? (value as (...args: unknown[]) => unknown).bind(dom.window) : value });
}
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: dom.window.localStorage });
const { render, screen, within, cleanup, waitFor, fireEvent } = await import('@testing-library/preact');
const { default: userEvent } = await import('@testing-library/user-event');
const { h } = await import('preact');
const { App } = await import('../../src/app/App');
beforeEach(() => { dom.window.history.replaceState(null, '', '/cramos/'); localStorage.clear(); document.documentElement.dataset.theme = 'light'; });
afterEach(cleanup);
after(() => dom.window.close());
const user = () => userEvent.setup({ document: dom.window.document });
async function mount(hash = '') {
  const data = await fixture();
  dom.window.history.replaceState(null, '', `/cramos/${hash}`);
  const client = createContentClient('https://example.test/cramos/', data.fetcher);
  render(h(App, { client }));
  return data;
}
async function openSample() {
  const actions = user();
  await actions.click(await screen.findByRole('link', { name: /^Sample subject.*Illustrative/ }));
  await screen.findByRole('heading', { name: 'Sample subject — content TBA' });
  return actions;
}

test('keyboard entry opens a year and focuses its file explorer', async () => {
  await mount(); const actions = user();
  assert.equal(document.activeElement?.textContent, 'Your study space, ready.');
  await actions.tab();
  assert.match(document.activeElement?.textContent ?? '', /First Year/);
  await actions.keyboard('{Enter}');
  const heading = await screen.findByRole('heading', { name: 'File explorer' });
  await waitFor(() => assert.equal(document.activeElement, heading));
  assert.equal(location.hash, '#/year/1');
});

test('library folders open validated overviews lazily and appearance preserves the active window', async () => {
  const data = await mount('#/year/1'); const actions = await openSample();
  assert.equal(data.requested.length, 1);
  await actions.click(screen.getByRole('link', { name: /^Reviewers Read/ }));
  await actions.click(await screen.findByRole('link', { name: /^A small study routine Reviewers/ }));
  const overview = await screen.findByRole('heading', { name: 'Inside this reviewer' });
  assert.equal(data.requested.length, 2);
  assert(!data.requested.some(file => file.includes('sample-bank.')));
  await actions.click(screen.getByRole('button', { name: 'Dark mode' }));
  assert.equal(document.documentElement.dataset.theme, 'dark');
  assert.equal(localStorage.getItem('cramos-theme'), 'dark');
  assert(overview.isConnected);
  assert.equal(screen.getByRole('button', { name: 'Dark mode' }).getAttribute('aria-pressed'), 'true');
  await actions.click(screen.getByRole('button', { name: 'Close A small study routine' }));
  const link = await screen.findByRole('link', { name: /^A small study routine Reviewers/ });
  await waitFor(() => assert.equal(document.activeElement, link));
  await actions.click(link); // Same hash; no native hashchange event is emitted.
  assert(await screen.findByRole('heading', { name: 'Inside this reviewer' }));
});

test('minimize removes window controls, taskbar restores focus, snap and maximize are keyboard operable', async () => {
  await mount('#/year/1'); const actions = user();
  const minimize = await screen.findByRole('button', { name: 'Minimize File explorer' });
  minimize.focus(); await actions.keyboard('{Enter}');
  await waitFor(() => assert.equal(screen.queryByRole('heading', { name: 'File explorer' }), null));
  const task = screen.getByRole('button', { name: 'Show File explorer' });
  await waitFor(() => assert.equal(document.activeElement, task));
  await actions.keyboard('{Enter}');
  const heading = await screen.findByRole('heading', { name: 'File explorer' });
  await waitFor(() => assert.equal(document.activeElement, heading));
  const region = screen.getByRole('region', { name: 'File explorer' });
  await actions.click(within(region).getByRole('button', { name: 'Left' }));
  assert(region.classList.contains('snap-left'));
  await actions.click(screen.getByRole('button', { name: 'Maximize File explorer' }));
  assert(region.classList.contains('maximized'));
  await actions.click(screen.getByRole('button', { name: 'Restore File explorer' }));
  assert(region.classList.contains('snap-left') && !region.classList.contains('maximized'));
  await actions.click(screen.getByRole('button', { name: 'Close File explorer' }));
  await waitFor(() => assert.equal(screen.queryByRole('heading', { name: 'File explorer' }), null));
  await actions.click(screen.getByRole('button', { name: 'Show File explorer' }));
  assert(await screen.findByRole('heading', { name: 'File explorer' }));
});

test('search has an explicit clear action and browser Back restores folder context', async () => {
  await mount('#/year/1'); const actions = await openSample();
  await actions.click(screen.getByRole('link', { name: /^Assessments Curated/ }));
  await screen.findByRole('heading', { name: 'Assessments' });
  const search = screen.getByRole('searchbox', { name: 'Search this year' });
  await actions.type(search, 'not-a-real-file');
  assert(await screen.findByRole('heading', { name: 'No matching files' }));
  await actions.click(screen.getAllByRole('button', { name: 'Clear search' })[0]!);
  await screen.findByRole('link', { name: /^Study routine assessment Assessments/ });
  dom.window.history.back();
  await screen.findByRole('heading', { name: 'Sample subject — content TBA' });
});

test('yearless file links require a year choice; invalid route recovery never creates attempts', async () => {
  await mount('#/reviewer/sample-reviewer'); const actions = user();
  assert(screen.getByText('Choose your year to open this study file.'));
  await actions.click(screen.getByRole('button', { name: /Second Year/ }));
  await screen.findByRole('heading', { name: 'Inside this reviewer' });
  assert.equal(location.hash, '#/year/2/reviewer/sample-reviewer');
  dom.window.history.replaceState(null, '', '#/attempt/unknown');
  fireEvent(window, new dom.window.HashChangeEvent('hashchange'));
  assert(await screen.findByRole('alert'));
  assert(screen.getByRole('link', { name: 'Choose a year' }));
});

test('empty years have recovery controls and the Start launcher restores focus on Escape', async () => {
  const data = await fixture(); data.manifest.subjects[0]!.yearLevels = [1];
  data.responses.set('content/manifest.json', JSON.stringify(data.manifest));
  dom.window.history.replaceState(null, '', '#/year/3');
  render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher) }));
  assert(await screen.findByRole('heading', { name: 'A little space for what comes next' }));
  const actions = user(); const start = screen.getByRole('button', { name: 'Open Start launcher' });
  await actions.click(start);
  await waitFor(() => assert.equal(document.activeElement?.id, 'start-subjects'));
  await actions.keyboard('{Escape}');
  assert.equal(screen.queryByRole('heading', { name: 'A good place to start.' }), null);
  assert.equal(document.activeElement, start);
});

test('library failures can be retried without caching the failed response', async () => {
  const data = await fixture(); let fail = true;
  const fetcher: typeof fetch = (input, options) => fail ? Promise.resolve(new Response('offline', { status: 503 })) : data.fetcher(input, options);
  dom.window.history.replaceState(null, '', '#/year/1');
  render(h(App, { client: createContentClient('https://example.test/cramos/', fetcher) }));
  assert(await screen.findByRole('alert'));
  fail = false; await user().click(screen.getByRole('button', { name: 'Reload library' }));
  assert(await screen.findByRole('heading', { name: 'Your subjects' }));
});

test('repeated minimize/restore does not duplicate explorer instances or preload files', async () => {
  const data = await mount('#/year/1'); const actions = user();
  await screen.findByRole('heading', { name: 'File explorer' });
  for (let i = 0; i < 10; i++) {
    await actions.click(screen.getByRole('button', { name: 'Minimize File explorer' }));
    await actions.click(screen.getByRole('button', { name: 'Show File explorer' }));
    assert.equal(screen.getAllByRole('region', { name: 'File explorer' }).length, 1);
  }
  assert.equal(data.requested.length, 1);
});

test('blocked device storage leaves year selection, appearance and folders usable', async () => {
  const storage = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } } });
  try {
    await mount(); const actions = user();
    await actions.click(screen.getByRole('button', { name: 'Dark mode' }));
    assert.equal(document.documentElement.dataset.theme, 'dark');
    await actions.click(screen.getByRole('button', { name: /Third Year/ }));
    assert(await screen.findByRole('heading', { name: 'File explorer' }));
  } finally { Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage }); }
});
