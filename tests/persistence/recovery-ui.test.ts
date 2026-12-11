import assert from 'node:assert/strict';
import { after, afterEach, beforeEach, test } from 'node:test';
import { installDom } from '../helpers/dom';
import { fixture } from '../helpers/catalog';
import { createContentClient } from '../../src/content/loader';
import { createIndexedDbRepository } from '../../src/persistence/indexedDb';
import { guestOwner } from '../../src/persistence/records';
import { IDBFactory } from 'fake-indexeddb';
import { savedUrl } from '../../src/app/routes';

const dom = installDom();
Object.assign(dom.window.HTMLDialogElement.prototype, { showModal(this: HTMLDialogElement) { this.open = true; }, close(this: HTMLDialogElement) { this.open = false; } });
const { render, screen, within, cleanup, waitFor, fireEvent } = await import('@testing-library/preact');
const { default: userEvent } = await import('@testing-library/user-event');
const { h } = await import('preact'); const { App } = await import('../../src/app/App');
beforeEach(() => { dom.window.history.replaceState(null, '', '/cramos/'); localStorage.clear(); document.documentElement.dataset.theme = 'light'; }); afterEach(cleanup); after(() => dom.window.close());
const user = () => userEvent.setup({ document });
const go = (hash: string) => { dom.window.history.replaceState(null, '', hash); fireEvent(window, new dom.window.HashChangeEvent('hashchange')); };
async function start() { await user().click(await screen.findByRole('button', { name: 'Start assessment' })); await screen.findByRole('radio', { name: 'Recall its main idea' }); }

test('Start profile opens local progress information and restores focus to its persistent launcher', async () => {
  const data = await fixture();
  go('#/year/1'); render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher) }));
  await screen.findByRole('heading', { name: 'File explorer' });
  const actions = user(), launcher = screen.getByRole('button', { name: 'Open Start launcher' });
  await actions.click(launcher);
  const pane = screen.getByRole('region', { name: 'A good place to start.' });
  assert(within(pane).getByRole('link', { name: 'Switch year' }));
  assert(within(pane).getByText('Guest workspace'));
  await actions.click(within(pane).getByRole('button', { name: 'About local progress' }));
  assert.equal(screen.queryByRole('region', { name: 'A good place to start.' }), null);
  const dialog = screen.getByRole('dialog', { name: 'Your progress stays on this browser.' });
  assert(within(dialog).getByText(/Accounts and cloud sync are deferred/));
  await actions.click(within(dialog).getByRole('button', { name: 'Got it' }));
  await waitFor(() => assert.equal(document.activeElement, launcher));
  assert(screen.getByRole('complementary', { name: 'Progress saving' }));
});

test('storage opening failure is visible; cancelling temporary mode keeps study blocked and Retry can restore saving', async () => {
  const data = await fixture(), base = createIndexedDbRepository(); let fail = true;
  const repository = { ...base, load: async (owner: string) => { if (fail) throw new DOMException('Denied', 'SecurityError'); return base.load(owner); } };
  go('#/year/1'); render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher), repository }));
  assert(await screen.findByRole('alert')); assert.equal(screen.queryByRole('heading', { name: 'File explorer' }), null);
  assert(within(screen.getByRole('navigation', { name: 'Taskbar' })).getByRole('link', { name: 'Choose a year' }));
  await user().click(screen.getByRole('button', { name: 'Dark mode' }));
  assert.equal(document.documentElement.dataset.theme, 'dark');
  await user().click(screen.getByRole('button', { name: 'Continue without saving' })); await user().click(screen.getByRole('button', { name: 'Cancel' }));
  assert.equal(screen.queryByRole('heading', { name: 'File explorer' }), null);
  fail = false; await user().click(screen.getByRole('button', { name: 'Retry saving' })); assert(await screen.findByRole('heading', { name: 'File explorer' }));
  assert.equal(screen.queryByText('Saved on this browser.'), null); base.close();
});

test('failed forward commit stays editable at the same question; acknowledged temporary mode can proceed without overwriting disk', async () => {
  const data = await fixture(), base = createIndexedDbRepository(); let fail = false;
  const repository = { ...base, save: async (...args: Parameters<typeof base.save>) => { if (fail && args[0].attempt.committedCount > 0) throw new DOMException('Full', 'QuotaExceededError'); return base.save(...args); } };
  go('#/year/1/assessment/sample-assessment'); render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher), repository }));
  await user().click(await screen.findByRole('checkbox', { name: /Exam mode/ })); await start();
  await user().click(screen.getByRole('radio', { name: 'Recall its main idea' })); fail = true;
  await user().click(screen.getByRole('button', { name: 'Commit and next' })); await user().click(screen.getByRole('button', { name: 'Lock and continue' }));
  assert(await screen.findByRole('alert')); assert(screen.getByRole('heading', { name: 'Question 1' })); assert.equal((await base.load(guestOwner)).attempts[0]!.attempt.currentIndex, 0);
  assert((screen.getByRole('radio', { name: 'Recall its main idea' }) as HTMLInputElement).checked);
  await user().click(screen.getByRole('button', { name: 'Continue without saving' })); await user().click(screen.getByRole('button', { name: 'I understand; use temporarily' }));
  assert(await screen.findByText(/Temporary use/));
  await user().click(screen.getByRole('button', { name: 'Commit and next' })); await user().click(screen.getByRole('button', { name: 'Lock and continue' }));
  assert(await screen.findByRole('heading', { name: 'Question 2' })); assert.equal((await base.load(guestOwner)).attempts[0]!.attempt.currentIndex, 0); base.close();
});

