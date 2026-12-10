import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { createIndexedDbRepository } from '../../src/persistence/indexedDb';
import { guestOwner, validateRecord, type AttemptV1 } from '../../src/persistence/records';
import { restoreBackup } from '../../src/persistence/recovery';
import { createStudySessions } from '../../src/features/study/session';
import { createReviewerSessions } from '../../src/features/reviewers/session';
import { transition } from '../../src/engine/attempt';
import { fixture } from '../helpers/catalog';
import { createContentClient } from '../../src/content/loader';
import { loadAssessment } from '../../src/features/study/loadAssessment';

async function setup() {
  const data = await fixture(), client = createContentClient('https://example.test/cramos/', data.fetcher), signal = new AbortController().signal;
  const resource = data.manifest.resources.find(item => item.kind === 'assessment')!, definition = await client.document(resource, signal);
  if (definition.kind !== 'assessment') throw Error('Invalid fixture');
  const questions = await loadAssessment(client, data.manifest, resource, definition, signal);
  const factory = new IDBFactory(), name = crypto.randomUUID();
  const repository = createIndexedDbRepository(factory, name);
  let sample = { wall: 10_000, monotonic: 1000 };
  const now = () => ({ ...sample });
  const sessions = createStudySessions(now, repository); await sessions.initialize();
  return { data, definition, questions, factory, name, repository, sessions, now, time: (wall: number, monotonic: number) => { sample = { wall, monotonic }; } };
}
const answer = { type: 'single-choice' as const, choiceId: 'recall' };
const firstQuestion = 'sample-q-recall';
async function rawPut(factory: IDBFactory, name: string, value: unknown, storeName = 'attempts') {
  const db = await new Promise<IDBDatabase>((resolve, reject) => { const opening = factory.open(name); opening.onsuccess = () => resolve(opening.result); opening.onerror = () => reject(opening.error); });
  await new Promise<void>((resolve, reject) => { const tx = db.transaction(storeName, 'readwrite'); tx.objectStore(storeName).put(value); tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error); }); db.close();
}

test('reload restores the exact snapshot, order, flags, forward locks and elapsed absence; submitted history is immutable', async () => {
  const value = await setup(), { sessions, definition, questions } = value;
  const started = (await sessions.start(definition, questions, 2, true))!;
  sessions.dispatch(started.id, { type: 'answer', id: firstQuestion, response: answer }); sessions.dispatch(started.id, { type: 'flag', id: firstQuestion });
  assert(await sessions.commit(started.id, { type: 'commit-next' }));
  const original = sessions.active()!; value.time(70_000, 10);
  const restored = createStudySessions(value.now, value.repository); await restored.initialize();
  const active = restored.active()!;
  assert.equal(active.id, original.id); assert.equal(active.year, 2); assert.equal(active.currentIndex, 1); assert.equal(active.committedCount, 1);
  assert.deepEqual(active.questions, original.questions); assert.deepEqual(active.responses, original.responses); assert.deepEqual(active.flags, [firstQuestion]);
  assert.equal(restored.elapsed(active).elapsed, 60_000); assert(!restored.elapsed(active).uncertain);
  assert(!await restored.commit(active.id, { type: 'navigate', index: 0 }));
  await restored.retry(); // Invalid transition is visible but never alters the saved prefix.
  questions[0]!.question.explanation = 'New source text'; definition.settings.scoring.passingPercent = 1;
  assert(await restored.commit(active.id, { type: 'submit' }));
  const result = restored.find(active.id)!; assert.equal(result.result!.earned, 1); assert.equal(result.result!.passed, false); assert.equal(result.clock.elapsed, 60_000);
  assert(!await restored.commit(active.id, { type: 'submit' }));
  const reopened = createStudySessions(value.now, value.repository); await reopened.initialize();
  assert.deepEqual(reopened.find(active.id), result); assert.equal(reopened.active(), undefined); assert(Object.isFrozen(reopened.find(active.id)!.result));
  sessions.dispose(); restored.dispose(); reopened.dispose();
});

