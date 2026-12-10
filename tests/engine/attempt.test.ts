import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture } from '../helpers/catalog';
import type { Assessment, QuestionBank, QuestionResponse } from '../../src/types/content';
import { createAttempt, responseFor, scoreAttempt, transition, type Attempt, type ResolvedQuestion } from '../../src/engine/attempt';
import { advanceClock, elapsedText, startClock } from '../../src/engine/timing';
import { selectionVersion, shuffled } from '../../src/engine/selection';
import { createStudySessions } from '../../src/features/study/session';
import { createContentClient } from '../../src/content/loader';
import { loadAssessment } from '../../src/features/study/loadAssessment';

async function sample() {
  const data = await fixture();
  const definition = JSON.parse(data.responses.get(data.manifest.resources.find(item => item.kind === 'assessment')!.url)!) as Assessment;
  const bank = JSON.parse(data.responses.get(data.manifest.resources.find(item => item.kind === 'question-bank')!.url)!) as QuestionBank;
  const questions: ResolvedQuestion[] = definition.selection.questionIds.map(id => ({ question: bank.questions.find(question => question.id === id)!, sources: bank.sources, bankId: bank.id, bankRevision: bank.revision }));
  return { data, definition, questions };
}
const clock = () => startClock({ wall: 1000, monotonic: 500 });
const make = (definition: Assessment, questions: ResolvedQuestion[], examMode = false) => createAttempt(definition, questions, { id: 'test', seed: 'stable-seed', year: 1, examMode, clock: clock() });
const act = (attempt: Attempt, action: Parameters<typeof transition>[1]) => transition(attempt, action, attempt.clock);
const answers: QuestionResponse[] = [{ type: 'single-choice', choiceId: 'recall' }, { type: 'multi-choice', choiceIds: ['notebook', 'calendar'] }, { type: 'fill-blanks', values: { 'return-day': ' tUesday ' } }, { type: 'dropdown', values: { 'next-step': 'recall-step' } }];

test('all four types score exactly, with weighted points, stable IDs and frozen source snapshots', async () => {
  const { definition, questions } = await sample(); questions[1]!.question.points = 3;
  let attempt = make(definition, questions);
  for (let index = 0; index < questions.length; index++) {
    attempt = act(attempt, { type: 'navigate', index });
    attempt = act(attempt, { type: 'answer', id: questions[index]!.question.id, response: answers[index]! });
  }
  questions[0]!.question.explanation = 'Changed after start'; definition.settings.scoring.passingPercent = 100;
  const submitted = act(attempt, { type: 'submit' });
  assert.deepEqual([submitted.result!.earned, submitted.result!.total, submitted.result!.percent, submitted.result!.passed], [6, 6, 100, true]);
  assert.equal(submitted.settings.scoring.passingPercent, 75);
  assert.notEqual(submitted.questions[0]!.question.explanation, questions[0]!.question.explanation);
  assert(Object.isFrozen(submitted.questions[0]!.question)); assert(Object.isFrozen(submitted.responses));
  for (const type of ['submit', 'abandon', 'commit-next'] as const) assert.throws(() => act(submitted, { type }), /closed/);
  assert.throws(() => act(submitted, { type: 'answer', id: questions[3]!.question.id, response: answers[3]! }), /closed/);
});

test('blank/incomplete/extra-selection responses earn zero and passing compares the unrounded percentage', async () => {
  const { definition, questions } = await sample();
  let attempt = make(definition, questions);
  attempt = act(attempt, { type: 'navigate', index: 1 });
  attempt = act(attempt, { type: 'answer', id: questions[1]!.question.id, response: { type: 'multi-choice', choiceIds: ['notebook'] } });
  const result = act(attempt, { type: 'submit' }).result!;
  assert.equal(result.earned, 0); assert.equal(result.items[1]!.complete, true);
  const three = questions.slice(0, 3); definition.selection.questionIds = three.map(item => item.question.id); definition.settings.scoring.passingPercent = 33.34;
  attempt = make(definition, three); attempt = act(attempt, { type: 'answer', id: three[0]!.question.id, response: answers[0]! });
  const scored = scoreAttempt(attempt); assert.equal(scored.percent.toFixed(1), '33.3'); assert(!scored.passed);
  definition.settings.scoring.passingPercent = 33.3; assert(scoreAttempt(makeWithResponse()).passed);
  function makeWithResponse() { return act(make(definition, three), { type: 'answer', id: three[0]!.question.id, response: answers[0]! }); }
});

