import type { Assessment, PracticeExam, Question, QuestionResponse, Source, StudySettings, YearLevel } from '../types/content';
import { emptyResponse, evaluateResponse, validQuestionKey } from './answers';
import { selectionVersion, shuffled } from './selection';
import type { ElapsedClock } from './timing';
import { generatePractice, type PracticeRequest, type PracticeSnapshot } from './practice';

export interface ResolvedQuestion { question: Question; sources: Source[]; bankId: string; bankRevision: number }
export interface Score { earned: number; total: number; percent: number; passed: boolean; items: { id: string; complete: boolean; correct: boolean; earned: number; total: number }[] }
export interface Attempt {
  /** Absent on legacy fixed assessments; never infer mode from a title. */
  kind?: 'assessment' | 'practice-exam'; practice?: PracticeSnapshot;
  id: string; definitionId: string; definitionRevision: number; title: string; subjectId: string; year: YearLevel;
  engineVersion: '1'; selectionVersion: string; seed: string; settings: StudySettings;
  questions: ResolvedQuestion[]; responses: Record<string, QuestionResponse>; flags: string[];
  currentIndex: number; committedCount: number; status: 'active' | 'submitted' | 'abandoned';
  startedAt: number; endedAt?: number; clock: ElapsedClock; result?: Score;
}
export type AttemptAction = { type: 'answer'; id: string; response: QuestionResponse } | { type: 'flag'; id: string } | { type: 'navigate'; index: number } | { type: 'commit-next' } | { type: 'submit' } | { type: 'abandon' };

function freeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
export function responseFor(attempt: Attempt, question: Question): QuestionResponse {
  return Object.hasOwn(attempt.responses, question.id) ? attempt.responses[question.id]! : emptyResponse(question);
}
export function scoreAttempt(attempt: Pick<Attempt, 'questions' | 'responses' | 'settings'>): Score {
  const items = attempt.questions.map(({ question }) => {
    if (!Number.isSafeInteger(question.points) || question.points < 1) throw new Error('Invalid question points.');
    const response = Object.hasOwn(attempt.responses, question.id) ? attempt.responses[question.id]! : emptyResponse(question);
    const evaluated = evaluateResponse(question, response);
    return { id: question.id, ...evaluated, earned: evaluated.correct ? question.points : 0, total: question.points };
  });
  const total = items.reduce((sum, item) => sum + item.total, 0), earned = items.reduce((sum, item) => sum + item.earned, 0);
  if (!Number.isSafeInteger(total) || total <= 0) throw new Error('Invalid total points.');
  const percent = earned / total * 100;
  return { items, earned, total, percent, passed: percent >= attempt.settings.scoring.passingPercent };
}
export function createAttempt(definition: Assessment | PracticeExam, resolved: ResolvedQuestion[], options: { id: string; seed: string; year: YearLevel; examMode: boolean; clock: ElapsedClock; practice?: PracticeRequest }): Attempt {
  const ids = resolved.map(item => item.question.id);
  if (definition.kind === 'assessment' && (!ids.length || ids.length > 200 || new Set(ids).size !== ids.length || ids.length !== definition.selection.questionIds.length || ids.some((id, index) => id !== definition.selection.questionIds[index]))) throw new Error('The full authored question list is required.');
  if (definition.kind === 'assessment' && options.practice) throw new Error('A fixed assessment cannot use generated selection.');
  if (resolved.some(({ question }) => !validQuestionKey(question) || !Number.isSafeInteger(question.points) || question.points < 1)) throw new Error('Invalid question key or points.');
  if (!Number.isFinite(definition.settings.scoring.passingPercent) || definition.settings.scoring.passingPercent < 0 || definition.settings.scoring.passingPercent > 100) throw new Error('Invalid passing threshold.');
  if (definition.kind === 'practice-exam' && !options.practice) throw new Error('Choose practice filters and a question count.');
  const generated = definition.kind === 'practice-exam' && options.practice ? generatePractice(definition, resolved, options.practice, options.seed) : undefined;
  const snapshot = structuredClone(generated?.selected ?? resolved);
  for (const { question } of snapshot) if (definition.settings.shuffleChoices && (question.type === 'single-choice' || question.type === 'multi-choice')) question.choices = shuffled(question.choices, `${options.seed}/choices/${question.id}`);
  const settings = structuredClone(definition.settings);
  if (options.examMode && settings.allowExamMode) settings.navigation = 'forward-only';
  const attempt: Attempt = { kind: definition.kind, ...(generated ? { practice: generated.practice } : {}), id: options.id, definitionId: definition.id, definitionRevision: definition.revision, title: definition.title, subjectId: definition.subjectId, year: options.year,
    engineVersion: '1', selectionVersion, seed: options.seed, settings, questions: settings.questionOrder === 'shuffled' ? shuffled(snapshot, `${options.seed}/questions`) : snapshot,
    responses: {}, flags: [], currentIndex: 0, committedCount: 0, status: 'active', startedAt: options.clock.last.wall, clock: options.clock };
  scoreAttempt(attempt); // Reject overflow before opening a session.
  return freeze(attempt);
}
export function transition(attempt: Attempt, action: AttemptAction, clock: ElapsedClock): Attempt {
  if (attempt.status !== 'active') throw new Error('This session is already closed.');
  const question = attempt.questions[attempt.currentIndex]!.question;
  const forward = attempt.settings.navigation === 'forward-only';
  let next: Attempt = { ...attempt, clock };
  switch (action.type) {
    case 'answer':
      if (action.id !== question.id || attempt.currentIndex < attempt.committedCount) throw new Error('This answer is locked.');
      evaluateResponse(question, action.response);
      next.responses = { ...attempt.responses, [action.id]: structuredClone(action.response) };
      break;
    case 'flag':
      if (!attempt.settings.allowFlag || action.id !== question.id) throw new Error('Flagging is unavailable here.');
      next.flags = attempt.flags.includes(action.id) ? attempt.flags.filter(id => id !== action.id) : [...attempt.flags, action.id];
      break;
    case 'navigate':
      if (forward || !Number.isInteger(action.index) || action.index < 0 || action.index >= attempt.questions.length) throw new Error('This navigation is unavailable.');
      if (!attempt.settings.allowSkip && action.index > attempt.currentIndex && attempt.questions.slice(attempt.currentIndex, action.index).some(({ question: item }) => !evaluateResponse(item, responseFor(attempt, item)).complete)) throw new Error('Complete your answer before continuing.');
      next.currentIndex = action.index;
      break;
    case 'commit-next':
      if (!forward || attempt.currentIndex >= attempt.questions.length - 1) throw new Error('This question cannot be advanced.');
      if (!attempt.settings.allowSkip && !evaluateResponse(question, responseFor(attempt, question)).complete) throw new Error('Complete your answer before continuing.');
      next.currentIndex++; next.committedCount = next.currentIndex;
      break;
    case 'submit':
      next = { ...next, status: 'submitted', endedAt: clock.last.wall, committedCount: attempt.questions.length, result: scoreAttempt(attempt) };
      break;
    case 'abandon': next.status = 'abandoned'; next.endedAt = clock.last.wall; break;
  }
  return freeze(next);
}

export function responseText(question: Question, response: QuestionResponse): string[] {
  if (question.type === 'single-choice' && response.type === 'single-choice') return [question.choices.find(choice => choice.id === response.choiceId)?.text ?? 'Unanswered'];
  if (question.type === 'multi-choice' && response.type === 'multi-choice') return response.choiceIds.length ? response.choiceIds.map(id => question.choices.find(choice => choice.id === id)!.text) : ['Unanswered'];
  if (question.type === 'fill-blanks' && response.type === 'fill-blanks') return question.blanks.map(blank => `${blank.label}: ${Object.hasOwn(response.values, blank.id) && response.values[blank.id]?.trim() ? response.values[blank.id] : 'Unanswered'}`);
  if (question.type === 'dropdown' && response.type === 'dropdown') return question.slots.map(slot => `${slot.label}: ${slot.options.find(option => Object.hasOwn(response.values, slot.id) && option.id === response.values[slot.id])?.text ?? 'Unanswered'}`);
  throw new Error('Invalid response type.');
}