test('actual IndexedDB quota abort leaves forward commit and final submission unapplied until a successful retry', async () => {
  const { sessions, repository, definition, questions } = await setup(); const attempt = (await sessions.start(definition, questions, 1, true))!;
  sessions.dispatch(attempt.id, { type: 'answer', id: firstQuestion, response: answer }); assert(await sessions.flush());
  let fail = true; const original = IDBObjectStore.prototype.put;
  const put = mock.method(IDBObjectStore.prototype, 'put', function(this: IDBObjectStore, ...args: Parameters<IDBObjectStore['put']>) { if (fail && this.name === 'attempts') throw new DOMException('Storage full', 'QuotaExceededError'); return original.apply(this, args); });
  try {
    assert(!await sessions.commit(attempt.id, { type: 'commit-next' })); assert.equal(sessions.active()!.currentIndex, 0); assert.equal(sessions.status().state, 'error');
    assert.equal((await repository.load(guestOwner)).attempts[0]!.attempt.committedCount, 0);
    fail = false; await sessions.retry(); assert(await sessions.commit(attempt.id, { type: 'commit-next' })); fail = true;
    assert(!await sessions.commit(attempt.id, { type: 'submit' })); assert.equal(sessions.active()!.status, 'active'); assert.equal(sessions.active()!.result, undefined);
    assert.equal((await repository.load(guestOwner)).attempts[0]!.attempt.status, 'active');
    fail = false; await sessions.retry(); assert(await sessions.commit(attempt.id, { type: 'submit' })); assert.equal((await repository.load(guestOwner)).attempts[0]!.attempt.status, 'submitted');
  } finally { put.mock.restore(); sessions.dispose(); }
});

test('stale tabs cannot overwrite newer revisions or create another active attempt in the same namespace', async () => {
  const value = await setup(), { sessions, definition, questions, repository } = value;
  const attempt = (await sessions.start(definition, questions, 1, false))!;
  const stale = createStudySessions(value.now, repository); await stale.initialize();
  sessions.dispatch(attempt.id, { type: 'answer', id: firstQuestion, response: answer }); assert(await sessions.flush());
  stale.dispatch(attempt.id, { type: 'answer', id: firstQuestion, response: { type: 'single-choice', choiceId: 'discard' } }); assert(!await stale.flush());
  assert.equal(stale.status().state, 'error'); assert.match(stale.status().message, /newer saved version/);
  assert.deepEqual((await repository.load(guestOwner)).attempts[0]!.attempt.responses[firstQuestion], answer);
  const record = structuredClone((await repository.load(guestOwner)).attempts[0]!) as AttemptV1; record.attempt.id = crypto.randomUUID(); record.recordRevision = 1;
  await assert.rejects(() => repository.save(record, 0), /Another study session is active/);
  assert.equal((await repository.load(guestOwner)).attempts.length, 1); sessions.dispose(); stale.dispose();
});

test('owner boundaries apply to read, writes, active rules, recovery import and quarantine deletion', async () => {
  const value = await setup(); const attempt = (await value.sessions.start(value.definition, value.questions, 1, false))!;
  const account = createStudySessions(value.now, value.repository, 'account:other'); await account.initialize(); assert.equal(account.active(), undefined);
  const own = await account.start(value.definition, value.questions, 3, false); assert(own); assert.notEqual(own.id, attempt.id);
  await assert.rejects(() => account.restore(value.sessions.backup()), /owner/);
  assert.equal((await value.repository.load(guestOwner)).attempts.length, 1); assert.equal((await value.repository.load('account:other')).attempts.length, 1);
  value.sessions.dispose(); account.dispose();
});

test('corrupt and future records move atomically to quarantine while valid history stays available', async () => {
  const value = await setup(); const attempt = (await value.sessions.start(value.definition, value.questions, 1, false))!;
  assert(await value.sessions.commit(attempt.id, { type: 'submit' }));
  const good = (await value.repository.load(guestOwner)).attempts[0]!;
  const bad = structuredClone(good); bad.attempt.id = crypto.randomUUID(); bad.attempt.result!.earned = 999;
  const future = structuredClone(good) as unknown as { attempt: { id: string }; storageVersion: number }; future.attempt.id = crypto.randomUUID(); future.storageVersion = 2;
  await rawPut(value.factory, value.name, bad); await rawPut(value.factory, value.name, future);
  const loaded = await value.repository.load(guestOwner); assert.equal(loaded.attempts.length, 1); assert.equal(loaded.quarantine.length, 2);
  assert(loaded.quarantine.some(item => JSON.stringify(item.raw) === JSON.stringify(future)));
  assert.equal((await value.repository.load(guestOwner)).quarantine.length, 2);
  await value.repository.removeQuarantined('account:other', loaded.quarantine[0]!.key); assert.equal((await value.repository.load(guestOwner)).quarantine.length, 2);
  await value.repository.removeQuarantined(guestOwner, loaded.quarantine[0]!.key); assert.equal((await value.repository.load(guestOwner)).attempts[0]!.attempt.id, good.attempt.id);
  assert.equal((await value.repository.load(guestOwner)).quarantine.length, 1); value.sessions.dispose();
});