test('forward-only commits lock the entire prefix; free navigation and flags preserve answers', async () => {
  const { definition, questions } = await sample(); let attempt = make(definition, questions, true);
  const original = attempt;
  attempt = act(attempt, { type: 'answer', id: questions[0]!.question.id, response: answers[0]! });
  attempt = act(attempt, { type: 'flag', id: questions[0]!.question.id });
  attempt = act(attempt, { type: 'commit-next' });
  assert.equal(attempt.committedCount, 1); assert.equal(original.currentIndex, 0); assert.equal(Object.keys(original.responses).length, 0);
  for (const index of [-1, 0, 1, 3, NaN]) assert.throws(() => act(attempt, { type: 'navigate', index }), /unavailable/);
  assert.throws(() => act(attempt, { type: 'answer', id: questions[0]!.question.id, response: answers[0]! }), /locked/);
  assert.throws(() => act(attempt, { type: 'flag', id: questions[0]!.question.id }), /unavailable/);
  assert.deepEqual(attempt.flags, [questions[0]!.question.id]);
  let free = make(definition, questions); free = act(free, { type: 'answer', id: questions[0]!.question.id, response: answers[0]! });
  free = act(free, { type: 'navigate', index: 3 }); free = act(free, { type: 'navigate', index: 0 });
  assert.deepEqual(responseFor(free, questions[0]!.question), answers[0]);
  assert.throws(() => act(free, { type: 'navigate', index: 1.5 }));
  assert.throws(() => act(free, { type: 'answer', id: questions[0]!.question.id, response: { type: 'single-choice', choiceId: 'missing' } }));
});

test('authored restrictions cannot be loosened, skipping guards work, early submit remains possible', async () => {
  const { definition, questions } = await sample(); definition.settings.navigation = 'forward-only'; definition.settings.allowSkip = false; definition.settings.allowFlag = false;
  let attempt = make(definition, questions, false); assert.equal(attempt.settings.navigation, 'forward-only');
  assert.throws(() => act(attempt, { type: 'commit-next' }), /Complete/);
  assert.throws(() => act(attempt, { type: 'flag', id: questions[0]!.question.id }));
  assert.equal(act(attempt, { type: 'submit' }).result!.earned, 0);
  definition.settings.navigation = 'free'; attempt = make(definition, questions);
  assert.throws(() => act(attempt, { type: 'navigate', index: 2 }), /Complete/);
  attempt = act(attempt, { type: 'answer', id: questions[0]!.question.id, response: answers[0]! });
  assert.throws(() => act(attempt, { type: 'navigate', index: 2 }), /Complete/);
  attempt = act(attempt, { type: 'navigate', index: 1 }); attempt = act(attempt, { type: 'navigate', index: 0 }); assert.equal(attempt.currentIndex, 0);
});

test('seeded ordering is reproducible, nonmutating and independently shuffles question choices', async () => {
  assert.equal(selectionVersion, 'fnv1a-mulberry32-fisher-yates-v1');
  const input = Array.from({ length: 20 }, (_, index) => index);
  assert.deepEqual(shuffled(input, 'known'), [3, 12, 9, 13, 1, 11, 17, 7, 0, 5, 19, 14, 15, 2, 6, 16, 4, 8, 18, 10]);
  assert.deepEqual(input, Array.from({ length: 20 }, (_, index) => index)); assert.notDeepEqual(shuffled(input, 'other'), shuffled(input, 'known'));
  const { definition, questions } = await sample(); const first = make(definition, questions), second = make(definition, questions);
  assert.deepEqual(first.questions, second.questions); assert.deepEqual(first.questions.map(item => item.question.id), definition.selection.questionIds);
  definition.settings.questionOrder = 'shuffled'; const reordered = make(definition, questions);
  assert.deepEqual(new Set(reordered.questions.map(item => item.question.id)), new Set(definition.selection.questionIds));
  for (const item of reordered.questions) assert.deepEqual(item.question, first.questions.find(original => original.question.id === item.question.id)!.question);
});

