import assert from 'node:assert/strict';
import { after, afterEach, beforeEach, mock, test } from 'node:test';
import { installDom } from '../helpers/dom';
import { fixture } from '../helpers/catalog';
import { createContentClient } from '../../src/content/loader';
import type { Assessment } from '../../src/types/content';

const dom = installDom();
// JSDOM has no native dialog implementation. This shim exercises application actions/focus only.
Object.assign(dom.window.HTMLDialogElement.prototype, {
  showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); },
  close(this: HTMLDialogElement) { this.removeAttribute('open'); },
});
const { render, screen, within, cleanup, waitFor, fireEvent } = await import('@testing-library/preact');
const { default: userEvent } = await import('@testing-library/user-event');
const { h } = await import('preact');
const { App } = await import('../../src/app/App');
beforeEach(() => { dom.window.history.replaceState(null, '', '/cramos/'); localStorage.clear(); document.documentElement.dataset.theme = 'light'; });
afterEach(cleanup); after(() => dom.window.close());
const actions = () => userEvent.setup({ document });
const route = (hash: string) => { dom.window.history.replaceState(null, '', hash); fireEvent(window, new dom.window.HashChangeEvent('hashchange')); };
async function mount(data?: Awaited<ReturnType<typeof fixture>>, fetcher?: typeof fetch) {
  data ??= await fixture();
  dom.window.history.replaceState(null, '', '#/year/1/assessment/sample-assessment');
  const view = render(h(App, { client: createContentClient('https://example.test/cramos/', fetcher ?? data.fetcher) }));
  await screen.findByRole('button', { name: 'Start assessment' }, { timeout: 5000 }); return { ...data, ...view };
}
async function start(examMode = false) {
  const user = actions();
  if (examMode) await user.click(screen.getByRole('checkbox', { name: /Exam mode/ }));
  await user.click(screen.getByRole('button', { name: 'Start assessment' }));
  await screen.findByRole('group', { name: /What follows reading/ }); return user;
}
async function submit(user: ReturnType<typeof actions>) {
  await user.click(screen.getByRole('button', { name: 'Submit assessment' }));
  await user.click(screen.getByRole('button', { name: 'Confirm submission' }));
  await screen.findByRole('heading', { name: 'Assessment complete' });
}

test('setup enables browser saving and loads no question bank before Start', async () => {
  const data = await mount();
  assert(!(screen.getByRole('button', { name: 'Start assessment' }) as HTMLButtonElement).disabled);
  assert(screen.getByText(/Answers save on this browser/)); assert(!data.requested.some(url => url.includes('sample-bank.')));
  await start(); assert.equal(data.requested.filter(url => url.includes('sample-bank.')).length, 1);
  assert.equal(screen.queryByRole('heading', { name: 'Explanation' }), null);
  assert.equal(screen.queryByText('The sample routine asks you to recall the main idea after closing the section.'), null);
});

