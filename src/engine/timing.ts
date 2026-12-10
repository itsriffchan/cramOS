export interface ClockSample { wall: number; monotonic: number }
export interface ElapsedClock { last: ClockSample; elapsed: number; uncertain: boolean }
export function startClock(now: ClockSample): ElapsedClock {
  if (![now.wall, now.monotonic].every(Number.isFinite)) throw new Error('Invalid clock sample.');
  return { last: now, elapsed: 0, uncertain: false };
}
/** Wall time includes suspended devices; monotonic time protects against a wall-clock rollback. */
export function advanceClock(clock: ElapsedClock, now: ClockSample): ElapsedClock {
  if (![now.wall, now.monotonic].every(Number.isFinite)) throw new Error('Invalid clock sample.');
  const wall = now.wall - clock.last.wall, monotonic = now.monotonic - clock.last.monotonic;
  return { last: now, elapsed: clock.elapsed + Math.max(0, wall, monotonic), uncertain: clock.uncertain || wall < 0 || monotonic < 0 || Math.abs(wall - monotonic) > 30_000 };
}
export function elapsedText(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 3600).toString().padStart(2, '0')}:${Math.floor(seconds / 60 % 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
}
