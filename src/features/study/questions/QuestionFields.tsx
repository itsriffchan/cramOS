import { useId } from 'preact/hooks';
import type { Question, QuestionResponse } from '../../../types/content';

/** Shared native answer controls. Reveal, scoring and transitions belong to callers/engine. */
export function QuestionFields({ question, response, onChange, disabled = false, labelledBy }: {
  question: Question; response: QuestionResponse; onChange: (response: QuestionResponse) => void; disabled?: boolean; labelledBy?: string;
}) {
  const id = useId();
  if (question.type !== response.type) return <p role="alert">This answer control could not be loaded.</p>;
  return <fieldset class="question-fields" disabled={disabled} aria-labelledby={labelledBy}><legend>Your answer</legend>
    {question.type === 'single-choice' && response.type === 'single-choice' ? question.choices.map(choice => <label class="answer-option" key={choice.id}><input type="radio" name={id} value={choice.id} checked={response.choiceId === choice.id} onChange={() => onChange({ type: 'single-choice', choiceId: choice.id })} />{choice.text}</label>)
      : question.type === 'multi-choice' && response.type === 'multi-choice' ? <><p class="answer-hint">Select all that apply.</p>{question.choices.map(choice => <label class="answer-option" key={choice.id}><input type="checkbox" value={choice.id} checked={response.choiceIds.includes(choice.id)} onChange={event => onChange({ type: 'multi-choice', choiceIds: event.currentTarget.checked ? [...response.choiceIds, choice.id] : response.choiceIds.filter(value => value !== choice.id) })} />{choice.text}</label>)}</>
      : question.type === 'fill-blanks' && response.type === 'fill-blanks' ? question.blanks.map(blank => <div class="answer-field" key={blank.id}><label for={`${id}-${blank.id}`}>{blank.label}</label><input id={`${id}-${blank.id}`} type="text" value={Object.hasOwn(response.values, blank.id) ? response.values[blank.id] ?? '' : ''} autoComplete="off" onInput={event => onChange({ type: 'fill-blanks', values: { ...response.values, [blank.id]: event.currentTarget.value } })} /></div>)
      : question.type === 'dropdown' && response.type === 'dropdown' ? question.slots.map(slot => <div class="answer-field" key={slot.id}><label for={`${id}-${slot.id}`}>{slot.label}</label><select id={`${id}-${slot.id}`} value={Object.hasOwn(response.values, slot.id) ? response.values[slot.id] ?? '' : ''} onChange={event => onChange({ type: 'dropdown', values: { ...response.values, [slot.id]: event.currentTarget.value || null } })}><option value="">Choose an answer…</option>{slot.options.map(option => <option key={option.id} value={option.id}>{option.text}</option>)}</select></div>) : null}
  </fieldset>;
}
