import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ContentClient } from '../../content/loader';
import { evaluateResponse } from '../../engine/answers';
import { responseFor, type Attempt } from '../../engine/attempt';
import { Markdown } from '../../ui/Markdown';
import { StudyMedia } from '../../ui/StudyMedia';
import { Sources } from '../../ui/Sources';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { QuestionFields } from './questions/QuestionFields';
import { ElapsedTimer } from './ElapsedTimer';
import type { StudySessions } from './session';

export function AssessmentView({ attempt, sessions, client }: { attempt: Attempt; sessions: StudySessions; client: ContentClient }) {
  const [confirm, setConfirm] = useState<'next' | 'submit' | null>(null), [error, setError] = useState('');
  const [navigatorOpen, setNavigatorOpen] = useState(false), [navigatorPage, setNavigatorPage] = useState(0);
  const [navigatorPinned, setNavigatorPinned] = useState(false);
  const navigatorId = useId();
  const fixed = attempt.kind !== 'practice-exam';
  const pageSize = 10;
  useLayoutEffect(() => { setNavigatorPage(Math.floor(attempt.currentIndex / pageSize)); setNavigatorOpen(false); }, [attempt.currentIndex]);
  const heading = useRef<HTMLHeadingElement>(null);
  const { question, sources } = attempt.questions[attempt.currentIndex]!;
  const response = responseFor(attempt, question), complete = evaluateResponse(question, response).complete;
  const forward = attempt.settings.navigation === 'forward-only';
  const incomplete = attempt.questions.filter(({ question: item }) => !evaluateResponse(item, responseFor(attempt, item)).complete).length;
  useLayoutEffect(() => { heading.current?.focus(); }, [question.id]);
  const enabled = sessions.canEdit();
  const label = attempt.kind === 'practice-exam' ? 'practice exam' : 'assessment';
  const move = async (index: number) => { if (!await sessions.commit(attempt.id, { type: 'navigate', index })) setError('Your place did not change. Resolve the save issue before continuing.'); else setError(''); };
  return <div class={fixed ? 'assessment-sheet-stage' : undefined}><section class={fixed ? 'assessment-runner assessment-active-sheet' : 'assessment-runner'} aria-label={`Active ${label}`}>
    {!fixed && <><div class="study-topline"><span class="study-mode">{forward ? 'Exam mode · forward only' : 'Free navigation'}</span><ElapsedTimer attempt={attempt} sessions={sessions} /></div>
    <p class="runner-save-note">Closing keeps this session running. Check progress saving before leaving.</p></>}
    {!fixed && <nav class="question-navigator" aria-label="Question navigation">{attempt.questions.map(({ question: item }, index) => {
      const answered = evaluateResponse(item, responseFor(attempt, item)).complete;
      const label = `Question ${index + 1}, ${answered ? 'answered' : 'unanswered or incomplete'}${attempt.flags.includes(item.id) ? ', flagged' : ''}${index < attempt.committedCount ? ', locked' : ''}`;
      if (fixed && Math.floor(index / pageSize) !== navigatorPage) return null;
      return <button key={item.id} aria-label={label} aria-current={index === attempt.currentIndex ? 'step' : undefined} disabled={!enabled || (forward && index !== attempt.currentIndex)} onClick={() => { if (!forward) void move(index); }}>{index + 1}{attempt.flags.includes(item.id) ? ' ⚑' : answered ? ' ✓' : ''}</button>;
    })}</nav>}
    <div class="runner-question-body">
    <h3 ref={heading} tabIndex={-1}>Question {attempt.currentIndex + 1}</h3>
    <div class={fixed ? 'runner-question-columns' : undefined}><div class="runner-prompt">
    <div id="assessment-stem"><Markdown body={question.prompt} /></div>
    {question.media && <StudyMedia items={question.media} sources={sources} client={client} />}
    <Sources sources={sources} ids={question.sourceIds} />
    </div><div class="runner-answer">
    <QuestionFields question={question} response={response} disabled={!enabled} labelledBy="assessment-stem" onChange={response => sessions.dispatch(attempt.id, { type: 'answer', id: question.id, response })} />


    </div></div>
    {error && <p role="alert">{error}</p>}
    </div>
    <div class="study-actions">{attempt.settings.allowFlag && <button class="flag-button" disabled={!enabled} aria-pressed={attempt.flags.includes(question.id)} onClick={() => sessions.dispatch(attempt.id, { type: 'flag', id: question.id })}>{attempt.flags.includes(question.id) ? 'Unflag question' : 'Flag for review'}</button>}{!forward && <button disabled={!enabled || attempt.currentIndex === 0} onClick={() => void move(attempt.currentIndex - 1)}>Previous</button>}
      {attempt.currentIndex < attempt.questions.length - 1 && <button disabled={!enabled || (!attempt.settings.allowSkip && !complete)} onClick={() => { if (forward) setConfirm('next'); else void move(attempt.currentIndex + 1); }}>{forward ? 'Commit and next' : 'Next'}</button>}
      <button class="primary" disabled={!enabled} onClick={() => setConfirm('submit')}>Submit {label}</button>
    </div>
    {!complete && !attempt.settings.allowSkip && <p class="muted">Complete this answer to continue, or submit early.</p>}
    {forward && <p class="muted">Confirming Next locks this answer. Flags are for review after submission.</p>}
    {confirm && <ConfirmDialog title={confirm === 'next' ? 'Lock this answer and continue?' : `Submit this ${label}?`} confirm={confirm === 'next' ? 'Lock and continue' : 'Confirm submission'} onCancel={() => setConfirm(null)} onConfirm={() => { const action = confirm === 'next' ? 'commit-next' : 'submit'; setConfirm(null); void sessions.commit(attempt.id, { type: action }); }}>
      {confirm === 'next' ? <p>{complete ? 'You cannot return to this question or change its answer.' : 'This answer is unanswered or incomplete and will earn zero points. You cannot return to it.'}</p> : <><p>{incomplete} unanswered or incomplete {incomplete === 1 ? 'question' : 'questions'} will earn zero points.</p><p>Submission is final. You can review answers and explanations afterward.</p></>}
    </ConfirmDialog>}
  </section>
    {fixed && <aside class={fixed ? 'question-folder' : undefined} data-open={navigatorOpen || navigatorPinned || undefined} data-pinned={navigatorPinned || undefined}
      onMouseEnter={() => setNavigatorOpen(true)}
      onMouseLeave={() => setNavigatorOpen(false)}
      onFocusCapture={event => { if (event.target !== event.currentTarget.querySelector('.question-folder-tab')) setNavigatorOpen(true); }}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setNavigatorOpen(false); }}
      onKeyDown={event => { if (event.key === 'Escape') { event.currentTarget.querySelector('button')?.focus(); setNavigatorOpen(false); } }}>
      {fixed && <button class="question-folder-tab" aria-label={`Questions, ${attempt.currentIndex + 1} of ${attempt.questions.length}`} aria-expanded={navigatorOpen || navigatorPinned} aria-pressed={navigatorPinned} aria-controls={navigatorId} onClick={() => { setNavigatorPinned(!navigatorPinned); setNavigatorOpen(false); }}><span>Questions</span></button>}
      <div class="question-folder-panel" id={navigatorId} inert={!(navigatorOpen || navigatorPinned)}>
    <nav class="question-navigator" aria-label="Question navigation">{attempt.questions.map(({ question: item }, index) => {
      const answered = evaluateResponse(item, responseFor(attempt, item)).complete;
      const label = `Question ${index + 1}, ${answered ? 'answered' : 'unanswered or incomplete'}${attempt.flags.includes(item.id) ? ', flagged' : ''}${index < attempt.committedCount ? ', locked' : ''}`;
      if (fixed && Math.floor(index / pageSize) !== navigatorPage) return null;
      return <button key={item.id} aria-label={label} aria-current={index === attempt.currentIndex ? 'step' : undefined} disabled={!enabled || (forward && index !== attempt.currentIndex)} onClick={() => { if (!forward) void move(index); }}>{index + 1}{attempt.flags.includes(item.id) ? ' ⚑' : answered ? ' ✓' : ''}</button>;
    })}</nav>
      {fixed && attempt.questions.length > pageSize && <div class="question-index-pages">
        <button aria-label="Previous question group" disabled={navigatorPage === 0} onClick={() => setNavigatorPage(navigatorPage - 1)}>←</button>
        <span aria-live="polite">{navigatorPage * pageSize + 1}–{Math.min((navigatorPage + 1) * pageSize, attempt.questions.length)}</span>
        <button aria-label="Next question group" disabled={(navigatorPage + 1) * pageSize >= attempt.questions.length} onClick={() => setNavigatorPage(navigatorPage + 1)}>→</button>
      </div>}
      </div>
    </aside>}
</div>;
}
