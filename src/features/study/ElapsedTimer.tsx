import { useEffect, useState } from 'preact/hooks';
import type { Attempt } from '../../engine/attempt';
import { elapsedText } from '../../engine/timing';
import type { StudySessions } from './session';

export function ElapsedTimer({ attempt, sessions }: { attempt: Attempt; sessions: StudySessions }) {
  const [clock, setClock] = useState(() => sessions.elapsed(attempt));
  useEffect(() => { setClock(sessions.elapsed(attempt)); if (attempt.status !== 'active') return; const interval = setInterval(() => setClock(sessions.elapsed(attempt)), 1000); return () => clearInterval(interval); }, [attempt, sessions]);
  return <div class="elapsed-time"><span>Elapsed time <strong>{elapsedText(clock.elapsed)}</strong></span>{clock.uncertain && <small>Timing uncertain: the device clock changed or its clocks disagreed. This timer is informational.</small>}</div>;
}