test('four controls, free navigation, flags and post-submit review produce an exact 75% result', async () => {
  await mount(); const user = await start();
  await user.click(screen.getByRole('radio', { name: 'Recall its main idea' }));
  const draft = screen.getByRole('radio', { name: 'Recall its main idea' }) as HTMLInputElement;
  const bar = screen.getByRole('heading', { name: 'Study routine assessment' }).closest('header')!;
  fireEvent.pointerDown(bar, { clientX: 200, clientY: 30, button: 0, pointerId: 1, isPrimary: true });
  fireEvent.pointerUp(bar, { clientX: 240, clientY: 40, button: 0, pointerId: 1, isPrimary: true });
  assert(draft.isConnected && draft.checked);
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await user.click(await screen.findByRole('checkbox', { name: 'Notebook' })); await user.click(screen.getByRole('checkbox', { name: 'Calendar' }));
  await user.click(screen.getByRole('button', { name: 'Flag for review' }));
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await user.type(await screen.findByRole('textbox', { name: 'Return visit day' }), ' tuesday ');
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await user.selectOptions(await screen.findByRole('combobox', { name: 'Step after reading' }), 'finish-step');
  await user.click(screen.getByRole('button', { name: /^Question 2,/ }));
  assert(((await screen.findByRole('checkbox', { name: 'Notebook' })) as HTMLInputElement).checked);
  assert.equal(screen.getByRole('button', { name: 'Unflag question' }).getAttribute('aria-pressed'), 'true');
  await submit(user);
  assert(within(screen.getByRole('region', { name: 'Assessment results' })).getByRole('status').textContent?.includes('3 / 4 points · 75.0% · Passed'));
  assert.equal(document.activeElement, screen.getByRole('heading', { name: 'Assessment complete' }));
  assert.equal(screen.getAllByRole('heading', { name: 'Explanation' }).length, 1);
  assert((screen.getByRole('button', { name: 'Previous question' }) as HTMLButtonElement).disabled);
  await user.click(screen.getByRole('button', { name: 'Next question' }));
  assert(screen.getByRole('heading', { name: /Question 2 · Correct/ }));
  await user.click(screen.getByRole('button', { name: 'Previous question' }));
  assert(screen.getByRole('heading', { name: /Question 1 · Correct/ }));
  assert.equal(screen.queryByRole('radio'), null);
  await user.selectOptions(screen.getByRole('combobox', { name: 'Review questions' }), 'missed');
  assert(screen.getByRole('heading', { name: /Question 4 · Incorrect/ })); assert.equal(screen.getAllByRole('heading', { name: 'Correct answer' }).length, 1);
  await user.selectOptions(screen.getByRole('combobox', { name: 'Review questions' }), 'flagged'); assert(screen.getByRole('heading', { name: /Question 2 · Correct.*Flagged/ }));
  await user.click(screen.getByText('Sources and attribution', { selector: 'summary' }));
  assert(screen.getByText('CramOS sample routine')); assert(!JSON.stringify(Object.values(localStorage)).includes('sample-q-'));
  await user.click(screen.getByRole('button', { name: 'Dark mode' })); assert.equal(document.documentElement.dataset.theme, 'dark');
});

test('forward-only cancel preserves editability; confirmed Next, close, Back and year navigation cannot rewind', async () => {
  const data = await mount(); const user = await start(true);
  await user.click(screen.getByRole('radio', { name: 'Recall its main idea' }));
  await user.click(screen.getByRole('button', { name: 'Commit and next' }));
  assert.equal(document.activeElement, screen.getByRole('button', { name: 'Cancel' }));
  fireEvent(screen.getByRole('dialog'), new dom.window.Event('cancel', { bubbles: true, cancelable: true }));
  await waitFor(() => assert.equal(screen.queryByRole('dialog'), null));
  assert.equal(document.activeElement, screen.getByRole('button', { name: 'Commit and next' }));
  await user.click(screen.getByRole('radio', { name: 'Discard all notes' }));
  await user.click(screen.getByRole('button', { name: 'Commit and next' })); await user.click(screen.getByRole('button', { name: 'Lock and continue' }));
  await screen.findByRole('heading', { name: 'Question 2' });
  assert((screen.getByRole('button', { name: /^Question 1,.*locked/ }) as HTMLButtonElement).disabled);
  assert.equal(screen.queryByRole('button', { name: 'Previous' }), null);
  await user.click(screen.getByRole('button', { name: 'Close Study routine assessment' }));
  await user.click(screen.getByRole('button', { name: 'Open Start launcher' }));
  await user.click(screen.getByRole('link', { name: 'Switch year' }));
  await user.click(await screen.findByRole('button', { name: /Second Year/ }));
  await user.click(await screen.findByRole('button', { name: 'Open Start launcher' }));
  await user.click(screen.getByRole('link', { name: /^Continue studying/ }));
  await user.click(await screen.findByRole('link', { name: 'Resume active assessment' }));
  const question = await screen.findByRole('heading', { name: 'Question 2' });
  const frame = question.closest('.window');
  assert.equal(location.hash, '#/year/2/continue');
  await user.click(screen.getByRole('button', { name: 'Back' }));
  assert.equal((await screen.findByRole('heading', { name: 'Study history' })).closest('.window'), frame);
  await user.click(screen.getByRole('link', { name: 'Resume active assessment' }));
  assert.equal((await screen.findByRole('heading', { name: 'Question 2' })).closest('.window'), frame);
  assert.equal(location.hash, '#/year/2/continue');
  route('#/year/1'); route('#/year/1/assessment/sample-assessment');
  await screen.findByRole('heading', { name: 'Question 2' });
  assert((screen.getByRole('button', { name: /^Question 1,.*locked/ }) as HTMLButtonElement).disabled);
  assert.equal(data.requested.filter(url => url.includes('sample-bank.')).length, 1);
  await submit(user); assert(screen.getByText('Discard all notes'));
});