test('owned saved routes resume without fetching removed content and cannot expose another year or unknown record', async () => {
  const data = await fixture(), repository = createIndexedDbRepository();
  go('#/year/1/assessment/sample-assessment'); const first = render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher), repository })); await start();
  await user().click(screen.getByRole('radio', { name: 'Recall its main idea' }));
  await waitFor(() => assert(screen.getByText('Saved on this browser.')));
  const saved = (await repository.load(guestOwner)).attempts[0]!.attempt; first.unmount();
  let requestedBank = false;
  const unavailable: typeof fetch = async input => { if (String(input).includes('sample-bank.')) requestedBank = true; return new Response('Content removed', { status: 404 }); };
  go(savedUrl(1, saved.id)); render(h(App, { client: createContentClient('https://example.test/cramos/', unavailable), repository }));
  assert((await screen.findByRole('radio', { name: 'Recall its main idea' }) as HTMLInputElement).checked); assert(!requestedBank);
  go(savedUrl(2, saved.id)); assert(await screen.findByRole('alert')); assert.equal(screen.queryByRole('radio'), null);
  go(savedUrl(1, crypto.randomUUID())); await screen.findByRole('alert'); assert.equal(screen.queryByRole('radio'), null); repository.close();
});

test('saved results remain in history across retakes and the saved-result Retake action opens fresh setup', async () => {
  const data = await fixture(), repository = createIndexedDbRepository();
  go('#/year/1/assessment/sample-assessment'); render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher), repository })); await start();
  await user().click(screen.getByRole('button', { name: 'Submit assessment' })); await user().click(screen.getByRole('button', { name: 'Confirm submission' }));
  await screen.findByRole('heading', { name: 'Assessment complete' }); const old = (await repository.load(guestOwner)).attempts[0]!.attempt;
  go(savedUrl(1, old.id)); await screen.findByRole('heading', { name: 'Assessment complete' });
  await user().click(screen.getByRole('button', { name: 'Retake assessment' })); await start();
  await user().click(screen.getByRole('button', { name: 'Submit assessment' })); await user().click(screen.getByRole('button', { name: 'Confirm submission' })); await screen.findByRole('heading', { name: 'Assessment complete' });
  assert.equal((await repository.load(guestOwner)).attempts.length, 2); go('#/year/1/continue');
  const heading = await screen.findByRole('heading', { name: 'Study history' }); assert.equal(within(heading.parentElement!).getAllByRole('link', { name: 'Study routine assessment' }).length, 2); repository.close();
});

test('reviewer read reset requires confirmation and pixel position is restored after remount', async () => {
  const data = await fixture(), repository = createIndexedDbRepository();
  go('#/year/1/reviewer/sample-reviewer'); const first = render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher), repository }));
  await user().click(await screen.findByRole('button', { name: 'Mark as read' }));
  const scroll = screen.getByRole('heading', { name: 'Read, close, recall' }).closest('.window-content')!; scroll.scrollTop = 420; fireEvent.scroll(scroll);
  await waitFor(async () => assert.equal((await repository.load(guestOwner)).reading[0]?.scrollOffset, 420)); first.unmount();
  render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher), repository }));
  const mark = await screen.findByRole('button', { name: 'Mark as read' }); assert.equal(mark.getAttribute('aria-pressed'), 'true');
  assert.equal(screen.getByRole('heading', { name: 'Read, close, recall' }).closest('.window-content')!.scrollTop, 420);
  await user().click(mark); await user().click(screen.getByRole('button', { name: 'Cancel' })); assert.equal(mark.getAttribute('aria-pressed'), 'true');
  await user().click(mark); await user().click(screen.getByRole('button', { name: 'Clear read mark' })); assert.equal(mark.getAttribute('aria-pressed'), 'false'); repository.close();
});

test('recovery file picker restores saved results into a fresh browser store and rejects unsupported files', async () => {
  const data = await fixture(), source = createIndexedDbRepository();
  go('#/year/1/assessment/sample-assessment'); const first = render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher), repository: source })); await start();
  await user().click(screen.getByRole('button', { name: 'Submit assessment' })); await user().click(screen.getByRole('button', { name: 'Confirm submission' })); await screen.findByRole('heading', { name: 'Assessment complete' });
  const records = await source.load(guestOwner); const json = JSON.stringify({ format: 'cramos-recovery', storageVersion: 1, ownerKey: guestOwner, ...records }); first.unmount();
  const destination = createIndexedDbRepository(new IDBFactory(), crypto.randomUUID()); go('#/year/1/continue');
  render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher), repository: destination }));
  const input = await screen.findByLabelText('Import recovery JSON');
  await user().upload(input, new File([json], 'recovery.json', { type: 'application/json' }));
  const resultLink = await screen.findByRole('link', { name: 'Study routine assessment' }); assert.equal((await destination.load(guestOwner)).attempts.length, 1);
  await user().upload(input, new File(['{"format":"cramos-recovery","storageVersion":99}'], 'future.json', { type: 'application/json' })); assert(await screen.findByRole('alert'));
  await user().click(resultLink); assert(await screen.findByRole('heading', { name: 'Assessment complete' })); source.close(); destination.close();
});
