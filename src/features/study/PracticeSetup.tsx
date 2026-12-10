import { useEffect, useRef, useState } from 'preact/hooks';
import type { ContentClient } from '../../content/loader';
import type { ResolvedQuestion } from '../../engine/attempt';
import { eligibleQuestions, emptyFilters, type PracticeRequest, type PracticeSnapshot } from '../../engine/practice';
import type { ContentManifest, Filters, PracticeExam } from '../../types/content';
import { loadPractice } from './loadPractice';
import { StudyOptions } from './StudyOptions';

const typeLabels = { 'single-choice': 'Single choice', 'multi-choice': 'Multiple choice', 'fill-blanks': 'Fill in the blanks', dropdown: 'Dropdowns' };
export function PracticeSetup({ definition, client, manifest, starting, enabled, examMode, onExamMode, onStart, previous }: {
  definition: PracticeExam; client: ContentClient; manifest: ContentManifest; starting: boolean; enabled: boolean; examMode: boolean;
  onExamMode: (value: boolean) => void; onStart: (pool: ResolvedQuestion[], request: PracticeRequest) => void;
  previous?: PracticeSnapshot;
}) {
  const [pool, setPool] = useState<ResolvedQuestion[]>(), [error, setError] = useState(''), [retry, setRetry] = useState(0);
  const [filters, setFilters] = useState<Filters>(() => structuredClone(previous?.filters ?? emptyFilters())), [count, setCount] = useState(String(previous?.requestedCount ?? definition.selection.count.default));
  const suggested = useRef(!!previous);
  useEffect(() => {
    const controller = new AbortController(); setPool(undefined); setError('');
    void loadPractice(client, manifest, definition, controller.signal).then(value => {
      if (controller.signal.aborted) return;
      if (!suggested.current) { const total = eligibleQuestions(value, definition.selection.filters).length; setCount(String(Math.max(definition.selection.count.min, Math.min(definition.selection.count.default, total)))); suggested.current = true; }
      setPool(value);
    }).catch((error: unknown) => { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Practice questions could not be loaded.'); });
    return () => controller.abort();
  }, [client, manifest, definition, retry]);
  const base = pool ? eligibleQuestions(pool, definition.selection.filters) : [];
  const eligible = pool ? eligibleQuestions(pool, definition.selection.filters, filters) : [];
  const available: Record<keyof Filters, string[]> = { topicIds: [...new Set(base.flatMap(item => item.question.topicIds))].sort(), difficulties: [...new Set(base.map(item => item.question.difficulty))].sort(), questionTypes: [...new Set(base.map(item => item.question.type))].sort(), tags: [...new Set(base.flatMap(item => item.question.tags ?? []))].sort() };
  const range = definition.selection.count, requested = Number(count);
  const validCount = count.trim() !== '' && Number.isInteger(requested) && requested >= range.min && requested <= range.max;
  const tooMany = validCount && requested > eligible.length, smaller = Math.min(eligible.length, range.max);
  const unavailableFilters = (Object.keys(available) as (keyof Filters)[]).some(key => filters[key].some(value => !available[key].includes(value)));
  const ready = !!pool && validCount && !tooMany && !unavailableFilters && enabled && !starting;
  const toggle = (key: keyof Filters, value: string, checked: boolean) => setFilters(previous => ({ ...previous, [key]: checked ? [...previous[key], value] : previous[key].filter(item => item !== value) }));
  const label = (key: keyof Filters, value: string) => key === 'topicIds' ? manifest.subjects.find(subject => subject.id === definition.subjectId)?.topics.find(topic => topic.id === value)?.title ?? value : key === 'questionTypes' ? typeLabels[value as keyof typeof typeLabels] : value;
  return <div class="practice-setup">
    <p>Build a quiz from approved bank questions. Each session has no repeated question; retakes may overlap earlier sessions.</p>
    {error ? <div role="alert"><p>{error}</p><button disabled={starting} onClick={() => { client.clear(); setRetry(value => value + 1); }}>Retry question pool</button></div> : !pool ? <p role="status">Loading practice question pool…</p> : <>
      <p role="status">{eligible.length} eligible {eligible.length === 1 ? 'question' : 'questions'}</p>
      <p id="practice-filter-help" class="muted">No selections means any in that group. Topics, difficulty and type match any selected option; selected tags must all match. Filters stay within this practice file's approved pool.</p>
      <div class="practice-filters">{(Object.keys(available) as (keyof Filters)[]).map(key => <fieldset key={key} disabled={!enabled || starting} aria-describedby="practice-filter-help"><legend>{key === 'topicIds' ? 'Topics' : key === 'difficulties' ? 'Difficulty' : key === 'questionTypes' ? 'Question types' : 'Tags'}</legend>{available[key].map(value => <label key={value}><input type="checkbox" checked={(filters[key] as string[]).includes(value)} onChange={event => toggle(key, value, event.currentTarget.checked)} />{label(key, value)}</label>)}{!available[key].length && <p>No options in this pool.</p>}</fieldset>)}</div>
      {unavailableFilters && <p role="alert">Some previous filters are unavailable in this updated pool. Clear practice filters to choose again.</p>}
      <button disabled={!enabled || starting} onClick={() => setFilters(emptyFilters())}>Clear practice filters</button>
      <label class="practice-count" for="practice-count">Number of questions<input id="practice-count" type="number" inputMode="numeric" min={range.min} max={range.max} step={1} value={count} disabled={!enabled || starting} aria-describedby="practice-count-help" aria-invalid={!validCount || tooMany} onInput={event => setCount(event.currentTarget.value)} /></label>
      <p id="practice-count-help">Choose a whole number from {range.min} to {range.max}. The initial suggestion uses the available pool; changing filters keeps your requested count.</p>
      {!validCount && <p role="alert">Enter a whole question count from {range.min} to {range.max}.</p>}
      {eligible.length < range.min ? <p role="alert">Only {eligible.length} eligible {eligible.length === 1 ? 'question remains' : 'questions remain'}; this practice requires at least {range.min}. Change or clear filters to continue.</p> : tooMany && <div role="alert"><p>You requested {requested}, but only {eligible.length} questions match. Change filters or explicitly choose a smaller count.</p><button disabled={!enabled || starting} onClick={() => setCount(String(smaller))}>Use {smaller} {smaller === 1 ? 'question' : 'questions'}</button></div>}
    </>}
    <StudyOptions settings={definition.settings} examMode={examMode} onExamMode={onExamMode} disabled={!enabled || starting} />
    <button class="primary" disabled={!ready} onClick={() => { if (pool && ready) onStart(pool, { count: requested, filters }); }}>{starting ? 'Preparing questions…' : 'Start practice exam'}</button>
  </div>;
}
