import type { Filters, PracticeExam, Question } from '../types/content';
import type { Attempt, ResolvedQuestion } from './attempt';
import { shuffled } from './selection';

export interface PracticeRequest { filters: Filters; count: number }
export interface PracticeSnapshot {
  filters: Filters; authoredFilters: Filters; requestedCount: number;
  countRange: PracticeExam['selection']['count']; banks: { id: string; revision: number }[];
  eligibleIds: string[];
}
export const emptyFilters = (): Filters => ({ topicIds: [], difficulties: [], questionTypes: [], tags: [] });
const compareIds = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
export function matchesFilters(question: Question, filters: Filters): boolean {
  return (!filters.topicIds.length || question.topicIds.some(id => filters.topicIds.includes(id)))
    && (!filters.difficulties.length || filters.difficulties.includes(question.difficulty))
    && (!filters.questionTypes.length || filters.questionTypes.includes(question.type))
    && filters.tags.every(tag => (question.tags ?? []).includes(tag));
}
export function validFilters(filters: Filters): boolean {
  return Object.values(filters).every(values => new Set(values).size === values.length && values.every((value: string) => typeof value === 'string' && value.trim().length > 0))
    && filters.difficulties.every(value => ['easy', 'medium', 'hard'].includes(value))
    && filters.questionTypes.every(value => ['single-choice', 'multi-choice', 'fill-blanks', 'dropdown'].includes(value));
}
export function validCountRange(range: PracticeExam['selection']['count']): boolean {
  return [range.min, range.max, range.default].every(Number.isInteger) && range.min >= 1 && range.min <= range.default && range.default <= range.max && range.max <= 50;
}
/** Canonical IDs remove traversal-order bias; authored and learner filters always intersect. */
export function eligibleQuestions(pool: ResolvedQuestion[], authored: Filters, learner: Filters = emptyFilters()): ResolvedQuestion[] {
  if (!validFilters(authored) || !validFilters(learner)) throw new Error('Invalid practice filters.');
  const unique = new Map<string, ResolvedQuestion>();
  for (const item of pool) {
    const existing = unique.get(item.question.id);
    if (existing && JSON.stringify(existing) !== JSON.stringify(item)) throw new Error('Question IDs conflict in the practice pool.');
    unique.set(item.question.id, item);
  }
  return [...unique.values()].filter(item => matchesFilters(item.question, authored) && matchesFilters(item.question, learner)).sort((a, b) => compareIds(a.question.id, b.question.id));
}
export function validatePracticeDefinition(definition: PracticeExam, pool: ResolvedQuestion[]) {
  if (!validCountRange(definition.selection.count) || definition.settings.questionOrder !== 'shuffled' || !definition.selection.bankIds.length || new Set(definition.selection.bankIds).size !== definition.selection.bankIds.length) throw new Error('This practice definition has invalid count, order or bank settings.');
  const available: Filters = { topicIds: pool.flatMap(item => item.question.topicIds), difficulties: pool.map(item => item.question.difficulty), questionTypes: pool.map(item => item.question.type), tags: pool.flatMap(item => item.question.tags ?? []) };
  if (!validFilters(definition.selection.filters) || (Object.keys(available) as (keyof Filters)[]).some(key => definition.selection.filters[key].some(value => !(available[key] as string[]).includes(value)))) throw new Error('The practice definition references unavailable filters.');
  if (eligibleQuestions(pool, definition.selection.filters).length < definition.selection.count.min) throw new Error('The approved practice pool is below its minimum count. Reload the library or choose another practice file.');
}
export function generatePractice(definition: PracticeExam, pool: ResolvedQuestion[], request: PracticeRequest, seed: string) {
  validatePracticeDefinition(definition, pool);
  const eligible = eligibleQuestions(pool, definition.selection.filters, request.filters), range = definition.selection.count;
  const base = eligibleQuestions(pool, definition.selection.filters);
  const available: Filters = { topicIds: base.flatMap(item => item.question.topicIds), difficulties: base.map(item => item.question.difficulty), questionTypes: base.map(item => item.question.type), tags: base.flatMap(item => item.question.tags ?? []) };
  if ((Object.keys(available) as (keyof Filters)[]).some(key => request.filters[key].some(value => !(available[key] as string[]).includes(value)))) throw new Error('A selected practice filter is unavailable. Clear filters and choose again.');
  if (!Number.isInteger(request.count) || request.count < range.min || request.count > range.max) throw new Error(`Choose a whole question count from ${range.min} to ${range.max}.`);
  if (request.count > eligible.length) throw new Error(`Only ${eligible.length} questions match. Choose a smaller count or change filters.`);
  const banks = [...definition.selection.bankIds].sort(compareIds).map(id => {
    const entries = pool.filter(item => item.bankId === id), revision = entries[0]?.bankRevision;
    if (revision === undefined || entries.some(item => item.bankRevision !== revision)) throw new Error('A practice bank is unavailable or has conflicting revisions.');
    return { id, revision };
  });
  if (pool.some(item => !definition.selection.bankIds.includes(item.bankId))) throw new Error('The practice pool contains an unrelated bank.');
  const practice: PracticeSnapshot = { filters: structuredClone(request.filters), authoredFilters: structuredClone(definition.selection.filters), requestedCount: request.count, countRange: structuredClone(range), banks, eligibleIds: eligible.map(item => item.question.id) };
  return { selected: shuffled(eligible, `${seed}/sample`).slice(0, request.count), practice };
}
/** Validate recorded selection without loading newer banks or regenerating a session on resume. */
export function validPracticeSnapshot(attempt: Attempt): boolean {
  const practice = attempt.practice;
  if (!practice || attempt.kind !== 'practice-exam' || !validFilters(practice.filters) || !validFilters(practice.authoredFilters) || !validCountRange(practice.countRange) || attempt.settings.questionOrder !== 'shuffled') return false;
  const count = practice.requestedCount, ids = practice.eligibleIds;
  if (!Number.isInteger(count) || count < practice.countRange.min || count > practice.countRange.max || count !== attempt.questions.length || count > ids.length || new Set(ids).size !== ids.length || ids.some((id, index) => index > 0 && compareIds(ids[index - 1]!, id) >= 0)) return false;
  if (new Set(practice.banks.map(bank => bank.id)).size !== practice.banks.length || !practice.banks.length) return false;
  const expected = shuffled(shuffled(ids, `${attempt.seed}/sample`).slice(0, count), `${attempt.seed}/questions`);
  return attempt.questions.every(({ question, bankId, bankRevision }, index) => expected[index] === question.id && matchesFilters(question, practice.authoredFilters) && matchesFilters(question, practice.filters) && practice.banks.some(bank => bank.id === bankId && bank.revision === bankRevision));
}
