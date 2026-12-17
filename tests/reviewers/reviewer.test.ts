import assert from 'node:assert/strict';
import { after, afterEach, beforeEach, test } from 'node:test';
import { installDom } from '../helpers/dom';
import { fixture } from '../helpers/catalog';
import { createContentClient } from '../../src/content/loader';
import type { ContentManifest, ContentResource, QuestionBank } from '../../src/types/content';

const dom = installDom();
const { render, screen, within, cleanup, waitFor, fireEvent } = await import('@testing-library/preact');
const { default: userEvent } = await import('@testing-library/user-event');
const { h } = await import('preact');
const { App } = await import('../../src/app/App');
const { Markdown } = await import('../../src/ui/Markdown');
const { StudyMedia } = await import('../../src/ui/StudyMedia');
const { Sources } = await import('../../src/ui/Sources');
const { loadSelfChecks } = await import('../../src/features/reviewers/loadSelfChecks');
beforeEach(() => { dom.window.history.replaceState(null, '', '/cramos/'); localStorage.clear(); document.documentElement.dataset.theme = 'light'; });
afterEach(cleanup);
after(() => dom.window.close());
const actions = () => userEvent.setup({ document });
async function mountReader() {
  const data = await fixture();
  dom.window.history.replaceState(null, '', '#/year/1/reviewer/sample-reviewer');
  const client = createContentClient('https://example.test/cramos/', data.fetcher);
  render(h(App, { client }));
  // Allow cold lazy-module loading under concurrent test workers. This DOM
  // readiness check is not the browser performance budget.
  await screen.findByRole('navigation', { name: 'Reviewer sections' }, { timeout: 3000 });
  return { ...data, client };
}
function section(name: string) { return screen.getByRole('region', { name }); }

test('reader displays ordered sections, examples, summary, attribution and an original accessible diagram without a bank request', async () => {
  const data = await mountReader();
  assert(screen.getByText('What was the main idea?'));
  assert(screen.getByText('The example return visit is on Tuesday.'));
  assert(screen.getByText('Summary'));
  assert(screen.getByRole('img', { name: 'Read one section, recall its main idea, then revisit it on Tuesday.' }).getAttribute('src')?.startsWith('https://example.test/cramos/content/media/'));
  assert(screen.getAllByText(/Project-original example/).length > 0);
  assert(!data.requested.some(file => file.includes('sample-bank.')));
});

test('section navigation preserves the route and focuses the section heading; read marks are explicit', async () => {
  await mountReader(); const user = actions();
  await user.click(screen.getByRole('button', { name: 'Plan a return visit' }));
  assert.equal(document.activeElement, screen.getByRole('heading', { name: 'Plan a return visit' }));
  assert.equal(location.hash, '#/year/1/reviewer/sample-reviewer');
  const mark = screen.getByRole('button', { name: 'Mark as read' });
  assert.equal(mark.getAttribute('aria-pressed'), 'false');
  await user.click(mark); assert.equal(mark.getAttribute('aria-pressed'), 'true');
  assert(screen.getByText('Marked as read.'));
});

test('section observers retain visible headings across partial notifications and disconnect on close', async () => {
  let notify: IntersectionObserverCallback | undefined;
  const observed: Element[] = []; let disconnected = false;
  class Observer {
    constructor(callback: IntersectionObserverCallback) { notify = callback; }
    observe(element: Element) { observed.push(element); }
    disconnect() { disconnected = true; }
  }
  Object.defineProperty(globalThis, 'IntersectionObserver', { configurable: true, value: Observer });
  try {
    await mountReader();
    await waitFor(() => assert.equal(observed.length, 2));
    const emit = (entries: { target: Element; isIntersecting: boolean }[]) => notify!(entries as IntersectionObserverEntry[], {} as IntersectionObserver);
    emit(observed.map(target => ({ target, isIntersecting: true })));
    await waitFor(() => assert.equal(screen.getByRole('button', { name: 'Read, close, recall' }).getAttribute('aria-current'), 'location'));
    emit([{ target: observed[0]!, isIntersecting: false }]);
    await waitFor(() => assert.equal(screen.getByRole('button', { name: 'Plan a return visit' }).getAttribute('aria-current'), 'location'));
    await actions().click(screen.getByRole('button', { name: 'Close A small study routine' }));
    await waitFor(() => assert(disconnected));
    emit([{ target: observed[0]!, isIntersecting: true }]);
    assert.equal(screen.queryByRole('navigation', { name: 'Reviewer sections' }), null);
  } finally { delete (globalThis as Record<string, unknown>).IntersectionObserver; }
});

