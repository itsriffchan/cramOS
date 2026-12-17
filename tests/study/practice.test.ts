import assert from 'node:assert/strict';
import { after, afterEach, beforeEach, test } from 'node:test';
import { installDom } from '../helpers/dom';
import { fixture } from '../helpers/catalog';
import { createContentClient } from '../../src/content/loader';
import { createIndexedDbRepository } from '../../src/persistence/indexedDb';
import { guestOwner } from '../../src/persistence/records';
import { savedUrl } from '../../src/app/routes';
import type { PracticeExam, Question, QuestionBank } from '../../src/types/content';

const dom = installDom();
Object.assign(dom.window.HTMLDialogElement.prototype, { showModal(this: HTMLDialogElement) { this.open = true; }, close(this: HTMLDialogElement) { this.open = false; } });
const { render, screen, within, cleanup, waitFor, fireEvent } = await import('@testing-library/preact');
const { default: userEvent } = await import('@testing-library/user-event');
const { h } = await import('preact'); const { App } = await import('../../src/app/App');
beforeEach(() => { dom.window.history.replaceState(null, '', '/cramos/'); localStorage.clear(); document.documentElement.dataset.theme = 'light'; }); afterEach(cleanup); after(() => dom.window.close());
const user = () => userEvent.setup({ document });
const go = (hash: string) => { dom.window.history.replaceState(null, '', hash); fireEvent(window, new dom.window.HashChangeEvent('hashchange')); };
async function mount(data?: Awaited<ReturnType<typeof fixture>>, fetcher?: typeof fetch) {
  data ??= await fixture(); const repository = createIndexedDbRepository(); go('#/year/1/practice/sample-practice');
  const view = render(h(App, { client: createContentClient('https://example.test/cramos/', fetcher ?? data.fetcher), repository }));
  await screen.findByRole('button', { name: 'Start practice exam' }, { timeout: 5000 }); return { data, repository, ...view };
}
async function poolReady(total = 4) { await screen.findByText(`${total} eligible ${total === 1 ? 'question' : 'questions'}`); }
function count() { return screen.getByRole('spinbutton', { name: 'Number of questions' }) as HTMLInputElement; }
async function start() { await user().click(screen.getByRole('button', { name: 'Start practice exam' })); await screen.findByRole('region', { name: 'Active practice exam' }); }
async function submit() { await user().click(screen.getByRole('button', { name: 'Submit practice exam' })); await user().click(screen.getByRole('button', { name: 'Confirm submission' })); await screen.findByRole('heading', { name: 'Practice exam complete' }); }
async function answer(question: Question) {
  if (question.type === 'single-choice') await user().click(screen.getByRole('radio', { name: 'Recall its main idea' }));
  else if (question.type === 'multi-choice') { await user().click(screen.getByRole('checkbox', { name: 'Notebook' })); await user().click(screen.getByRole('checkbox', { name: 'Calendar' })); }
  else if (question.type === 'fill-blanks') await user().type(screen.getByRole('textbox', { name: 'Return visit day' }), ' tuesday ');
  else await user().selectOptions(screen.getByRole('combobox', { name: 'Step after reading' }), 'recall-step');
}

test('practice opens only its subject pool, shows filters and default count, and starts with no duplicate questions', async () => {
  const { data, repository } = await mount(); await poolReady();
  assert.equal(count().value, '4'); assert.equal(data.requested.filter(url => url.includes('sample-bank.')).length, 1);
  for (const name of ['Topics', 'Difficulty', 'Question types', 'Tags']) assert(screen.getByRole('group', { name }));
  assert.equal(screen.queryByRole('heading', { name: 'Explanation' }), null);
  await user().click(screen.getByRole('button', { name: 'Dark mode' })); await start();
  const attempt = (await repository.load(guestOwner)).attempts[0]!.attempt;
  assert.equal(attempt.kind, 'practice-exam'); assert.equal(attempt.questions.length, 4); assert.equal(new Set(attempt.questions.map(item => item.question.id)).size, 4);
  assert.equal(document.documentElement.dataset.theme, 'dark'); repository.close();
});

test('filters intersect without silently lowering the count; zero matches block Start and smaller count needs explicit choice', async () => {
  const { repository } = await mount(); await poolReady();
  await user().click(screen.getByRole('checkbox', { name: 'Planning' })); await poolReady(2);
  assert.equal(count().value, '4'); assert((screen.getByRole('button', { name: 'Start practice exam' }) as HTMLButtonElement).disabled);
  assert(screen.getByRole('button', { name: 'Use 2 questions' }));
  await user().click(screen.getByRole('checkbox', { name: 'Single choice' })); await poolReady(0);
  assert.equal(screen.queryByRole('button', { name: 'Use 0 questions' }), null); assert((screen.getByRole('button', { name: 'Start practice exam' }) as HTMLButtonElement).disabled);
  await user().click(screen.getByRole('button', { name: 'Clear practice filters' })); await poolReady(); assert.equal(count().value, '4');
  await user().click(screen.getByRole('checkbox', { name: 'Planning' })); await user().click(screen.getByRole('button', { name: 'Use 2 questions' }));
  assert.equal(count().value, '2'); assert.equal((await repository.load(guestOwner)).attempts.length, 0);
  await start(); const attempt = (await repository.load(guestOwner)).attempts[0]!.attempt;
  assert.equal(attempt.questions.length, 2); assert(attempt.questions.every(item => item.question.topicIds.includes('sample-planning'))); repository.close();
});

