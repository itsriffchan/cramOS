import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readContent } from '../../scripts/content-files';
import { correctAnswerText, emptyResponse, evaluateResponse, normalizeAnswer, validQuestionKey } from '../../src/engine/answers';
import { createReviewerSessions } from '../../src/features/reviewers/session';
import type { Question, QuestionBank } from '../../src/types/content';

const { files } = await readContent();
const bank = JSON.parse(files.find(file => file.file.includes('/banks/'))!.text) as QuestionBank;
const questions = bank.questions;
const question = (type: Question['type']) => structuredClone(questions.find(question => question.type === type)!);

test('single-choice IDs are independent of display order; missing and forged answers cannot pass', () => {
  const q = question('single-choice'); assert(q.type === 'single-choice'); q.choices.reverse();
  assert.deepEqual(evaluateResponse(q, { type: 'single-choice', choiceId: 'recall' }), { complete: true, correct: true });
  assert.deepEqual(evaluateResponse(q, emptyResponse(q)), { complete: false, correct: false });
  assert.equal(evaluateResponse(q, { type: 'single-choice', choiceId: 'discard' }).correct, false);
  assert.throws(() => evaluateResponse(q, { type: 'single-choice', choiceId: 'position-a' }));
});

test('multiple choice requires exact set equality with no duplicate/unknown IDs', () => {
  const q = question('multi-choice');
  for (const choiceIds of [[], ['notebook'], ['notebook', 'calendar', 'compass']]) assert.equal(evaluateResponse(q, { type: 'multi-choice', choiceIds }).correct, false);
  assert.equal(evaluateResponse(q, { type: 'multi-choice', choiceIds: ['calendar', 'notebook'] }).correct, true);
  assert.throws(() => evaluateResponse(q, { type: 'multi-choice', choiceIds: ['notebook', 'notebook'] }));
});

test('blank normalization is explicit, Unicode-aware, and preserves internal spaces and punctuation', () => {
  assert.equal(normalizeAnswer('  E\u0301  ', { trim: true, caseSensitive: false }), 'é');
  assert.equal(normalizeAnswer(' A  B! ', { trim: false, caseSensitive: true }), ' A  B! ');
  const q = question('fill-blanks'); assert(q.type === 'fill-blanks');
  assert.equal(evaluateResponse(q, { type: 'fill-blanks', values: { 'return-day': ' tUeSdAy ' } }).correct, true);
  assert.equal(evaluateResponse(q, { type: 'fill-blanks', values: { 'return-day': 'Tuesday!' } }).correct, false);
  q.blanks.push({ id: 'other', label: 'Other blank', acceptedAnswers: ['Exact'], normalization: { trim: false, caseSensitive: true } });
  assert.deepEqual(evaluateResponse(q, { type: 'fill-blanks', values: { 'return-day': 'Tuesday' } }), { complete: false, correct: false });
  assert.equal(evaluateResponse(q, { type: 'fill-blanks', values: { 'return-day': 'Tuesday', other: 'exact' } }).correct, false);
  assert.throws(() => evaluateResponse(q, { type: 'fill-blanks', values: { unexpected: 'Tuesday' } }));
});

test('dropdown requires every slot and rejects extra or foreign option IDs', () => {
  const q = question('dropdown'); assert(q.type === 'dropdown');
  assert.equal(evaluateResponse(q, { type: 'dropdown', values: { 'next-step': 'recall-step' } }).correct, true);
  assert.deepEqual(evaluateResponse(q, emptyResponse(q)), { complete: false, correct: false });
  assert.throws(() => evaluateResponse(q, { type: 'dropdown', values: { 'next-step': 'missing' } }));
  q.slots.push({ ...q.slots[0]!, id: 'another-step' });
  assert.equal(evaluateResponse(q, { type: 'dropdown', values: { 'next-step': 'recall-step' } }).correct, false);
});

test('invalid keys cannot give feedback, including normalized duplicate accepted answers', () => {
  const single = question('single-choice'); assert(single.type === 'single-choice'); single.correctChoiceId = 'missing';
  assert(!validQuestionKey(single)); assert.throws(() => correctAnswerText(single));
  const blank = question('fill-blanks'); assert(blank.type === 'fill-blanks'); blank.blanks[0]!.acceptedAnswers = ['Tuesday', ' tuesday '];
  assert(!validQuestionKey(blank));
  const dropdown = question('dropdown'); assert(dropdown.type === 'dropdown'); dropdown.slots[0]!.options[1]!.id = dropdown.slots[0]!.options[0]!.id;
  assert(!validQuestionKey(dropdown));
});

test('prototype-named slot IDs do not inherit answers and feedback displays text rather than positions', () => {
  const q = question('dropdown'); assert(q.type === 'dropdown'); q.slots[0]!.id = 'constructor';
  assert.deepEqual(evaluateResponse(q, emptyResponse(q)), { complete: false, correct: false });
  assert.deepEqual(correctAnswerText(q), ['Step after reading: Recall']);
});

test('reviewer state is isolated by revision and visit, cloned, and bounded', () => {
  const store = createReviewerSessions();
  const progress = store.read('sample-reviewer', 2); progress.read = true; progress.sectionId = 'routine-plan'; store.write(progress);
  progress.read = false;
  assert.equal(store.read('sample-reviewer', 2).read, true);
  assert.equal(store.read('sample-reviewer', 3).read, false);
  assert.equal(createReviewerSessions().read('sample-reviewer', 2).read, false);
  for (let i = 0; i < 21; i++) store.write({ ...store.read(`reviewer-${i}`, 1), read: true });
  assert.equal(store.read('sample-reviewer', 2).read, false);
});
