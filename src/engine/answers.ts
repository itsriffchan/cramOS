import type { FillBlanksQuestion, Question, QuestionResponse } from '../types/content';

type Normalization = FillBlanksQuestion['blanks'][number]['normalization'];
export function normalizeAnswer(answer: string, settings: Normalization): string {
  let value = answer.normalize('NFC');
  if (settings.trim) value = value.trim();
  return settings.caseSensitive ? value : value.toLowerCase();
}
const unique = (values: string[]) => new Set(values).size === values.length;
const own = <T>(values: Record<string, T>, id: string): T | undefined => Object.hasOwn(values, id) ? values[id] : undefined;

/** Extra semantic checks before an untrusted bank may provide feedback. */
export function validQuestionKey(question: Question): boolean {
  if (question.type === 'single-choice' || question.type === 'multi-choice') {
    const choices = question.choices.map(choice => choice.id);
    const correct = question.type === 'single-choice' ? [question.correctChoiceId] : question.correctChoiceIds;
    return choices.length >= 2 && unique(choices) && correct.length > 0 && unique(correct) && correct.every(id => choices.includes(id));
  }
  if (question.type === 'fill-blanks') return question.blanks.length > 0 && unique(question.blanks.map(blank => blank.id)) && question.blanks.every(blank => {
    const answers = blank.acceptedAnswers.map(answer => normalizeAnswer(answer, blank.normalization));
    return answers.length > 0 && answers.every(answer => answer.trim().length > 0) && unique(answers);
  });
  return question.slots.length > 0 && unique(question.slots.map(slot => slot.id)) && question.slots.every(slot => slot.options.length >= 2 && unique(slot.options.map(option => option.id)) && slot.options.some(option => option.id === slot.correctOptionId));
}

export function emptyResponse(question: Question): QuestionResponse {
  switch (question.type) {
    case 'single-choice': return { type: question.type, choiceId: null };
    case 'multi-choice': return { type: question.type, choiceIds: [] };
    case 'fill-blanks': return { type: question.type, values: {} };
    case 'dropdown': return { type: question.type, values: {} };
  }
}

export function evaluateResponse(question: Question, response: QuestionResponse): { complete: boolean; correct: boolean } {
  if (!validQuestionKey(question) || question.type !== response.type) throw new Error('Invalid question key or response type.');
  if (question.type === 'single-choice' && response.type === 'single-choice') {
    if (response.choiceId !== null && !question.choices.some(choice => choice.id === response.choiceId)) throw new Error('Unknown choice ID.');
    return { complete: response.choiceId !== null, correct: response.choiceId === question.correctChoiceId };
  }
  if (question.type === 'multi-choice' && response.type === 'multi-choice') {
    if (!unique(response.choiceIds) || response.choiceIds.some(id => !question.choices.some(choice => choice.id === id))) throw new Error('Unknown or duplicate choice ID.');
    return { complete: response.choiceIds.length > 0, correct: response.choiceIds.length === question.correctChoiceIds.length && question.correctChoiceIds.every(id => response.choiceIds.includes(id)) };
  }
  if (question.type === 'fill-blanks' && response.type === 'fill-blanks') {
    if (Object.keys(response.values).some(id => !question.blanks.some(blank => blank.id === id))) throw new Error('Unknown blank ID.');
    const complete = question.blanks.every(blank => (own(response.values, blank.id) ?? '').trim().length > 0);
    return { complete, correct: complete && question.blanks.every(blank => blank.acceptedAnswers.some(answer => normalizeAnswer(answer, blank.normalization) === normalizeAnswer(own(response.values, blank.id) ?? '', blank.normalization))) };
  }
  if (question.type === 'dropdown' && response.type === 'dropdown') {
    if (Object.keys(response.values).some(id => !question.slots.some(slot => slot.id === id)) || question.slots.some(slot => { const id = own(response.values, slot.id); return id != null && !slot.options.some(option => option.id === id); })) throw new Error('Unknown slot or option ID.');
    const complete = question.slots.every(slot => own(response.values, slot.id) != null);
    return { complete, correct: complete && question.slots.every(slot => own(response.values, slot.id) === slot.correctOptionId) };
  }
  throw new Error('Unsupported response.');
}

export function correctAnswerText(question: Question): string[] {
  if (!validQuestionKey(question)) throw new Error('Invalid question key.');
  switch (question.type) {
    case 'single-choice': return [question.choices.find(choice => choice.id === question.correctChoiceId)!.text];
    case 'multi-choice': return question.correctChoiceIds.map(id => question.choices.find(choice => choice.id === id)!.text);
    case 'fill-blanks': return question.blanks.map(blank => `${blank.label}: ${blank.acceptedAnswers.join(' / ')}`);
    case 'dropdown': return question.slots.map(slot => `${slot.label}: ${slot.options.find(option => option.id === slot.correctOptionId)!.text}`);
  }
}
