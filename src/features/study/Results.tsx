import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ContentClient } from '../../content/loader';
import { correctAnswerText } from '../../engine/answers';
import { responseFor, responseText, type Attempt } from '../../engine/attempt';
import { elapsedText } from '../../engine/timing';
import { Markdown } from '../../ui/Markdown';
import { Sources } from '../../ui/Sources';
import { StudyMedia } from '../../ui/StudyMedia';

export function Results({ attempt, client, onRetake }: { attempt: Attempt; client: ContentClient; onRetake: () => void }) {
  const [filter, setFilter] = useState('all'), heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { heading.current?.focus(); }, []);
  const result = attempt.result!;
  const label = attempt.kind === 'practice-exam' ? 'Practice exam' : 'Assessment';
  const visible = attempt.questions.filter(({ question }) => filter === 'flagged' ? attempt.flags.includes(question.id) : filter === 'missed' ? !result.items.find(item => item.id === question.id)!.correct : true);
  return <section class="study-results" aria-label={`${label} results`}><h3 ref={heading} tabIndex={-1}>{label} complete</h3>
    <p role="status" class="score-summary">{result.earned} / {result.total} points · {result.percent.toFixed(1)}% · {result.passed ? 'Passed' : 'Below passing threshold'}</p>
    <p>Passing threshold: {attempt.settings.scoring.passingPercent}%. Elapsed time: {elapsedText(attempt.clock.elapsed)}.{attempt.clock.uncertain && ' Timing uncertain due to a device clock change or disagreement.'}</p>
    <p class="memory-notice">This result keeps its original questions and scoring. Retakes create a separate session. Check progress saving before leaving.</p>{attempt.practice && <p>{attempt.practice.requestedCount} generated questions · saved selection. Retakes use a fresh seed and may overlap earlier sessions.</p>}<button onClick={onRetake}>Retake {label.toLowerCase()}</button>
    <label class="review-filter">Review questions <select value={filter} onChange={event => setFilter(event.currentTarget.value)}><option value="all">All questions</option><option value="missed">Missed questions</option><option value="flagged">Flagged questions</option></select></label>
    {!visible.length && <p>No questions match this review filter.</p>}
    {visible.map(({ question, sources }) => { const score = result.items.find(item => item.id === question.id)!; return <article class="result-question" key={question.id}>
      <h4>Question {attempt.questions.findIndex(item => item.question.id === question.id) + 1} · {score.correct ? 'Correct' : score.complete ? 'Incorrect' : 'Unanswered or incomplete'} · {score.earned}/{score.total} points{attempt.flags.includes(question.id) ? ' · Flagged' : ''}</h4>
      <Markdown body={question.prompt} />{question.media && <StudyMedia items={question.media} sources={sources} client={client} />}
      <h5>Your answer</h5><ul>{responseText(question, responseFor(attempt, question)).map((text, index) => <li key={index}>{text}</li>)}</ul>
      <h5>Correct answer</h5><ul>{correctAnswerText(question).map((text, index) => <li key={index}>{text}</li>)}</ul>
      <h5>Explanation</h5><Markdown body={question.explanation} /><Sources sources={sources} ids={[...new Set([...question.sourceIds, ...(question.media ?? []).map(media => media.sourceId)])]} full />
    </article>; })}
  </section>;
}
