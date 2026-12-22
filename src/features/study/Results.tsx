import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ContentClient } from '../../content/loader';
import { correctAnswerText } from '../../engine/answers';
import { responseFor, responseText, type Attempt } from '../../engine/attempt';
import { elapsedText } from '../../engine/timing';
import { Markdown } from '../../ui/Markdown';
import { Sources } from '../../ui/Sources';
import { StudyMedia } from '../../ui/StudyMedia';

export function Results({ attempt, client, onRetake }: { attempt: Attempt; client: ContentClient; onRetake: () => void }) {
  const [filter, setFilter] = useState('all'), [reviewIndex, setReviewIndex] = useState(0), heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { heading.current?.focus(); }, []);
  const result = attempt.result!;
  const label = attempt.kind === 'practice-exam' ? 'Practice exam' : 'Assessment';
  const visible = attempt.questions.filter(({ question }) => filter === 'flagged' ? attempt.flags.includes(question.id) : filter === 'missed' ? !result.items.find(item => item.id === question.id)!.correct : true);
  const paged = attempt.kind !== 'practice-exam';
  const page = Math.min(reviewIndex, Math.max(0, visible.length - 1));
  const shown = paged ? visible.slice(page, page + 1) : visible;
  return <section class={attempt.kind === 'practice-exam' ? 'study-results' : 'study-results assessment-result-spread'} aria-label={`${label} results`}><div class="result-summary-sheet"><h3 ref={heading} tabIndex={-1}>{label} complete</h3>
    <p role="status" class="score-summary">{result.earned} / {result.total} points · {result.percent.toFixed(1)}% · {result.passed ? 'Passed' : 'Below passing threshold'}</p>
    <p>Passing threshold: {attempt.settings.scoring.passingPercent}%. Elapsed time: {elapsedText(attempt.clock.elapsed)}.{attempt.clock.uncertain && ' Timing uncertain due to a device clock change or disagreement.'}</p>
    <p class="memory-notice">Original questions and scores are saved. Retaking creates a separate session.</p>{attempt.practice && <p>{attempt.practice.requestedCount} generated questions · saved selection. Retakes use a fresh seed and may overlap earlier sessions.</p>}<button onClick={onRetake}>Retake {label.toLowerCase()}</button>
    </div><div class="result-review-sheet"><h4 class="review-sheet-title">Answer review</h4><label class="review-filter"><span class={paged ? 'sr-only' : undefined}>Review questions</span> <select value={filter} onChange={event => { setFilter(event.currentTarget.value); setReviewIndex(0); }}><option value="all">All questions</option><option value="missed">Missed questions</option><option value="flagged">Flagged questions</option></select></label>
    {!visible.length && <p>No questions match this review filter.</p>}
    {shown.map(({ question, sources }) => { const score = result.items.find(item => item.id === question.id)!; return <article class="result-question" key={question.id}>
      <h4>Question {attempt.questions.findIndex(item => item.question.id === question.id) + 1} · {score.correct ? 'Correct' : score.complete ? 'Incorrect' : 'Unanswered or incomplete'} · {score.earned}/{score.total} points{attempt.flags.includes(question.id) ? ' · Flagged' : ''}</h4>
      <Markdown body={question.prompt} />{question.media && <StudyMedia items={question.media} sources={sources} client={client} />}
      <div class="review-answer-pair"><div><h5>Your answer</h5><ul>{responseText(question, responseFor(attempt, question)).map((text, index) => <li key={index}>{text}</li>)}</ul>
      </div><div><h5>Correct answer</h5><ul>{correctAnswerText(question).map((text, index) => <li key={index}>{text}</li>)}</ul></div></div>
      <h5>Explanation</h5><Markdown body={question.explanation} /><details class="review-sources"><summary>Sources and attribution</summary><Sources sources={sources} ids={[...new Set([...question.sourceIds, ...(question.media ?? []).map(media => media.sourceId)])]} full /></details>
    </article>; })}
    {paged && visible.length > 0 && <nav class="review-pagination" aria-label="Answer review pages">
      <button disabled={page === 0} onClick={() => setReviewIndex(page - 1)}>Previous question</button>
      <span aria-live="polite">{page + 1} of {visible.length}</span>
      <button disabled={page === visible.length - 1} onClick={() => setReviewIndex(page + 1)}>Next question</button>
    </nav>}
  </div></section>;
}