test('recovery import migrates legacy visit exports without changing locks and rejects partial/conflicting restores', async () => {
  const value = await setup(), started = (await value.sessions.start(value.definition, value.questions, 1, true))!;
  assert(await value.sessions.commit(started.id, { type: 'commit-next' }));
  const snapshot = value.sessions.active()!;
  const destination = createIndexedDbRepository(new IDBFactory(), crypto.randomUUID());
  await restoreBackup(destination, guestOwner, { format: 'cramos-visit-export', version: 1, attempt: snapshot });
  const migrated = (await destination.load(guestOwner)).attempts[0]!; assert.deepEqual(migrated.attempt, snapshot);
  await restoreBackup(destination, guestOwner, { format: 'cramos-visit-export', version: 1, attempt: snapshot }); assert.equal((await destination.load(guestOwner)).attempts.length, 1);
  const conflict = structuredClone(snapshot); conflict.currentIndex = 0; conflict.committedCount = 0;
  await assert.rejects(() => restoreBackup(destination, guestOwner, { format: 'cramos-visit-export', version: 1, attempt: conflict }), /different saved copy/);
  await assert.rejects(() => restoreBackup(destination, guestOwner, '{"format":"bad","format":"cramos-recovery"}'), /duplicate/);
  await assert.rejects(() => restoreBackup(destination, guestOwner, { ...value.sessions.backup(), storageVersion: 9 }), /Unsupported/);
  assert.deepEqual((await destination.load(guestOwner)).attempts[0]!.attempt, snapshot);
  value.sessions.dispose(); destination.close();
});

test('response, key, lock and engine corruption is rejected rather than resumed or rescored', async () => {
  const value = await setup(), attempt = (await value.sessions.start(value.definition, value.questions, 1, true))!;
  const record = (await value.repository.load(guestOwner)).attempts[0]!;
  for (const mutate of [
    (copy: AttemptV1) => { copy.attempt.currentIndex = 300; },
    (copy: AttemptV1) => { copy.attempt.responses['unknown'] = answer; },
    (copy: AttemptV1) => { copy.attempt.committedCount = 1; },
    (copy: AttemptV1) => { Object.assign(copy.attempt, { engineVersion: '99' }); },
    (copy: AttemptV1) => { copy.attempt.questions[0]!.question.prompt = '<script>bad</script>'; },
    (copy: AttemptV1) => { copy.attempt.questions[0]!.question.sourceIds = ['unknown']; },
  ]) { const copy = structuredClone(record); mutate(copy); await assert.rejects(() => validateRecord(copy, guestOwner)); }
  assert.equal(value.sessions.active()!.id, attempt.id); value.sessions.dispose();
});

test('reviewer section, pixel position and explicit read mark survive reload while self-checks stay visit-local', async () => {
  const value = await setup(), reader = createReviewerSessions(value.sessions);
  reader.write({ reviewerId: 'sample-reviewer', revision: 2, sectionId: 'return-visit', scrollOffset: 432, read: true, openChecks: ['return-visit'], checks: {} });
  assert(await value.sessions.flush());
  const reloaded = createStudySessions(value.now, value.repository); await reloaded.initialize(); const restored = createReviewerSessions(reloaded).read('sample-reviewer', 2);
  assert.equal(restored.sectionId, 'return-visit'); assert.equal(restored.scrollOffset, 432); assert(restored.read); assert.deepEqual(restored.openChecks, []);
  assert.equal(createReviewerSessions(reloaded).read('sample-reviewer', 3).read, false);
  value.sessions.dispose(); reloaded.dispose();
});

test('blocked storage requires acknowledgement; memory continuation exports recoverable current answers without overwriting disk', async () => {
  const value = await setup(); const blocked = createIndexedDbRepository(undefined);
  // Explicit factory that throws represents privacy/security blocking, not missing test APIs.
  const denied = createStudySessions(value.now, { ...blocked, load: async () => { throw new DOMException('Blocked', 'SecurityError'); } });
  await denied.initialize(); assert.equal(denied.status().state, 'error'); assert.equal(await denied.start(value.definition, value.questions, 1, false), undefined);
  denied.useMemory(); const started = (await denied.start(value.definition, value.questions, 1, false))!;
  denied.dispatch(started.id, { type: 'answer', id: firstQuestion, response: answer }); assert.equal(denied.status().state, 'memory');
  const fresh = createIndexedDbRepository(new IDBFactory(), crypto.randomUUID()); await restoreBackup(fresh, guestOwner, denied.backup());
  assert.deepEqual((await fresh.load(guestOwner)).attempts[0]!.attempt.responses[firstQuestion], answer);
  denied.dispose(); value.sessions.dispose(); fresh.close();
});

