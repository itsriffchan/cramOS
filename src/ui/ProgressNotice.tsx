import { useState } from 'preact/hooks';
import { useStudySessions, type StudySessions } from '../features/study/session';
import { downloadJson } from '../persistence/download';
import { ConfirmDialog } from './ConfirmDialog';

export function ProgressNotice({ sessions }: { sessions: StudySessions }) {
  useStudySessions(sessions);
  const { state, message, busy, quarantine, loaded } = sessions.status();
  const [confirm, setConfirm] = useState<'memory' | string | null>(null), [error, setError] = useState('');
  return <aside class={`progress-notice progress-${state}`} aria-label="Progress saving">
    <details open={state === 'error' || state === 'memory' || quarantine.length > 0}><summary><span role={state === 'error' ? 'alert' : 'status'}>{state === 'loading' ? 'Opening saved progress…' : state === 'saving' ? 'Saving progress…' : state === 'saved' ? 'Saved on this browser.' : state === 'memory' ? 'Temporary use · changes will be lost on reload.' : state === 'error' ? `Progress isn't being saved. ${message}` : 'Browser saving is ready.'}</span></summary><div class="progress-tools">
    {state === 'error' && <><button disabled={busy} onClick={() => void sessions.retry()}>Retry saving</button><button disabled={busy} onClick={() => setConfirm('memory')}>Continue without saving</button></>}
    {!loaded && state === 'error' && <p>Saved records have not been deleted. Retry to open them; exports are available after records can be read.</p>}
    <button disabled={!loaded} onClick={() => downloadJson(sessions.backup(), 'cramos-recovery.json')}>Export progress</button>
    {quarantine.length > 0 && <details><summary>{quarantine.length} saved {quarantine.length === 1 ? 'record needs' : 'records need'} recovery</summary><p>These records are isolated. Other valid history is retained. Export a copy before resetting a damaged record.</p>{quarantine.map(item => <div key={item.key}><p>{item.reason}</p><button onClick={() => downloadJson(item.raw, `cramos-recovery-${item.key}.json`)}>Export damaged record</button><button onClick={() => setConfirm(item.key)}>Reset damaged record</button></div>)}</details>}
    {error && <p role="alert">{error}</p>}
    </div></details>
    {confirm && <ConfirmDialog title={confirm === 'memory' ? 'Continue without saving?' : 'Reset this damaged record?'} confirm={confirm === 'memory' ? 'I understand; use temporarily' : 'Reset this record'} onCancel={() => setConfirm(null)} onConfirm={() => {
      if (confirm === 'memory') { sessions.useMemory(); setConfirm(null); }
      else void sessions.discardRecovery(confirm).then(() => setConfirm(null)).catch((error: unknown) => { setError((error as Error).message); setConfirm(null); });
    }}>{confirm === 'memory' ? <p>New changes will last only for this visit and cannot be saved in this mode. Export progress before leaving. Existing browser records are preserved, but unavailable records cannot be resumed until storage works and you reload.</p> : <p>This deletes only the isolated recovery copy. Export it first if you want to keep it. Other records remain available.</p>}</ConfirmDialog>}
  </aside>;
}
