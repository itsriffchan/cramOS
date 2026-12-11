import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IDBFactory } from 'fake-indexeddb';
import { practiceFixture } from '../helpers/practice';
import { emptyFilters, eligibleQuestions, generatePractice, matchesFilters, validPracticeSnapshot } from '../../src/engine/practice';
import { createAttempt, type ResolvedQuestion } from '../../src/engine/attempt';
import { startClock } from '../../src/engine/timing';
import { createIndexedDbRepository } from '../../src/persistence/indexedDb';
import { guestOwner, validateRecord, type AttemptV1 } from '../../src/persistence/records';
import { createStudySessions } from '../../src/features/study/session';
import { createContentClient } from '../../src/content/loader';
import { loadPractice } from '../../src/features/study/loadPractice';
import type { Assessment, QuestionBank } from '../../src/types/content';

const options = () => ({ id: crypto.randomUUID(), seed: 'practice-regression', year: 1 as const, examMode: false, clock: startClock({ wall: 1000, monotonic: 100 }) });

test('large bank validation yields for cancellation and still rejects invalid late candidates', async () => {
  const { data, definition, pool } = await practiceFixture();
  const resource = data.manifest.resources.find(item => item.kind === 'question-bank')!;
  const bank = JSON.parse(data.responses.get(resource.url)!) as QuestionBank;
  bank.questions = Array.from({ length: 1000 }, (_, index) => ({ ...structuredClone(pool[0]!.question), id: `large-q-${index}` }));
  // Resolve immediately so cancellation can only be serviced by semantic
  // validation yielding, rather than an earlier parser/network await.
  const client = { ...createContentClient('https://example.test/cramos/', data.fetcher), document: async () => structuredClone(bank) };
  const controller = new AbortController();
  const pending = loadPractice(client, data.manifest, definition, controller.signal);
  const abort = setTimeout(() => controller.abort(), 0);
  try { await assert.rejects(() => pending, error => error instanceof Error && error.name === 'AbortError'); }
  finally { clearTimeout(abort); }
  bank.questions[999]!.topicIds = ['unavailable-topic'];
  await assert.rejects(() => loadPractice(client, data.manifest, definition, new AbortController().signal), /invalid questions or references/);
});
test('practice filters use OR within topics/types/difficulty, AND across dimensions and every selected tag', async () => {
  const { pool } = await practiceFixture(), any = emptyFilters();
  const learner = { ...any, topicIds: ['sample-planning'], difficulties: ['easy' as const], tags: ['sample'] };
  assert.deepEqual(eligibleQuestions(pool, any, learner).map(item => item.question.id), ['sample-q-day']);
  assert.equal(eligibleQuestions(pool, { ...any, difficulties: ['medium'] }, { ...any, difficulties: ['easy'] }).length, 0);
  assert.equal(eligibleQuestions(pool, any, { ...any, questionTypes: ['single-choice', 'multi-choice'] }).length, 2);
  assert.equal(eligibleQuestions(pool, any, { ...any, topicIds: ['sample-planning', 'sample-recall'] }).length, 4);
  const question = structuredClone(pool[0]!.question); question.tags = ['sample', 'extra'];
  assert(matchesFilters(question, { ...any, tags: ['sample', 'extra'] })); assert(!matchesFilters(question, { ...any, tags: ['sample', 'missing'] }));
});

test('seeded sampling is canonical across bank traversal order, without replacement or input mutation at 1,000 questions', async () => {
  const { definition, pool } = await practiceFixture();
  const large: ResolvedQuestion[] = Array.from({ length: 1000 }, (_, index) => ({ ...structuredClone(pool[0]!), question: { ...structuredClone(pool[0]!.question), id: `generated-q-${index.toString().padStart(4, '0')}` } }));
  const before = JSON.stringify(large), request = { count: 50, filters: emptyFilters() };
  const first = generatePractice(definition, large, request, 'stable'), reversed = generatePractice(definition, [...large].reverse(), request, 'stable');
  assert.deepEqual(first, reversed); assert.equal(new Set(first.selected.map(item => item.question.id)).size, 50); assert.equal(JSON.stringify(large), before);
  assert.notDeepEqual(first.selected.map(item => item.question.id), generatePractice(definition, large, request, 'new-seed').selected.map(item => item.question.id));
  assert.deepEqual(first.practice.eligibleIds, [...first.practice.eligibleIds].sort());
});

