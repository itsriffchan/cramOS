import { useEffect, useState } from 'preact/hooks';
import { createAttempt, transition, type Attempt, type AttemptAction, type ResolvedQuestion } from '../../engine/attempt';
import { advanceClock, startClock, type ClockSample, type ElapsedClock } from '../../engine/timing';
import type { Assessment, PracticeExam, YearLevel } from '../../types/content';
import type { PracticeRequest } from '../../engine/practice';
import type { ProgressRepository } from '../../persistence/repository';
import { freezeRecord, guestOwner, type AttemptV1, type Quarantined, type ReadProgress } from '../../persistence/records';

const clockNow = (): ClockSample => ({ wall: Date.now(), monotonic: performance.now() });
export type SaveState = 'loading' | 'ready' | 'saving' | 'saved' | 'error' | 'memory';
/** Optimistic answer drafts; guarded navigation/commit/submit publish only after durable completion. */
export function createStudySessions(now: () => ClockSample = clockNow, repository?: ProgressRepository, owner = guestOwner) {
  const records = new Map<string, AttemptV1>(), drafts = new Map<string, Attempt>(), clocks = new Map<string, ElapsedClock>();
  const reading = new Map<string, ReadProgress>(), dirtyReads = new Map<string, ReadProgress>();
  const listeners = new Set<() => void>();
  const retakes = new Set<string>();
  let active: Attempt | undefined, version = 0, loaded = !repository, memory = !repository, busy = false;
  let state: SaveState = repository ? 'loading' : 'memory', message = '', quarantine: Quarantined[] = [];
  let initialize: Promise<void> | undefined, working: Promise<boolean> | undefined, timer: ReturnType<typeof setTimeout> | undefined;
  const emit = () => { version++; listeners.forEach(listener => listener()); };
  const failure = (error: unknown) => { state = 'error'; message = error instanceof Error ? error.message : 'Browser storage could not save progress.'; emit(); };
  const install = (attempt: Attempt) => { drafts.set(attempt.id, attempt); if (attempt.status === 'active') active = attempt; else if (active?.id === attempt.id) active = undefined; };
  const elapsed = (attempt: Attempt) => {
    if (attempt.status !== 'active') return attempt.clock;
    const clock = advanceClock(clocks.get(attempt.id) ?? attempt.clock, now()); clocks.set(attempt.id, clock); return clock;
  };
  const envelope = (attempt: Attempt): AttemptV1 => ({ storageVersion: 1, contentFormatVersion: '1.0.0', ownerKey: owner, recordRevision: (records.get(attempt.id)?.recordRevision ?? 0) + 1, updatedAt: now().wall, attempt });
  const write = async (attempt: Attempt) => {
    if (memory) return;
    const record = envelope(attempt); await repository!.save(record, record.recordRevision - 1); records.set(attempt.id, freezeRecord(record));
  };
  const flush = (): Promise<boolean> => {
    if (timer) { clearTimeout(timer); timer = undefined; }
    if (working) return working;
    if (!loaded || state === 'error') return Promise.resolve(false);
    if (memory) return Promise.resolve(true);
    if (![...drafts.values()].some(attempt => attempt !== records.get(attempt.id)?.attempt) && !dirtyReads.size) return Promise.resolve(true);
    const task = (async () => {
      state = 'saving'; emit();
      try {
        for (;;) {
          const dirty = [...drafts.values()].find(attempt => attempt !== records.get(attempt.id)?.attempt);
          if (!dirty) break;
          const snapshot = dirty.status === 'active' ? freezeRecord({ ...dirty, clock: elapsed(dirty) }) : dirty;
          await write(snapshot);
          if (drafts.get(dirty.id) === dirty) install(snapshot);
        }
        while (dirtyReads.size) { const [key, progress] = dirtyReads.entries().next().value!; await repository!.saveRead(progress); if (dirtyReads.get(key) === progress) dirtyReads.delete(key); }
        state = 'saved'; message = ''; emit(); return true;
      } catch (error) { failure(error); return false; }
    })();
    working = task;
    void task.then(() => { if (working === task) working = undefined; });
    return task;
  };
  const schedule = (delay: number) => { if (memory) return; if (timer) clearTimeout(timer); state = 'saving'; timer = setTimeout(() => { timer = undefined; void flush(); }, delay); emit(); };
  const load = (): Promise<void> => initialize ??= (async () => {
    if (memory) return;
    state = 'loading'; emit();
    try {
      const value = await repository!.load(owner), sample = now();
      records.clear(); drafts.clear(); clocks.clear(); active = undefined;
      for (const record of value.attempts.sort((a, b) => a.updatedAt - b.updatedAt)) {
        records.set(record.attempt.id, record); install(record.attempt);
        if (record.attempt.status === 'active') {
          const saved = record.attempt.clock, delta = sample.wall - saved.last.wall;
          clocks.set(record.attempt.id, { elapsed: saved.elapsed + Math.max(0, delta), last: sample, uncertain: saved.uncertain || delta < 0 });
        }
      }
      reading.clear(); value.reading.forEach(progress => reading.set(`${progress.reviewerId}@${progress.revision}`, progress));
      quarantine = value.quarantine; loaded = true; state = 'ready'; message = ''; emit();
    } catch (error) { failure(error); }
    finally { initialize = undefined; }
  })();
  const canEdit = () => loaded && !busy && state !== 'error' && state !== 'loading';
  return {
    version: () => version,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    status: () => ({ state, message, busy, loaded, quarantine }),
    initialize: load, flush,
    checkpoint() { if (active && !memory && canEdit()) install(freezeRecord({ ...active, clock: elapsed(active) })); return flush(); },
    retry: async () => { if (!loaded) return load(); state = 'ready'; message = ''; await flush(); },
    useMemory() { if (busy || working) return; memory = true; loaded = true; state = 'memory'; message = ''; if (timer) clearTimeout(timer); emit(); },
    canEdit,
    active: () => active,
    find: (id: string) => drafts.get(id),
    latest: (id: string) => [...drafts.values()].reverse().find(attempt => attempt.definitionId === id),
    history: () => [...drafts.values()].reverse(),
    requestRetake: (id: string) => { retakes.add(id); },
    takeRetake: (id: string) => retakes.delete(id),
    elapsed,
    async start(definition: Assessment | PracticeExam, questions: ResolvedQuestion[], year: YearLevel, examMode: boolean, practice?: PracticeRequest) {
      if (active) throw new Error('Resume or abandon the active session first.');
      if (!canEdit()) return undefined;
      busy = true; state = memory ? 'memory' : 'saving'; emit();
      try {
        const attempt = createAttempt(definition, questions, { id: crypto.randomUUID(), seed: crypto.randomUUID(), year, examMode, clock: startClock(now()), ...(practice ? { practice } : {}) });
        await write(attempt); install(attempt); state = memory ? 'memory' : 'saved'; emit(); return attempt;
      } catch (error) { failure(error); return undefined; }
      finally { busy = false; emit(); }
    },
    dispatch(id: string, action: AttemptAction) {
      if (!active || active.id !== id) throw new Error('This session is no longer active.');
      if (!canEdit()) return active;
      if (action.type !== 'answer' && action.type !== 'flag') throw new Error('Navigation and submission require an awaited commit.');
      const next = transition(active, action, elapsed(active)); install(next); emit();
      schedule(action.type === 'answer' && action.response.type === 'fill-blanks' ? 250 : 0); return next;
    },
    async commit(id: string, action: Exclude<AttemptAction, { type: 'answer' } | { type: 'flag' }>) {
      if (!canEdit() || !active || active.id !== id) return false;
      busy = true; emit();
      try {
        if (!await flush()) return false;
        const next = transition(active, action, elapsed(active));
        state = memory ? 'memory' : 'saving'; emit(); await write(next); install(next);
        if (next.status !== 'active') clocks.delete(next.id);
        state = memory ? 'memory' : 'saved'; emit(); return true;
      } catch (error) { failure(error); return false; }
      finally { busy = false; emit(); }
    },
    readProgress: (id: string, revision: number) => reading.get(`${id}@${revision}`),
    updateReading(progress: Omit<ReadProgress, 'storageVersion' | 'ownerKey' | 'updatedAt'>) {
      if (!canEdit()) return;
      const value: ReadProgress = { ...progress, storageVersion: 1, ownerKey: owner, updatedAt: now().wall }, key = `${progress.reviewerId}@${progress.revision}`;
      reading.set(key, value); dirtyReads.set(key, value); schedule(200);
    },
    backup() { return { format: 'cramos-recovery', storageVersion: 1, ownerKey: owner, attempts: [...drafts.values()].map(attempt => envelope(attempt.status === 'active' ? { ...attempt, clock: elapsed(attempt) } : attempt)), reading: [...reading.values()], quarantine }; },
    async restore(raw: unknown) {
      if (!canEdit() || memory || !repository) throw new Error('Browser saving must be available before importing recovery data.');
      busy = true; emit();
      try {
        if (!await flush()) throw new Error('Save current changes before importing.');
        const { restoreBackup } = await import('../../persistence/recovery');
        await restoreBackup(repository, owner, raw); await load();
      } finally { busy = false; emit(); }
    },
    async discardRecovery(key: string) { await repository?.removeQuarantined(owner, key); quarantine = quarantine.filter(item => item.key !== key); emit(); },
    dispose() { if (timer) clearTimeout(timer); repository?.close(); listeners.clear(); },
  };
}
export type StudySessions = ReturnType<typeof createStudySessions>;
export function useStudySessions(sessions: StudySessions) {
  const [, update] = useState(sessions.version);
  useEffect(() => { const notify = () => update(sessions.version()); const unsubscribe = sessions.subscribe(notify); notify(); return unsubscribe; }, [sessions]);
}
