import assert from 'node:assert/strict';
import { after, afterEach, beforeEach, test } from 'node:test';
import { installDom } from '../helpers/dom';
import { fixture } from '../helpers/catalog';
import { createContentClient } from '../../src/content/loader';

// DOM integration checks, not browser rendering, native dialog trapping or an a11y audit.
const dom = installDom();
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
  await actions.click(await screen.findByRole('link', { name: 'Reviewers' }));
  const shelf = await screen.findByRole('list', { name: 'Reviewer subjects' });
  const book = within(shelf).getByRole('link', { name: /^Sample subject.*\d+ modules?/ });
  book.focus();
  await actions.keyboard('{Enter}');
  await screen.findByRole('link', { name: 'All subjects' });
  await screen.findByRole('heading', { name: 'Reviewers' });
  return actions;
}

test('keyboard entry opens a year with study apps on the desktop', async () => {
  await mount(); const actions = user();
  assert.equal(document.activeElement?.textContent, 'Your study space, ready.');
  await actions.tab();
  assert.match(document.activeElement?.textContent ?? '', /First Year/);
  await actions.keyboard('{Enter}');
  await screen.findByRole('link', { name: 'Reviewers' });
  assert.equal(screen.queryByRole('region', { name: 'Subject apps' }), null);
  assert.equal(location.hash, '#/year/1');
});

test('desktop offers three study modes and Start keeps the utilities', async () => {
  await mount('#/year/1');
  const desktop = within(await screen.findByRole('navigation', { name: 'Desktop apps' }));
  assert.deepEqual(desktop.getAllByRole('link').map(link => link.textContent), ['Reviewers', 'Assessments', 'Practice exams']);
  const actions = user();
  await actions.click(screen.getByRole('button', { name: 'Open Start launcher' }));
  assert(screen.getByRole('link', { name: /^Continue studying/ }));
  await actions.click(screen.getByRole('link', { name: /^Study guide/ }));
  assert(await screen.findByRole('heading', { name: 'Three ways to study' }));
});

test('changing desktop shortcuts reuses the same maximized window and taskbar entry', async () => {
  await mount('#/year/1'); const actions = await openSample();
  const frame = screen.getByRole('region', { name: 'Reviewers' });
  await actions.click(screen.getByRole('button', { name: 'Maximize Reviewers' }));
  await actions.click(screen.getByRole('link', { name: 'Assessments' }));
  assert.equal(await screen.findByRole('region', { name: 'Assessments' }), frame);
  assert(frame.classList.contains('maximized'));
  assert.equal(document.querySelectorAll('.running').length, 1);
});

test('opening a reviewer and going back use one window without changing browser history', async () => {
  const data = await mount('#/year/1'); const actions = await openSample();
  assert.equal(data.requested.length, 1);
  assert.equal(document.querySelector('.subject-app .explorer-toolbar'), null);
  assert.equal(document.querySelector('.subject-app .sidebar'), null);
  const frame = screen.getByRole('region', { name: 'Reviewers' });
  const hash = location.hash, entries = history.length;
  await actions.click(await screen.findByRole('link', { name: /^A small study routine/ }));
  const overview = await screen.findByRole('heading', { name: 'Inside this reviewer' });
  assert.equal(data.requested.length, 2);
  assert(!data.requested.some(file => file.includes('sample-bank.')));
  const appearance = screen.getByRole('button', { name: 'Dark mode' });
  assert(appearance.closest('footer')?.contains(screen.getByRole('navigation', { name: 'Taskbar' })));
  assert.equal(document.querySelector('.desktop-shell > header'), null);
  await actions.click(appearance);
  assert.equal(document.documentElement.dataset.theme, 'dark');
  assert.equal(localStorage.getItem('cramos-theme'), 'dark');
  assert(overview.isConnected);
  assert.equal(screen.getByRole('button', { name: 'Dark mode' }).getAttribute('aria-pressed'), 'true');
  assert.equal(overview.closest('.window'), frame);
  assert.equal(document.querySelectorAll('.running').length, 1);
  await actions.click(screen.getByRole('button', { name: 'Back' }));
  const link = await screen.findByRole('link', { name: /^A small study routine/ });
  assert.equal(link.closest('.window'), frame);
  assert.equal(location.hash, hash);
  assert.equal(history.length, entries);
  await actions.click(screen.getByRole('button', { name: 'Open Start launcher' }));
  assert(within(screen.getByRole('region', { name: 'A good place to start.' })).getByRole('link', { name: /Practice exams/ }));
  await actions.keyboard('{Escape}');
  await actions.click(link);
  assert(await screen.findByRole('heading', { name: 'Inside this reviewer' }));
});