test('failed quarantine migration retains the original; unknown database versions are never upgraded destructively', async () => {
  const value = await setup(), started = (await value.sessions.start(value.definition, value.questions, 1, false))!;
  const bad = structuredClone((await value.repository.load(guestOwner)).attempts[0]!); Object.assign(bad, { storageVersion: 9 }); await rawPut(value.factory, value.name, bad);
  const original = IDBObjectStore.prototype.put;
  const put = mock.method(IDBObjectStore.prototype, 'put', function(this: IDBObjectStore, ...args: Parameters<IDBObjectStore['put']>) { if (this.name === 'quarantine') throw new DOMException('Full', 'QuotaExceededError'); return original.apply(this, args); });
  try { await assert.rejects(() => value.repository.load(guestOwner)); } finally { put.mock.restore(); }
  const recovered = await value.repository.load(guestOwner); assert.equal(recovered.quarantine.length, 1); assert.equal((recovered.quarantine[0]!.raw as AttemptV1).attempt.id, started.id);
  value.repository.close();
  const upgraded = await new Promise<IDBDatabase>((resolve, reject) => { const opening = value.factory.open(value.name, 2); opening.onsuccess = () => resolve(opening.result); opening.onerror = () => reject(opening.error); }); upgraded.close();
  const olderApp = createIndexedDbRepository(value.factory, value.name); await assert.rejects(() => olderApp.load(guestOwner), { name: 'VersionError' });
  const raw = await new Promise<IDBDatabase>(resolve => { const opening = value.factory.open(value.name); opening.onsuccess = () => resolve(opening.result); }); assert.equal(raw.version, 2); assert(raw.objectStoreNames.contains('quarantine')); raw.close(); value.sessions.dispose();
});

test('drafts typed during an in-flight save are flushed before navigation, and clock uncertainty survives checkpoints', async () => {
  const value = await setup(); let release: (() => void) | undefined, delay = false;
  const wrapper = { ...value.repository, save: async (...args: Parameters<typeof value.repository.save>) => { if (delay) { delay = false; await new Promise<void>(resolve => { release = resolve; }); } return value.repository.save(...args); } };
  const sessions = createStudySessions(value.now, wrapper); await sessions.initialize(); const attempt = (await sessions.start(value.definition, value.questions, 1, false))!;
  assert(await sessions.commit(attempt.id, { type: 'navigate', index: 2 })); const id = 'sample-q-day';
  delay = true; sessions.dispatch(attempt.id, { type: 'answer', id, response: { type: 'fill-blanks', values: { 'return-day': 'T' } } }); const pending = sessions.flush();
  await new Promise<void>(resolve => setImmediate(resolve));
  sessions.dispatch(attempt.id, { type: 'answer', id, response: { type: 'fill-blanks', values: { 'return-day': 'Tuesday' } } }); release!(); assert(await pending);
  assert.deepEqual((await value.repository.load(guestOwner)).attempts[0]!.attempt.responses[id], { type: 'fill-blanks', values: { 'return-day': 'Tuesday' } });
  value.time(1000, 2000); assert(sessions.elapsed(sessions.active()!).uncertain); assert(await sessions.checkpoint());
  const restored = createStudySessions(value.now, value.repository); await restored.initialize(); assert(restored.elapsed(restored.active()!).uncertain); assert.equal(restored.elapsed(restored.active()!).elapsed, 1000);
  sessions.dispose(); restored.dispose(); value.sessions.dispose();
});

test('a recovery transaction rolls back every new record on active conflict and preserves isolated archives on round trips', async () => {
  const value = await setup(), attempt = (await value.sessions.start(value.definition, value.questions, 1, false))!;
  const original = (await value.repository.load(guestOwner)).attempts[0]!;
  const closed = structuredClone(original); closed.attempt = transition({ ...attempt, id: crypto.randomUUID() }, { type: 'submit' }, attempt.clock); closed.recordRevision = 1;
  const another = structuredClone(original); another.attempt.id = crypto.randomUUID(); another.recordRevision = 1;
  await assert.rejects(() => value.repository.restore([closed, another], [], guestOwner), /another active session/);
  assert.equal((await value.repository.load(guestOwner)).attempts.length, 1);
  const archive = { ownerKey: guestOwner, key: crypto.randomUUID(), reason: 'Unknown future record', raw: { storageVersion: 999, retained: 'original bytes' } };
  const target = createIndexedDbRepository(new IDBFactory(), crypto.randomUUID());
  await restoreBackup(target, guestOwner, { format: 'cramos-recovery', storageVersion: 1, ownerKey: guestOwner, attempts: [], reading: [], quarantine: [archive] });
  assert.deepEqual((await target.load(guestOwner)).quarantine, [archive]);
  await restoreBackup(target, guestOwner, { format: 'cramos-recovery', storageVersion: 1, ownerKey: guestOwner, attempts: [], reading: [], quarantine: [archive] });
  assert.equal((await target.load(guestOwner)).quarantine.length, 1); value.sessions.dispose(); target.close();
});
