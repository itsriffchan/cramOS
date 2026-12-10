import { useLayoutEffect, useRef, useState } from 'preact/hooks';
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
  const heading = useRef<HTMLHeadingElement>(null);
  const { question, sources } = attempt.questions[attempt.currentIndex]!;
  const response = responseFor(attempt, question), complete = evaluateResponse(question, response).complete;
  const forward = attempt.settings.navigation === 'forward-only';
  const incomplete = attempt.questions.filter(({ question: item }) => !evaluateResponse(item, responseFor(attempt, item)).complete).length;
  useLayoutEffect(() => { heading.current?.focus(); }, [question.id]);
  const enabled = sessions.canEdit();
  const label = attempt.kind === 'practice-exam' ? 'practice exam' : 'assessment';
  const move = async (index: number) => { if (!await sessions.commit(attempt.id, { type: 'navigate', index })) setError('Your place did not change. Resolve the save issue before continuing.'); else setError(''); };
  return <section class="assessment-runner" aria-label={`Active ${label}`}>
    <div class="study-topline"><span class="study-mode">{forward ? 'Exam mode · forward only' : 'Free navigation'}</span><ElapsedTimer attempt={attempt} sessions={sessions} /></div>
    <p class="memory-notice">Closing this window keeps the session running. Check progress saving before leaving.</p>
    <nav class="question-navigator" aria-label="Question navigation">{attempt.questions.map(({ question: item }, index) => {
      const answered = evaluateResponse(item, responseFor(attempt, item)).complete;
      const label = `Question ${index + 1}, ${answered ? 'answered' : 'unanswered or incomplete'}${attempt.flags.includes(item.id) ? ', flagged' : ''}${index < attempt.committedCount ? ', locked' : ''}`;
      return <button key={item.id} aria-label={label} aria-current={index === attempt.currentIndex ? 'step' : undefined} disabled={!enabled || (forward && index !== attempt.currentIndex)} onClick={() => { if (!forward) void move(index); }}>{index + 1}{attempt.flags.includes(item.id) ? ' ⚑' : answered ? ' ✓' : ''}</button>;
    })}</nav>
    <h3 ref={heading} tabIndex={-1}>Question {attempt.currentIndex + 1}</h3>
    <div id="assessment-stem"><Markdown body={question.prompt} /></div>
    {question.media && <StudyMedia items={question.media} sources={sources} client={client} />}
    <QuestionFields question={question} response={response} disabled={!enabled} labelledBy="assessment-stem" onChange={response => sessions.dispatch(attempt.id, { type: 'answer', id: question.id, response })} />
    <Sources sources={sources} ids={question.sourceIds} />
    {attempt.settings.allowFlag && <button class="flag-button" disabled={!enabled} aria-pressed={attempt.flags.includes(question.id)} onClick={() => sessions.dispatch(attempt.id, { type: 'flag', id: question.id })}>{attempt.flags.includes(question.id) ? 'Unflag question' : 'Flag for review'}</button>}
    {error && <p role="alert">{error}</p>}
    <div class="study-actions">{!forward && <button disabled={!enabled || attempt.currentIndex === 0} onClick={() => void move(attempt.currentIndex - 1)}>Previous</button>}
      {attempt.currentIndex < attempt.questions.length - 1 && <button disabled={!enabled || (!attempt.settings.allowSkip && !complete)} onClick={() => { if (forward) setConfirm('next'); else void move(attempt.currentIndex + 1); }}>{forward ? 'Commit and next' : 'Next'}</button>}
      <button class="primary" disabled={!enabled} onClick={() => setConfirm('submit')}>Submit {label}</button>
    </div>
    {!complete && !attempt.settings.allowSkip && <p class="muted">Complete this answer to continue, or submit early.</p>}
    {forward && <p class="muted">Confirming Next locks this answer. Flags are for review after submission.</p>}
    {confirm && <ConfirmDialog title={confirm === 'next' ? 'Lock this answer and continue?' : `Submit this ${label}?`} confirm={confirm === 'next' ? 'Lock and continue' : 'Confirm submission'} onCancel={() => setConfirm(null)} onConfirm={() => { const action = confirm === 'next' ? 'commit-next' : 'submit'; setConfirm(null); void sessions.commit(attempt.id, { type: action }); }}>
      {confirm === 'next' ? <p>{complete ? 'You cannot return to this question or change its answer.' : 'This answer is unanswered or incomplete and will earn zero points. You cannot return to it.'}</p> : <><p>{incomplete} unanswered or incomplete {incomplete === 1 ? 'question' : 'questions'} will earn zero points.</p><p>Submission is final. You can review answers and explanations afterward.</p></>}
    </ConfirmDialog>}
  </section>;
}