test('invalid and insufficient requested counts are rejected, identical candidates deduplicate and conflicting IDs block generation', async () => {
  const { definition, pool } = await practiceFixture();
  for (const count of [0, -1, 1.5, NaN, Infinity, 51, 5]) assert.throws(() => generatePractice(definition, pool, { count, filters: emptyFilters() }, 'seed'));
  assert.equal(generatePractice(definition, [...pool, structuredClone(pool[0]!)], { count: 4, filters: emptyFilters() }, 'seed').selected.length, 4);
  const different = structuredClone(pool[0]!); different.question.points++;
  assert.throws(() => generatePractice(definition, [...pool, different], { count: 1, filters: emptyFilters() }, 'seed'), /conflict/);
  definition.selection.count = { min: 2, default: 2, max: 10 };
  assert.throws(() => generatePractice(definition, pool, { count: 1, filters: emptyFilters() }, 'seed'), /from 2 to 10/);
  assert.throws(() => generatePractice(definition, pool, { count: 2, filters: { ...emptyFilters(), questionTypes: ['dropdown'] } }, 'seed'), /Only 1/);
  definition.settings.questionOrder = 'authored'; assert.throws(() => generatePractice(definition, pool, { count: 2, filters: emptyFilters() }, 'seed'), /invalid count, order/);
});

test('practice snapshots preserve generation context and choice IDs while using the shared engine', async () => {
  const { definition, pool } = await practiceFixture();
  const attempt = createAttempt(definition, pool, { ...options(), examMode: true, practice: { count: 3, filters: emptyFilters() } });
  assert.equal(attempt.kind, 'practice-exam'); assert.equal(attempt.settings.navigation, 'forward-only'); assert.equal(attempt.questions.length, 3); assert(validPracticeSnapshot(attempt));
  assert.deepEqual(attempt.practice!.banks, [{ id: 'sample-bank', revision: 1 }]); assert(Object.isFrozen(attempt.practice!.filters));
  assert.equal(attempt.practice!.eligibleIds.length, 4);
  assert.throws(() => createAttempt(definition, pool, options()), /Choose practice filters/);
});

test('runtime pool loading blocks invalid questions even when learner filters would exclude them', async () => {
  for (const scenario of ['key', 'duplicate', 'source', 'topic', 'markdown', 'author-filter', 'empty-authored', 'missing-bank', 'wrong-subject'] as const) {
    const { data, definition } = await practiceFixture(), bankResource = data.manifest.resources.find(item => item.kind === 'question-bank')!;
    const bank = JSON.parse(data.responses.get(bankResource.url)!) as QuestionBank;
    if (scenario === 'key' && bank.questions[0]!.type === 'single-choice') bank.questions[0]!.correctChoiceId = 'unknown';
    if (scenario === 'duplicate') bank.questions.push(bank.questions[0]!);
    if (scenario === 'source') bank.questions[0]!.sourceIds = ['unknown'];
    if (scenario === 'topic') bank.questions[0]!.topicIds = ['unknown'];
    if (scenario === 'markdown') bank.questions[0]!.prompt = '<script>bad</script>';
    if (scenario === 'author-filter') definition.selection.filters.tags = ['missing'];
    if (scenario === 'empty-authored') { definition.selection.filters.topicIds = ['sample-planning']; definition.selection.filters.questionTypes = ['single-choice']; }
    if (scenario === 'missing-bank') definition.selection.bankIds = ['missing'];
    if (scenario === 'wrong-subject') bankResource.subjectId = 'other-subject';
    data.responses.set(bankResource.url, JSON.stringify(bank));
    await assert.rejects(() => loadPractice(createContentClient('https://example.test/cramos/', data.fetcher), data.manifest, definition, new AbortController().signal), scenario);
  }
});