test('unanswered forward commits and early submission require explicit confirmation; cancellation changes nothing', async () => {
  await mount(); const user = await start(true);
  await user.click(screen.getByRole('button', { name: 'Commit and next' }));
  assert(within(screen.getByRole('dialog')).getByText(/unanswered or incomplete and will earn zero/));
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  await user.click(screen.getByRole('button', { name: 'Submit assessment' }));
  assert(within(screen.getByRole('dialog')).getByText('4 unanswered or incomplete questions will earn zero points.'));
  await user.click(screen.getByRole('button', { name: 'Cancel' })); assert(screen.getByRole('radio', { name: 'Recall its main idea' }));
  await submit(user); assert(within(screen.getByRole('region', { name: 'Assessment results' })).getByRole('status').textContent?.includes('0 / 4 points · 0.0%'));
});

test('reopening uses the snapshot without network access; a new App restores saved answers', async () => {
  const data = await fixture(); let offline = false;
  const fetcher: typeof fetch = (input, options) => offline ? Promise.resolve(new Response('offline', { status: 503 })) : data.fetcher(input, options);
  const view = await mount(data, fetcher); const user = await start();
  await user.click(screen.getByRole('radio', { name: 'Recall its main idea' }));
  const order = screen.getAllByRole('radio').map(element => element.textContent || (element as HTMLInputElement).value);
  await user.click(screen.getByRole('button', { name: 'Minimize Study routine assessment' })); offline = true;
  await user.click(screen.getByRole('button', { name: 'Show Study routine assessment' }));
  assert((await screen.findByRole('radio', { name: 'Recall its main idea' }) as HTMLInputElement).checked);
  assert.deepEqual(screen.getAllByRole('radio').map(element => element.textContent || (element as HTMLInputElement).value), order);
  view.unmount(); offline = false;
  render(h(App, { client: createContentClient('https://example.test/cramos/', data.fetcher) }));
  assert((await screen.findByRole('radio', { name: 'Recall its main idea' }) as HTMLInputElement).checked);
});

test('one active assessment must be resumed or explicitly abandoned before another starts', async () => {
  const data = await fixture(); const entry = data.manifest.resources.find(item => item.kind === 'assessment')!;
  const definition = JSON.parse(data.responses.get(entry.url)!) as Assessment;
  definition.id = 'other-assessment'; definition.title = 'Another assessment';
  const other = { ...entry, id: definition.id, title: definition.title, url: 'content/other-assessment.0123456789abcdef.json' };
  data.manifest.resources.push(other); data.responses.set(other.url, JSON.stringify(definition)); data.responses.set('content/manifest.json', JSON.stringify(data.manifest));
  await mount(data); const user = await start(); route('#/year/1/assessment/other-assessment');
  await screen.findByRole('heading', { name: 'You have an active session' });
  await user.click(screen.getByRole('button', { name: 'Abandon active session' })); await user.click(screen.getByRole('button', { name: 'Cancel' }));
  assert(screen.getByRole('link', { name: 'Resume active assessment' }));
  await user.click(screen.getByRole('button', { name: 'Abandon active session' })); await user.click(screen.getByRole('button', { name: 'Abandon session' }));
  await screen.findByRole('button', { name: 'Start assessment' }); await start(); assert(screen.getByRole('region', { name: 'Active assessment' }));
});

test('bank request failure blocks start and offers retry; submitted retakes start with empty answers', async () => {
  const data = await fixture(); let fail = true;
  const fetcher: typeof fetch = (input, options) => fail && String(input).includes('sample-bank.') ? Promise.resolve(new Response('offline', { status: 503 })) : data.fetcher(input, options);
  await mount(data, fetcher); const user = actions();
  await user.click(screen.getByRole('button', { name: 'Start assessment' }));
  assert(await screen.findByRole('alert')); assert.equal(screen.queryByRole('region', { name: 'Active assessment' }), null);
  fail = false; await user.click(screen.getByRole('button', { name: 'Reload assessment' })); await screen.findByRole('button', { name: 'Start assessment' });
  await user.click(screen.getByRole('button', { name: 'Start assessment' })); await screen.findByRole('radio', { name: 'Recall its main idea' });
  await user.click(screen.getByRole('radio', { name: 'Recall its main idea' })); await submit(user);
  await user.click(screen.getByRole('button', { name: 'Retake assessment' })); await screen.findByRole('button', { name: 'Start assessment' }); await start();
  assert(!(screen.getByRole('radio', { name: 'Recall its main idea' }) as HTMLInputElement).checked);
});