test('fractional, blank and out-of-range counts block Start, and minimum count cannot be reduced to fit a smaller pool', async () => {
  const data = await fixture(), entry = data.manifest.resources.find(item => item.kind === 'practice-exam')!;
  const definition = JSON.parse(data.responses.get(entry.url)!) as PracticeExam; definition.selection.count.min = 2; data.responses.set(entry.url, JSON.stringify(definition));
  const { repository } = await mount(data); await poolReady();
  for (const value of ['', '0', '1.5', '51']) { fireEvent.input(count(), { target: { value } }); assert.equal(count().getAttribute('aria-invalid'), 'true'); assert((screen.getByRole('button', { name: 'Start practice exam' }) as HTMLButtonElement).disabled); }
  fireEvent.input(count(), { target: { value: '2' } }); await user().click(screen.getByRole('checkbox', { name: 'Single choice' })); await poolReady(1);
  assert.equal(screen.queryByRole('button', { name: 'Use 1 question' }), null); assert(screen.getByText(/requires at least 2/)); repository.close();
});

test('authored restrictions remain after clearing learner filters; tags require every selected tag and initial count adapts', async () => {
  const data = await fixture(), entry = data.manifest.resources.find(item => item.kind === 'practice-exam')!, bankEntry = data.manifest.resources.find(item => item.kind === 'question-bank')!;
  const definition = JSON.parse(data.responses.get(entry.url)!) as PracticeExam; definition.selection.filters.difficulties = ['medium'];
  const bank = JSON.parse(data.responses.get(bankEntry.url)!) as QuestionBank; bank.questions.find(item => item.type === 'multi-choice')!.tags = ['sample', 'focused'];
  data.responses.set(entry.url, JSON.stringify(definition)); data.responses.set(bankEntry.url, JSON.stringify(bank));
  const { repository } = await mount(data); await poolReady(2); assert.equal(count().value, '2'); assert.equal(screen.queryByRole('checkbox', { name: 'easy' }), null);
  await user().click(screen.getByRole('checkbox', { name: 'sample' })); await user().click(screen.getByRole('checkbox', { name: 'focused' })); await poolReady(1);
  assert.equal(count().value, '2'); await user().click(screen.getByRole('button', { name: 'Clear practice filters' })); await poolReady(2); repository.close();
});

test('all four generated question types use shared grading, hidden answers and post-submit review', async () => {
  const { repository } = await mount(); await poolReady(); await start(); const attempt = (await repository.load(guestOwner)).attempts[0]!.attempt;
  for (let index = 0; index < attempt.questions.length; index++) {
    await screen.findByRole('heading', { name: `Question ${index + 1}` }); await answer(attempt.questions[index]!.question);
    if (index === 0) await user().click(screen.getByRole('button', { name: 'Flag for review' }));
    assert.equal(screen.queryByRole('heading', { name: 'Explanation' }), null);
    if (index < attempt.questions.length - 1) await user().click(screen.getByRole('button', { name: 'Next' }));
  }
  await submit();
  const result = screen.getByRole('region', { name: 'Practice exam results' }); assert(within(result).getByRole('status').textContent?.includes('4 / 4 points'));
  assert.equal(within(result).getAllByRole('heading', { name: 'Explanation' }).length, 4);
  await user().selectOptions(within(result).getByRole('combobox', { name: 'Review questions' }), 'flagged'); assert.equal(within(result).getAllByRole('heading', { name: 'Correct answer' }).length, 1);
  await user().selectOptions(within(result).getByRole('combobox', { name: 'Review questions' }), 'missed'); assert(within(result).getByText('No questions match this review filter.')); repository.close();
});

test('exam mode resumes from a saved route after reload without bank requests or rewinding locked questions', async () => {
  const { data, repository, unmount } = await mount(); await poolReady(); fireEvent.input(count(), { target: { value: '2' } }); await user().click(screen.getByRole('checkbox', { name: /Exam mode/ })); await start();
  await user().click(screen.getByRole('button', { name: 'Commit and next' })); assert(screen.getByRole('dialog').textContent?.includes('unanswered or incomplete'));
  await user().click(screen.getByRole('button', { name: 'Lock and continue' })); await screen.findByRole('heading', { name: 'Question 2' });
  const saved = (await repository.load(guestOwner)).attempts[0]!.attempt; unmount();
  let bankRequest = false; const offline: typeof fetch = async input => { if (String(input).includes('sample-bank.')) bankRequest = true; return new Response('offline', { status: 503 }); };
  go(savedUrl(1, saved.id)); render(h(App, { client: createContentClient('https://example.test/cramos/', offline), repository }));
  await screen.findByRole('heading', { name: 'Question 2' }); assert((screen.getByRole('button', { name: /^Question 1,.*locked/ }) as HTMLButtonElement).disabled); assert(!bankRequest);
  assert(screen.getByRole('link', { name: 'Back to study apps' }).getAttribute('href')?.endsWith('/practice'));
  await submit(); const result = (await repository.load(guestOwner)).attempts[0]!.attempt; assert.equal(result.kind, 'practice-exam'); assert.deepEqual(result.questions, saved.questions); assert.equal(result.result!.earned, 0);
  assert.equal(data.requested.filter(item => item.includes('sample-bank.')).length, 1); repository.close();
});

