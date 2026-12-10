import type { Attempt } from '../engine/attempt';
import { scoreAttempt } from '../engine/attempt';
import { evaluateResponse, validQuestionKey } from '../engine/answers';
import { isSafeMediaPath, httpsUrl } from '../content/paths';
import { validPracticeSnapshot } from '../engine/practice';

export const guestOwner = 'guest:local';
export interface AttemptV1 { storageVersion: 1; ownerKey: string; recordRevision: number; updatedAt: number; contentFormatVersion: '1.0.0'; attempt: Attempt }
export interface ReadProgress { storageVersion: 1; ownerKey: string; reviewerId: string; revision: number; sectionId: string | null; scrollOffset: number; read: boolean; updatedAt: number }
export interface Quarantined { key: string; ownerKey: string; reason: string; raw: unknown }
const canonical = (value: unknown): unknown => Array.isArray(value) ? value.map(canonical) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, canonical(item)])) : value;
export const same = (left: unknown, right: unknown) => JSON.stringify(canonical(left)) === JSON.stringify(canonical(right));
export function freezeRecord<T>(value: T): T { if (value && typeof value === 'object' && !Object.isFrozen(value)) { Object.values(value).forEach(freezeRecord); Object.freeze(value); } return value; }
/** Never reinterpret an unknown engine or change a historical grade to fit current content. */
export async function validateRecord(raw: unknown, ownerKey: string): Promise<AttemptV1> {
  const { default: validate } = await import('../content/generated/attempt.schema-validator.js');
  if (!validate(raw)) throw new Error('Unsupported or damaged saved study session.');
  const record = raw as AttemptV1, attempt = record.attempt, count = attempt.questions.length;
  if (attempt.kind === 'practice-exam' ? !validPracticeSnapshot(attempt) : attempt.practice !== undefined) throw new Error('The saved practice selection is inconsistent.');
  if (record.ownerKey !== ownerKey || attempt.currentIndex >= count || attempt.committedCount > count) throw new Error('Invalid saved owner or question position.');
  const ids = attempt.questions.map(item => item.question.id);
  if (new Set(ids).size !== count || Object.keys(attempt.responses).some(id => !ids.includes(id)) || attempt.flags.some(id => !ids.includes(id)) || (!attempt.settings.allowFlag && attempt.flags.length)) throw new Error('Invalid saved answer references.');
  if (attempt.status === 'active' ? attempt.endedAt !== undefined || attempt.result !== undefined || attempt.committedCount >= count : attempt.endedAt === undefined) throw new Error('Invalid saved session state.');
  if (attempt.status === 'submitted' ? attempt.committedCount !== count || !same(attempt.result, scoreAttempt(attempt)) : attempt.result !== undefined) throw new Error('The saved grade or submission is inconsistent.');
  if (attempt.status !== 'submitted' && (attempt.settings.navigation === 'forward-only' ? attempt.currentIndex !== attempt.committedCount : attempt.committedCount !== 0)) throw new Error('Invalid saved answer locks.');
  const { restrictedMarkdown } = await import('../content/markdown');
  for (const { question, sources } of attempt.questions) {
    const sourceIds = new Set(sources.map(source => source.id));
    if (!validQuestionKey(question) || sourceIds.size !== sources.length || !question.sourceIds.length || question.sourceIds.some(id => !sourceIds.has(id)) || sources.some(source => source.url && !httpsUrl(source.url)) || (question.media ?? []).some(media => !isSafeMediaPath(media.src) || !sourceIds.has(media.sourceId) || (media.decorative ? media.alt !== '' : !media.alt.trim()))) throw new Error('The saved question snapshot is damaged.');
    restrictedMarkdown(question.prompt); restrictedMarkdown(question.explanation);
    if (Object.hasOwn(attempt.responses, question.id)) evaluateResponse(question, attempt.responses[question.id]!);
  }
  scoreAttempt(attempt);
  return freezeRecord(structuredClone(record));
}
export function checkRevision(previous: AttemptV1 | undefined, next: AttemptV1, expected: number) {
  if ((previous?.recordRevision ?? 0) !== expected || next.recordRevision !== expected + 1) throw new Error('A newer saved version exists. Reload to resume it, or export your current copy.');
  if (!previous) return;
  const before = previous.attempt, after = next.attempt;
  if (before.status !== 'active') throw new Error('A completed or abandoned session cannot be overwritten.');
  for (const field of ['kind', 'practice', 'id', 'definitionId', 'definitionRevision', 'subjectId', 'year', 'title', 'engineVersion', 'selectionVersion', 'seed', 'settings', 'questions', 'startedAt'] as const) if (!same(before[field], after[field])) throw new Error('The saved snapshot cannot change.');
  if (after.committedCount < before.committedCount || after.clock.elapsed < before.clock.elapsed || (before.clock.uncertain && !after.clock.uncertain)) throw new Error('Saved locks and elapsed time cannot move backward.');
  for (const item of before.questions.slice(0, before.committedCount)) if (!same(before.responses[item.question.id], after.responses[item.question.id])) throw new Error('A committed answer cannot change.');
}
export function validRead(raw: unknown, owner: string): raw is ReadProgress {
  if (!raw || typeof raw !== 'object') return false;
  const value = raw as ReadProgress;
  return value.storageVersion === 1 && value.ownerKey === owner && /^[a-z][a-z0-9-]*$/.test(value.reviewerId) && Number.isSafeInteger(value.revision) && value.revision > 0 && (value.sectionId === null || typeof value.sectionId === 'string') && Number.isFinite(value.scrollOffset) && value.scrollOffset >= 0 && typeof value.read === 'boolean' && Number.isFinite(value.updatedAt);
}