test('practice saves reject count/filter/order/bank corruption; legacy assessment records remain valid and unchanged', async () => {
  const { data, definition, pool } = await practiceFixture();
  const attempt = createAttempt(definition, pool, { ...options(), practice: { count: 3, filters: emptyFilters() } });
  const record: AttemptV1 = { storageVersion: 1, contentFormatVersion: '1.0.0', ownerKey: guestOwner, recordRevision: 1, updatedAt: 1000, attempt };
  assert.deepEqual((await validateRecord(record, guestOwner)).attempt, attempt);
  for (const change of [
    (copy: AttemptV1) => { copy.attempt.practice!.requestedCount = 2; },
    (copy: AttemptV1) => { copy.attempt.practice!.filters.tags = ['missing']; },
    (copy: AttemptV1) => { copy.attempt.questions.reverse(); },
    (copy: AttemptV1) => { copy.attempt.practice!.banks[0]!.revision++; },
    (copy: AttemptV1) => { copy.attempt.practice!.eligibleIds.push(copy.attempt.practice!.eligibleIds[0]!); },
    (copy: AttemptV1) => { delete copy.attempt.kind; },
  ]) { const copy = structuredClone(record); change(copy); await assert.rejects(() => validateRecord(copy, guestOwner)); }
  const resource = data.manifest.resources.find(item => item.kind === 'assessment')!;
  const fixed = JSON.parse(data.responses.get(resource.url)!) as Assessment;
  const legacy = structuredClone(createAttempt(fixed, fixed.selection.questionIds.map(id => pool.find(item => item.question.id === id)!), options())); delete legacy.kind;
  const old = await validateRecord({ ...record, attempt: legacy }, guestOwner); assert(!Object.hasOwn(old.attempt, 'kind')); assert.deepEqual(old.attempt, legacy);
});

test('generated sessions resume and export/import unchanged, share the active limit with assessments and keep retake history', async () => {
  const { data, definition, pool } = await practiceFixture(), repository = createIndexedDbRepository(new IDBFactory(), crypto.randomUUID());
  const now = () => ({ wall: 1000, monotonic: 100 }); const sessions = createStudySessions(now, repository); await sessions.initialize();
  const first = (await sessions.start(definition, pool, 2, true, { count: 2, filters: emptyFilters() }))!;
  sessions.dispatch(first.id, { type: 'flag', id: first.questions[0]!.question.id }); assert(await sessions.commit(first.id, { type: 'commit-next' }));
  const fixedEntry = data.manifest.resources.find(item => item.kind === 'assessment')!, fixed = JSON.parse(data.responses.get(fixedEntry.url)!) as Assessment;
  await assert.rejects(() => sessions.start(fixed, pool, 1, false), /active session/);
  const reloaded = createStudySessions(now, repository); await reloaded.initialize(); assert.deepEqual(reloaded.active()!.questions, sessions.active()!.questions); assert.equal(reloaded.active()!.committedCount, 1); assert(!await reloaded.commit(first.id, { type: 'navigate', index: 0 })); await reloaded.retry();
  const persisted = structuredClone((await repository.load(guestOwner)).attempts[0]!); persisted.recordRevision++; persisted.attempt.practice!.authoredFilters.tags = [];
  await validateRecord(persisted, guestOwner); // Still a valid selection, but immutable once started.
  await assert.rejects(() => repository.save(persisted, persisted.recordRevision - 1), /snapshot cannot change/);
  const recovery = createStudySessions(now, createIndexedDbRepository(new IDBFactory(), crypto.randomUUID())); await recovery.initialize(); await recovery.restore(sessions.backup()); assert.deepEqual(recovery.active(), sessions.active());
  assert(await reloaded.commit(first.id, { type: 'submit' }));
  const result = reloaded.find(first.id)!;
  const second = (await reloaded.start(definition, pool, 2, false, { count: 2, filters: emptyFilters() }))!;
  assert.notEqual(second.id, first.id); assert.notEqual(second.seed, first.seed); assert.deepEqual(reloaded.find(first.id), result); assert.equal(reloaded.history().length, 2);
  assert.equal(result.result!.earned, 0); sessions.dispose(); reloaded.dispose(); recovery.dispose();
});
