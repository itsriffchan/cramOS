import { useEffect, useState } from 'preact/hooks';
import { createAttempt, transition, type Attempt, type AttemptAction, type ResolvedQuestion } from '../../engine/attempt';
import { advanceClock, startClock, type ClockSample, type ElapsedClock } from '../../engine/timing';
import type { Assessment, YearLevel } from '../../types/content';

const clockNow = (): ClockSample => ({ wall: Date.now(), monotonic: performance.now() });

/** Visit-only session owner. No durable save or reload-resume promise until the persistence step. */
export function createStudySessions(now: () => ClockSample = clockNow) {
  const latest = new Map<string, Attempt>(), clocks = new Map<string, ElapsedClock>();
  const listeners = new Set<() => void>();
  let active: Attempt | undefined, version = 0;
  const emit = () => { version++; listeners.forEach(listener => listener()); };
  const elapsed = (attempt: Attempt) => {
    if (attempt.status !== 'active') return attempt.clock;
    const clock = advanceClock(clocks.get(attempt.id) ?? attempt.clock, now());
    clocks.set(attempt.id, clock); return clock;
  };
  return {
    version: () => version,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    active: () => active,
    latest: (id: string) => latest.get(id),
    elapsed,
    start(definition: Assessment, questions: ResolvedQuestion[], year: YearLevel, examMode: boolean) {
      if (active) throw new Error('Resume or abandon the active session first.');
      const id = crypto.randomUUID();
      const attempt = createAttempt(definition, questions, { id, seed: crypto.randomUUID(), year, examMode, clock: startClock(now()) });
      const previous = latest.get(definition.id); if (previous) clocks.delete(previous.id);
      latest.delete(definition.id); latest.set(definition.id, attempt); active = attempt;
      while (latest.size > 20) { const key = latest.keys().next().value!; clocks.delete(latest.get(key)!.id); latest.delete(key); }
      emit(); return attempt;
    },
    dispatch(id: string, action: AttemptAction) {
      if (!active || active.id !== id) throw new Error('This session is no longer active.');
      const next = transition(active, action, elapsed(active));
      latest.set(next.definitionId, next); active = next.status === 'active' ? next : undefined;
      if (!active) clocks.delete(next.id);
      emit(); return next;
    },
  };
}
export type StudySessions = ReturnType<typeof createStudySessions>;
export function useStudySessions(sessions: StudySessions) {
  const [, update] = useState(sessions.version);
  useEffect(() => { const notify = () => update(sessions.version()); const unsubscribe = sessions.subscribe(notify); notify(); return unsubscribe; }, [sessions]);
}