test('closing during bank loading aborts startup and cannot create a late active session', async () => {
  const data = await fixture(); let release: (() => void) | undefined; let requested = false;
  const fetcher: typeof fetch = async (input, options) => { if (String(input).includes('sample-bank.')) { requested = true; await new Promise<void>(resolve => { release = resolve; }); } return data.fetcher(input, options); };
  await mount(data, fetcher); const user = actions();
  await user.click(screen.getByRole('button', { name: 'Start assessment' }));
  await waitFor(() => assert(requested)); await user.click(screen.getByRole('button', { name: 'Close Study routine assessment' })); release!();
  route('#/year/1/continue'); assert(await screen.findByRole('heading', { name: 'No active study session' }));
  route('#/year/1/assessment/sample-assessment'); await screen.findByRole('button', { name: 'Start assessment' });
});

test('assessment omits the visible timer; progress export captures the locked snapshot', async () => {
  const tracked = new Set<ReturnType<typeof setInterval>>();
  const originalSet = globalThis.setInterval, originalClear = globalThis.clearInterval;
  const set = mock.method(globalThis, 'setInterval', (...args: Parameters<typeof setInterval>) => { const id = originalSet(...args); if (args[1] === 1000) tracked.add(id); return id; });
  const clear = mock.method(globalThis, 'clearInterval', (id: Parameters<typeof clearInterval>[0]) => { if (typeof id === 'object' && id) tracked.delete(id); originalClear(id); });
  let blob: Blob | undefined, clicked = false, download = '';
  const create = mock.method(URL, 'createObjectURL', (value: Blob) => { blob = value; return 'blob:test'; });
  const revoke = mock.method(URL, 'revokeObjectURL', () => undefined);
  const click = mock.method(dom.window.HTMLAnchorElement.prototype, 'click', function(this: HTMLAnchorElement) { clicked = true; download = this.download; });
  try {
    await mount(); const user = await start(true);
    await user.click(screen.getByRole('radio', { name: 'Recall its main idea' }));
    await user.click(screen.getByRole('button', { name: 'Commit and next' })); await user.click(screen.getByRole('button', { name: 'Lock and continue' }));
    await user.click(within(screen.getByRole('complementary', { name: 'Progress saving' })).getByRole('status'));
    await user.click(screen.getByRole('button', { name: 'Export progress' }));
    const exported = JSON.parse(await blob!.text()) as { format: string; attempts: { attempt: { committedCount: number; responses: object; questions: unknown[] } }[] };
    assert(clicked); assert.equal(download, 'cramos-recovery.json'); assert.equal(exported.format, 'cramos-recovery'); assert.equal(exported.attempts[0]!.attempt.committedCount, 1); assert.equal(exported.attempts[0]!.attempt.questions.length, 4); assert.equal(Object.keys(exported.attempts[0]!.attempt.responses).length, 1);
    assert.equal(tracked.size, 0);
    await user.click(screen.getByRole('button', { name: 'Close Study routine assessment' })); assert.equal(tracked.size, 0);
  } finally { set.mock.restore(); clear.mock.restore(); create.mock.restore(); revoke.mock.restore(); click.mock.restore(); }
});

test('question folder supports keyboard open, Escape close and guarded navigation', async () => {
  await mount(); const user = await start();
  const tab = screen.getByRole('button', { name: /^Questions/ });
  await user.click(tab);
  assert.equal(tab.getAttribute('aria-expanded'), 'true');
  assert.equal(tab.getAttribute('aria-pressed'), 'true');
  await user.keyboard('{Escape}');
  assert.equal(tab.getAttribute('aria-expanded'), 'true');
  await user.click(tab);
  assert.equal(tab.getAttribute('aria-pressed'), 'false');
  await user.keyboard('{Escape}');
  assert.equal(tab.getAttribute('aria-expanded'), 'false');
  assert.equal(document.activeElement, tab);
  await user.keyboard('{Enter}');
  assert.equal(tab.getAttribute('aria-expanded'), 'true');
  await user.click(tab);
  fireEvent.mouseEnter(tab.closest('aside')!);
  await user.click(screen.getByRole('button', { name: /^Question 2,/ }));
  assert(await screen.findByRole('heading', { name: 'Question 2' }));
  assert.match(tab.getAttribute('aria-label') ?? '', /2 of 4/);
  assert.equal(tab.getAttribute('aria-expanded'), 'false');
});