test('practice retakes retain requested filters/count with a fresh seed and preserve previous results', async () => {
  const { repository } = await mount(); await poolReady(); await user().click(screen.getByRole('checkbox', { name: 'Single choice' })); await user().click(screen.getByRole('button', { name: 'Use 1 question' })); await start(); await submit();
  const first = (await repository.load(guestOwner)).attempts[0]!.attempt;
  go(savedUrl(1, first.id)); await screen.findByRole('heading', { name: 'Practice exam complete' }); await user().click(screen.getByRole('button', { name: 'Retake practice exam' })); await poolReady(1);
  assert.equal(count().value, '1'); assert((screen.getByRole('checkbox', { name: 'Single choice' }) as HTMLInputElement).checked);
  await start(); const records = (await repository.load(guestOwner)).attempts;
  assert.equal(records.length, 2); const second = records.find(record => record.attempt.status === 'active')!.attempt;
  assert.notEqual(second.id, first.id); assert.notEqual(second.seed, first.seed); assert.deepEqual(records.find(item => item.attempt.id === first.id)!.attempt, first); repository.close();
});

test('retaking an older result cannot bypass a newer active session, and abandoned practice history opens without fetching its definition', async () => {
  const { repository } = await mount(); await poolReady(); await start(); await submit();
  const first = (await repository.load(guestOwner)).attempts[0]!.attempt;
  await user().click(screen.getByRole('button', { name: 'Retake practice exam' })); await poolReady(); await start();
  const second = (await repository.load(guestOwner)).attempts.find(item => item.attempt.status === 'active')!.attempt;
  go(savedUrl(1, first.id)); await user().click(await screen.findByRole('button', { name: 'Retake practice exam' }));
  assert(await screen.findByRole('heading', { name: 'You have an active session' })); assert(screen.getByRole('link', { name: 'Resume active practice exam' }));
  await user().click(screen.getByRole('button', { name: 'Abandon active session' })); await user().click(screen.getByRole('button', { name: 'Abandon session' }));
  await screen.findByRole('button', { name: 'Start practice exam' }); go(savedUrl(1, second.id));
  assert(await screen.findByRole('heading', { name: 'Session abandoned' })); assert.equal(screen.queryByRole('heading', { name: 'Explanation' }), null); assert(screen.getByRole('button', { name: 'Retake practice exam' })); repository.close();
});

test('assessments and practice share one active session; resume links keep the correct practice mode', async () => {
  const { repository } = await mount(); await poolReady(); await start();
  go('#/year/1/assessment/sample-assessment'); assert(await screen.findByRole('heading', { name: 'You have an active session' }));
  await user().click(screen.getByRole('link', { name: 'Resume active practice exam' })); assert(await screen.findByRole('region', { name: 'Active practice exam' }));
  go('#/year/2/continue'); await user().click(await screen.findByRole('link', { name: 'Resume active practice exam' })); assert(await screen.findByRole('region', { name: 'Active practice exam' })); assert.equal((await repository.load(guestOwner)).attempts.length, 1); repository.close();
});

test('failed pool loading can retry, while closing during a late request prevents stale setup and creates no attempt', async () => {
  const data = await fixture(); let fail = true, wait = false, release: (() => void) | undefined;
  const fetcher: typeof fetch = async (input, init) => { if (String(input).includes('sample-bank.')) { if (fail) return new Response('unavailable', { status: 503 }); if (wait) await new Promise<void>(resolve => { release = resolve; }); } return data.fetcher(input, init); };
  const { repository, unmount } = await mount(data, fetcher); assert(await screen.findByRole('alert')); assert((screen.getByRole('button', { name: 'Start practice exam' }) as HTMLButtonElement).disabled);
  fail = false; await user().click(screen.getByRole('button', { name: 'Retry question pool' })); await poolReady(); assert.equal((await repository.load(guestOwner)).attempts.length, 0); unmount();
  wait = true; go('#/year/1/practice/sample-practice'); render(h(App, { client: createContentClient('https://example.test/cramos/', fetcher), repository }));
  await waitFor(() => assert(release)); await user().click(screen.getByRole('button', { name: 'Close Build a study routine practice exam' })); release!();
  go('#/year/1/continue'); assert(await screen.findByRole('heading', { name: 'No active study session' })); assert.equal(screen.queryByText('4 eligible questions'), null); assert.equal((await repository.load(guestOwner)).attempts.length, 0); repository.close();
});