test('single-choice self-check reveals only on request, locks until reset and restores focus', async () => {
  const data = await mountReader(); const user = actions(); const first = section('Read, close, recall');
  await user.click(within(first).getByRole('button', { name: 'Open self-checks' }));
  const correct = await within(first).findByRole('radio', { name: 'Recall its main idea' });
  assert.equal(within(first).queryByRole('heading', { name: 'Explanation' }), null);
  await user.click(correct);
  await user.click(within(first).getByRole('button', { name: 'Reveal answer and explanation' }));
  const feedback = await within(first).findByRole('region', { name: 'Self-check feedback' });
  assert(within(feedback).getByText('That’s right.'));
  assert.equal(document.activeElement, feedback);
  assert(correct.closest('fieldset')?.disabled);
  await user.click(within(first).getByRole('button', { name: 'Reset self-check' }));
  assert.equal((correct as HTMLInputElement).checked, false);
  assert.equal(within(first).queryByRole('region', { name: 'Self-check feedback' }), null);
  assert.equal(document.activeElement?.textContent, 'Check your understanding');
  await user.click(within(first).getByRole('button', { name: 'Hide self-checks' }));
  const open = within(first).getByRole('button', { name: 'Open self-checks' });
  assert.equal(document.activeElement, open);
  await user.click(open);
  await within(first).findByRole('radio', { name: 'Recall its main idea' });
  assert.equal(data.requested.filter(file => file.includes('sample-bank.')).length, 1);
  assert(![...Array(localStorage.length)].some((_, index) => localStorage.getItem(localStorage.key(index)!)?.includes('sample-q-')));
});

test('multiple choice, blanks and dropdown self-checks use their exact controls and independent feedback', async () => {
  await mountReader(); const user = actions(); const second = section('Plan a return visit');
  await user.click(within(second).getByRole('button', { name: 'Open self-checks' }));
  const notebook = await within(second).findByRole('checkbox', { name: 'Notebook' });
  const card = notebook.closest('section')!;
  await user.click(notebook); await user.click(within(card).getByRole('button', { name: 'Reveal answer and explanation' }));
  assert(within(card).getByText('A little more to revisit.'));
  await user.click(within(card).getByRole('button', { name: 'Reset self-check' }));
  await user.click(notebook); await user.click(within(card).getByRole('checkbox', { name: 'Calendar' }));
  await user.click(within(card).getByRole('button', { name: 'Reveal answer and explanation' }));
  assert(within(card).getByText('That’s right.'));
  const blank = within(second).getByRole('textbox', { name: 'Return visit day' });
  await user.type(blank, ' tUESday ');
  const blankCard = blank.closest('section')!;
  await user.click(within(blankCard).getByRole('button', { name: 'Reveal answer and explanation' }));
  assert(within(blankCard).getByText('That’s right.'));
  const dropdown = within(second).getByRole('combobox', { name: 'Step after reading' });
  await user.selectOptions(dropdown, 'recall-step');
  const dropdownCard = dropdown.closest('section')!;
  await user.click(within(dropdownCard).getByRole('button', { name: 'Reveal answer and explanation' }));
  assert(within(dropdownCard).getByText('That’s right.'));
});

test('read mark persists across reload; self-check response survives close/reopen only for the visit', async () => {
  await mountReader(); const user = actions();
  await user.click(screen.getByRole('button', { name: 'Mark as read' }));
  await user.click(within(section('Read, close, recall')).getByRole('button', { name: 'Open self-checks' }));
  await user.click(await screen.findByRole('radio', { name: 'Recall its main idea' }));
  await user.click(screen.getByRole('button', { name: 'Close A small study routine' }));
  await user.click(screen.getByRole('link', { name: 'Reviewers' }));
  await user.click(await screen.findByRole('link', { name: /^Sample subject/ }));
  await user.click(await screen.findByRole('link', { name: /^A small study routine/ }));
  const radio = await screen.findByRole('radio', { name: 'Recall its main idea' });
  assert((radio as HTMLInputElement).checked);
  assert.equal(screen.getByRole('button', { name: 'Mark as read' }).getAttribute('aria-pressed'), 'true');
  await waitFor(() => assert(screen.getByText('Saved on this browser.')));
  cleanup(); await mountReader();
  assert.equal(screen.getByRole('button', { name: 'Mark as read' }).getAttribute('aria-pressed'), 'true');
  assert.equal(screen.queryByRole('radio'), null);
});