test('minimize removes window controls, taskbar restores focus, and maximize is keyboard operable', async () => {
  await mount('#/year/1'); const actions = user();
  await actions.click(await screen.findByRole('link', { name: 'Reviewers' }));
  const minimize = await screen.findByRole('button', { name: 'Minimize Reviewers' });
  minimize.focus(); await actions.keyboard('{Enter}');
  await waitFor(() => assert.equal(screen.queryByRole('heading', { name: 'Reviewers' }), null));
  const task = screen.getByRole('button', { name: 'Show Reviewers' });
  await waitFor(() => assert.equal(document.activeElement, task));
  await actions.keyboard('{Enter}');
  const heading = await screen.findByRole('heading', { name: 'Reviewers' });
  await waitFor(() => assert.equal(document.activeElement, heading));
  const region = screen.getByRole('region', { name: 'Reviewers' });
  assert.equal(within(region).queryByRole('button', { name: 'Left' }), null);
  await actions.click(screen.getByRole('button', { name: 'Maximize Reviewers' }));
  assert(region.classList.contains('maximized'));
  await actions.click(screen.getByRole('button', { name: 'Restore Reviewers' }));
  assert(!region.classList.contains('maximized'));
  await actions.click(screen.getByRole('button', { name: 'Close Reviewers' }));
  await waitFor(() => assert.equal(screen.queryByRole('heading', { name: 'Reviewers' }), null));
  await actions.click(screen.getByRole('link', { name: 'Reviewers' }));
  assert(await screen.findByRole('heading', { name: 'Reviewers' }));
});

test('search stays within the selected mode and browser Back restores the previous desktop entry', async () => {
  await mount('#/year/1'); const actions = await openSample();
  await actions.click(screen.getByRole('link', { name: 'Assessments' }));
  await actions.click(await screen.findByRole('link', { name: /^Sample subject/ }));
  await screen.findByRole('heading', { name: 'Assessments' });
  const search = screen.getByRole('searchbox', { name: 'Search materials' });
  await actions.type(search, 'not-a-real-file');
  assert(await screen.findByRole('heading', { name: 'No matching files' }));
  await actions.click(screen.getAllByRole('button', { name: 'Clear search' })[0]!);
  await screen.findByRole('link', { name: /^Study routine assessment/ });
  await actions.type(search, 'routine');
  assert.equal(screen.queryByRole('link', { name: /^A small study routine/ }), null);
  dom.window.history.back();
  await screen.findByRole('heading', { name: 'Reviewers' });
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
  const data = await fixture();
  for (const subject of data.manifest.subjects) subject.yearLevels = [1];
  data.responses.set('content/manifest.json', JSON.stringify(data.manifest));
  dom.window.history.replaceState(null, '', '#/year/3');
  render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher) }));
  await screen.findByRole('link', { name: 'Reviewers' });
  await user().click(screen.getByRole('link', { name: 'Reviewers' }));
  assert(await screen.findByRole('heading', { name: 'No subjects yet' }));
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
  assert(await screen.findByRole('link', { name: 'Reviewers' }));
});

test('repeated minimize/restore does not duplicate explorer instances or preload files', async () => {
  const data = await mount('#/year/1'); const actions = user();
  await actions.click(await screen.findByRole('link', { name: 'Reviewers' }));
  for (let i = 0; i < 10; i++) {
    await actions.click(await screen.findByRole('button', { name: 'Minimize Reviewers' }));
    await actions.click(screen.getByRole('button', { name: 'Show Reviewers' }));
    assert.equal(screen.getAllByRole('region', { name: 'Reviewers' }).length, 1);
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
    assert(await screen.findByRole('link', { name: 'Reviewers' }));
  } finally { Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage }); }
});

test('assessment desk exposes eight native subject links with accurate counts and year isolation', async () => {
  const { manifest } = await fixture();
  const template = manifest.subjects[0]!;
  const paper = manifest.resources.find(resource => resource.kind === 'assessment')!;
  const subjects = Array.from({ length: 8 }, (_, index) => ({
    ...template, id: 'desk-subject-' + index, title: 'Long subject title ' + index,
    courseCode: 'DEMO' + index, yearLevels: [1 as const],
  }));
  const resources = subjects.map((subject, index) => ({ ...paper, id: 'desk-paper-' + index, subjectId: subject.id }));
  const { AssessmentDesk } = await import('../../src/features/desktop/AssessmentDesk');
  render(h(AssessmentDesk, { manifest: { ...manifest, subjects, resources }, year: 1, subjectId: null, recent: {} }));
  const desk = within(screen.getByRole('region', { name: 'Assessment subjects' }));
  const links = desk.getAllByRole('link');
  assert.equal(links.length, 8);
  assert.match(links[7]!.getAttribute('href')!, /desk-subject-7$/);
  assert.match(links[7]!.getAttribute('aria-label')!, /1 paper$/);
  cleanup();
  render(h(AssessmentDesk, { manifest: { ...manifest, subjects, resources }, year: 2, subjectId: null, recent: {} }));
  assert(screen.getByRole('heading', { name: 'No subjects yet' }));
  assert.equal(screen.queryAllByRole('link').length, 0);
});
