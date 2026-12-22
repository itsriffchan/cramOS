import type { StudySettings } from '../../types/content';

export function StudyOptions({ settings, examMode, onExamMode, disabled, part }: { settings: StudySettings; examMode: boolean; onExamMode: (value: boolean) => void; disabled: boolean; part?: 'facts' | 'controls' }) {
  return <>{part !== 'controls' && <dl class="file-facts"><div><dt>Passing threshold</dt><dd>{settings.scoring.passingPercent}%</dd></div><div><dt>Time</dt><dd>Elapsed only · includes time away · no pause</dd></div><div><dt>Review</dt><dd>Answers and explanations after submission</dd></div><div><dt>Scoring</dt><dd>Full points for exact answers; zero for wrong or incomplete answers</dd></div><div><dt>Options</dt><dd>{settings.allowSkip ? 'Skipping allowed' : (part === 'facts' ? 'No skipping' : 'Complete answers before moving forward')} · {settings.allowFlag ? 'Flags available' : 'Flags disabled'} · unlimited retakes</dd></div></dl>}
    {part !== 'facts' && <>{settings.navigation === 'forward-only' ? <p>Exam mode is required for this session. Confirming Next permanently locks that answer.</p> : settings.allowExamMode ? <label class="study-setting"><input type="checkbox" checked={examMode} disabled={disabled} onChange={event => onExamMode(event.currentTarget.checked)} /><span>Exam mode · forward only<small>Confirming Next locks your answer. You cannot return to earlier questions.</small></span></label> : <p>Free navigation · change your answers until submission.</p>}
    <p class="memory-notice">Answers save on this browser. Wait for Saved before leaving. Export a recovery copy before clearing browser data or moving devices.</p>
    <p class="muted">Answer keys are inspectable. Exam mode is a study aid.</p>
  </>}</>;
}