test('elapsed time includes absence, never decreases and flags divergent clocks without auto submission', async () => {
  let time = clock(); time = advanceClock(time, { wall: 61_000, monotonic: 60_500 }); assert.equal(time.elapsed, 60_000); assert(!time.uncertain);
  time = advanceClock(time, { wall: 1_000, monotonic: 61_500 }); assert.equal(time.elapsed, 61_000); assert(time.uncertain);
  time = advanceClock(time, { wall: 3_601_000, monotonic: 61_500 }); assert.equal(time.elapsed, 3_661_000); assert(time.uncertain);
  assert.equal(elapsedText(time.elapsed), '01:01:01'); assert.throws(() => advanceClock(time, { wall: NaN, monotonic: 0 }));
});

test('visit store enforces one active session, timers do not notify desktop subscribers, retakes do not mutate results', async () => {
  const { definition, questions } = await sample(); let wall = 1000; const sessions = createStudySessions(() => ({ wall, monotonic: wall })); let notifications = 0;
  const unsubscribe = sessions.subscribe(() => notifications++);
  const first = (await sessions.start(definition, questions, 1, true))!; const beforeTick = notifications;
  wall += 60_000; assert.equal(sessions.elapsed(first).elapsed, 60_000); assert.equal(notifications, beforeTick); assert.equal(sessions.active()!.status, 'active');
  await assert.rejects(() => sessions.start(definition, questions, 2, false), /active session/);
  await sessions.commit(first.id, { type: 'submit' }); const submitted = sessions.latest(definition.id)!; assert.equal(submitted.clock.elapsed, 60_000);
  const second = (await sessions.start(definition, questions, 2, false))!; assert.notEqual(second.id, submitted.id); assert.equal(submitted.status, 'submitted'); assert.equal(submitted.result!.earned, 0);
  assert.throws(() => sessions.dispatch(first.id, { type: 'submit' })); await sessions.commit(second.id, { type: 'abandon' }); assert.equal(sessions.active(), undefined); unsubscribe();
  assert.equal(createStudySessions().latest(definition.id), undefined);
});

test('assessment loading refuses missing, duplicate and invalid authored questions instead of silently trimming', async () => {
  for (const scenario of ['missing', 'duplicate', 'bad-key', 'unsafe-prompt', 'bad-source', 'bad-topic'] as const) {
    const { data, definition } = await sample(); const bankResource = data.manifest.resources.find(item => item.kind === 'question-bank')!;
    const bank = JSON.parse(data.responses.get(bankResource.url)!) as QuestionBank;
    if (scenario === 'missing') bank.questions.pop();
    if (scenario === 'duplicate') bank.questions.push(bank.questions[0]!);
    if (scenario === 'bad-key' && bank.questions[0]!.type === 'single-choice') bank.questions[0]!.correctChoiceId = 'unknown';
    if (scenario === 'unsafe-prompt') bank.questions[0]!.prompt = '<script>alert(1)</script>';
    if (scenario === 'bad-source') bank.questions[0]!.sourceIds = ['unknown'];
    if (scenario === 'bad-topic') bank.questions[0]!.topicIds = ['unknown'];
    data.responses.set(bankResource.url, JSON.stringify(bank));
    await assert.rejects(() => loadAssessment(createContentClient('https://example.test/cramos/', data.fetcher), data.manifest, data.manifest.resources.find(item => item.kind === 'assessment')!, definition, new AbortController().signal), scenario);
  }
  const { definition, questions } = await sample(); assert.throws(() => make(definition, questions.slice(0, 3)), /full authored/);
  questions[0]!.question.points = Number.MAX_SAFE_INTEGER; assert.throws(() => make(definition, questions), /total points/);
});