test('Markdown renders an allowlist of nodes and safe links, with no raw HTML execution', async () => {
  render(h(Markdown, { body: '## More\n\n**Strong** and *emphasis* and `inline`.\n\n1. One\n2. Two\n\n[Source](https://example.com)\n\n```html\n<img src=x onerror=alert(1)>\n```', headingBase: 3 }));
  assert(screen.getByRole('heading', { name: 'More', level: 4 }));
  assert(document.querySelector('strong')); assert(document.querySelector('em')); assert.equal(document.querySelectorAll('ol li').length, 2);
  const link = screen.getByRole('link', { name: /Source/ });
  assert.equal(link.getAttribute('href'), 'https://example.com/'); assert.equal(link.getAttribute('rel'), 'noopener noreferrer');
  assert.equal(document.querySelector('img'), null);
  cleanup();
  for (const body of ['<img src=x onerror=alert(1)>', '[unsafe](javascript:alert)', '[data](data:text/html,hi)', '# Page title', '![inline image](https://example.com/x.png)', '> Unsupported quote']) {
    render(h(Markdown, { body })); assert(screen.getByRole('alert')); assert.equal(document.querySelector('img,script,iframe'), null); cleanup();
  }
  render(h(Markdown, { body: '&lt;img src=x onerror=alert(1)&gt; &amp; text' }));
  assert.equal(document.querySelector('img'), null); assert(screen.getByText('<img src=x onerror=alert(1)> & text'));
});

test('media failures preserve descriptions; unsafe media and source URLs do not become active elements', async () => {
  const data = await fixture(); const client = createContentClient('https://example.test/cramos/', data.fetcher);
  const source = { id: 'image-source', title: 'Original diagram', attribution: 'CramOS', license: 'Original', permission: 'original' as const };
  const item = { id: 'image', type: 'image' as const, src: '/content/media/diagram.svg', alt: 'A useful diagram', decorative: false, sourceId: source.id, width: 100, height: 50, caption: 'Diagram caption' };
  render(h(StudyMedia, { items: [item], sources: [source], client }));
  fireEvent.error(screen.getByRole('img', { name: 'A useful diagram' }));
  assert(await screen.findByRole('img', { name: 'Image unavailable: A useful diagram' }));
  assert(screen.getByText('Diagram caption')); assert.equal(document.querySelector('img'), null);
  cleanup(); render(h(StudyMedia, { items: [{ ...item, src: '/content/media/../private.png' }], sources: [source], client }));
  assert.equal(document.querySelector('img'), null);
  cleanup(); render(h(Sources, { sources: [{ ...source, url: 'javascript:alert(1)' }], full: true }));
  assert.equal(screen.queryByRole('link'), null); assert(screen.getByText('Original diagram'));
});

test('invalid self-check references and keys are isolated from readable reviewer sections', async () => {
  const data = await fixture();
  const resource = data.manifest.resources.find(item => item.kind === 'reviewer')!;
  const bankResource = data.manifest.resources.find(item => item.kind === 'question-bank')!;
  const bank = JSON.parse(data.responses.get(bankResource.url)!) as QuestionBank;
  const q = bank.questions[0]!; assert(q.type === 'single-choice'); q.correctChoiceId = 'missing';
  data.responses.set(bankResource.url, JSON.stringify(bank));
  const client = createContentClient('https://example.test/cramos/', data.fetcher);
  const result = await loadSelfChecks(client, data.manifest as ContentManifest, resource as ContentResource, ['sample-q-recall', 'missing-question'], new AbortController().signal);
  assert(result.every(item => 'error' in item));
});

test('a failed bank load can retry without losing the reader or pre-revealing answers', async () => {
  const data = await fixture(); let fail = true;
  const fetcher: typeof fetch = (input, options) => String(input).includes('sample-bank.') && fail ? Promise.resolve(new Response('unavailable', { status: 503 })) : data.fetcher(input, options);
  dom.window.history.replaceState(null, '', '#/year/1/reviewer/sample-reviewer');
  render(h(App, { client: createContentClient('https://example.test/cramos/', fetcher) }));
  const user = actions(); const first = await screen.findByRole('region', { name: 'Read, close, recall' });
  await user.click(within(first).getByRole('button', { name: 'Open self-checks' }));
  await within(first).findByRole('alert');
  assert(screen.getByRole('heading', { name: 'Plan a return visit' }));
  fail = false; await user.click(within(first).getByRole('button', { name: 'Retry self-checks' }));
  assert(await within(first).findByRole('radio', { name: 'Recall its main idea' }));
  assert.equal(within(first).queryByRole('heading', { name: 'Explanation' }), null);
  await waitFor(() => assert.equal(screen.queryByText('Loading self-checks…'), null));
});
