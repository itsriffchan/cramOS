import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { loadValidatedContent, projectRoot, readContent } from '../../scripts/content-files';
import { validateContent as validateDocuments } from '../../src/content/validation';
import type { ContentDocument, ContentFile, QuestionBank, Reviewer } from '../../src/types/content';

const { files, mediaPaths } = await readContent();
const validateContent = (input: ContentFile[], paths: ReadonlySet<string> = new Set()) => validateDocuments(input, new Set([...mediaPaths, ...paths]));
// These mutation tests target the five examples documented in DATA_FORMAT.
const exampleIds: Record<ContentDocument['kind'], string> = {
  subject: 'sample-study-skills',
  reviewer: 'sample-reviewer',
  'question-bank': 'sample-bank',
  assessment: 'sample-assessment',
  'practice-exam': 'sample-practice',
};
function changed(kind: ContentDocument['kind'], change: (doc: ContentDocument) => void): ContentFile[] {
  return files.map(file => {
    const doc = JSON.parse(file.text) as ContentDocument;
    if (doc.kind !== kind || doc.id !== exampleIds[kind]) return { ...file };
    change(doc);
    return { ...file, text: JSON.stringify(doc) };
  });
}
function issuesAfter(kind: ContentDocument['kind'], change: (doc: ContentDocument) => void) {
  return validateContent(changed(kind, change)).issues;
}
function bankChange(change: (doc: QuestionBank) => void) {
  return issuesAfter('question-bank', doc => { assert.equal(doc.kind, 'question-bank'); if (doc.kind === 'question-bank') change(doc); });
}
function reviewerChange(change: (doc: Reviewer) => void) {
  return issuesAfter('reviewer', doc => { if (doc.kind === 'reviewer') change(doc); });
}

test('the whole catalog validates and each documented example matches its authored file', async () => {
  const result = await loadValidatedContent();
  assert.deepEqual(result.issues, []);
  const markdown = await readFile(path.join(projectRoot, 'docs/DATA_FORMAT.md'), 'utf8');
  const examples = [...markdown.matchAll(/```json\s*\n([\s\S]*?)```/g)].map(match => JSON.parse(match[1]!));
  assert.equal(examples.length, 5);
  for (const example of examples) assert.deepEqual(result.entries.find(entry => entry.document.id === example.id)?.document, example);
});

test('rejects duplicate JSON properties including escaped duplicate names', () => {
  const result = validateContent([{ file: 'duplicate.json', text: '{"kind":"subject","ki\\u006ed":"reviewer"}' }]);
  assert(result.issues.some(issue => issue.code === 'DUPLICATE_KEY' && issue.pointer === '/kind'));
});

test('rejects comments, trailing commas, empty files and invalid JSON', () => {
  for (const text of ['{"kind":"subject",}', '// comment\n{}', '', '{']) {
    assert(validateContent([{ file: 'invalid.json', text }]).issues.some(issue => issue.code === 'JSON_PARSE'));
  }
});

test('rejects unknown kinds without consulting object prototypes', () => {
  for (const kind of ['constructor', '__proto__', 'unknown']) {
    assert.equal(validateContent([{ file: 'unknown.json', text: JSON.stringify({ kind }) }]).issues[0]?.code, 'UNKNOWN_KIND');
  }
});

test('rejects unsupported versions, unknown fields and unsafe integer revisions', () => {
  for (const field of [{ formatVersion: '2.0.0' }, { unknown: true }, { revision: Number.MAX_SAFE_INTEGER + 1 }]) {
    assert(issuesAfter('subject', doc => Object.assign(doc, field)).some(issue => issue.code === 'SCHEMA'));
  }
});

test('validates optional authored course codes without changing subject identity', () => {
  for (const code of ['GED0001', 'CCS1234', 'CS0420', undefined]) {
    assert.deepEqual(issuesAfter('subject', doc => {
      if (doc.kind === 'subject') {
        if (code === undefined) delete doc.courseCode;
        else doc.courseCode = code;
      }
    }), []);
  }
  for (const code of ['ged0001', 'CS12', 'CCS 1234', 'CS####']) {
    assert(issuesAfter('subject', doc => Object.assign(doc, { courseCode: code })).some(issue => issue.pointer === '/courseCode'));
  }
});

test('rejects duplicate IDs across documents, topics and questions', () => {
  assert(bankChange(bank => { bank.questions[0]!.id = 'sample-recall'; }).some(issue => issue.code === 'DUPLICATE_ID'));
  assert(issuesAfter('reviewer', doc => { doc.id = 'sample-study-skills'; }).some(issue => issue.code === 'DUPLICATE_ID'));
});

test('rejects missing subjects, invalid topics and broken reviewer self-check IDs', () => {
  assert(reviewerChange(doc => { doc.subjectId = 'missing'; }).some(issue => issue.pointer === '/subjectId'));
  assert(bankChange(doc => { doc.questions[0]!.topicIds = ['missing']; }).some(issue => issue.pointer === '/questions/0/topicIds/0'));
  assert(reviewerChange(doc => { doc.sections[0]!.selfCheckQuestionIds = ['missing']; }).some(issue => issue.pointer === '/sections/0/selfCheckQuestionIds/0'));
});

test('rejects cross-subject assessment and reviewer question references', () => {
  const otherSubject = JSON.parse(files.find(file => JSON.parse(file.text).kind === 'subject')!.text);
  otherSubject.id = 'other-subject';
  otherSubject.topics = [{ id: 'other-topic', title: 'Other topic' }];
  const extra = { file: 'other-subject.json', text: JSON.stringify(otherSubject) };
  const assessment = changed('assessment', doc => { if (doc.kind === 'assessment') doc.subjectId = 'other-subject'; });
  assert(validateContent([...assessment, extra]).issues.some(issue => issue.pointer.startsWith('/selection/questionIds/')));
  const reviewer = changed('reviewer', doc => { if (doc.kind === 'reviewer') { doc.subjectId = 'other-subject'; doc.topicIds = ['other-topic']; } });
  assert(validateContent([...reviewer, extra]).issues.some(issue => issue.pointer.includes('selfCheckQuestionIds')));
});

test('choice errors identify exact scalar/array answer fields', () => {
  const single = bankChange(doc => { const q = doc.questions[0]!; if (q.type === 'single-choice') q.correctChoiceId = 'missing'; });
  assert(single.some(issue => issue.code === 'UNKNOWN_CHOICE' && issue.pointer === '/questions/0/correctChoiceId'));
  const multi = bankChange(doc => { const q = doc.questions[1]!; if (q.type === 'multi-choice') q.correctChoiceIds = ['missing']; });
  assert(multi.some(issue => issue.code === 'UNKNOWN_CHOICE' && issue.pointer === '/questions/1/correctChoiceIds/0'));
  const dropdown = bankChange(doc => { const q = doc.questions[3]!; if (q.type === 'dropdown') q.slots[0]!.correctOptionId = 'missing'; });
  assert(dropdown.some(issue => issue.pointer === '/questions/3/slots/0/correctOptionId'));
});

test('rejects duplicate local choice IDs and duplicate normalized fill-blank keys', () => {
  assert(bankChange(doc => { const q = doc.questions[0]!; if (q.type === 'single-choice') q.choices[1]!.id = q.choices[0]!.id; }).some(issue => issue.code === 'DUPLICATE_ID'));
  assert(bankChange(doc => { const q = doc.questions[2]!; if (q.type === 'fill-blanks') q.blanks[0]!.acceptedAnswers = ['Tuesday', ' tuesday ']; }).some(issue => issue.code === 'DUPLICATE_ANSWER'));
  assert(bankChange(doc => { const q = doc.questions[2]!; if (q.type === 'fill-blanks') q.blanks[0]!.acceptedAnswers = ['é', 'e\u0301']; }).some(issue => issue.code === 'DUPLICATE_ANSWER'));
});

test('rejects duplicated reviewer block IDs across sections', () => {
  assert(reviewerChange(doc => { doc.sections[1]!.blocks[0]!.id = doc.sections[0]!.blocks[0]!.id; }).some(issue => issue.code === 'DUPLICATE_ID'));
});

test('rejects uncited questions and unresolved source IDs', () => {
  assert(bankChange(doc => { doc.questions[0]!.sourceIds = []; }).some(issue => issue.code === 'SCHEMA'));
  assert(bankChange(doc => { doc.questions[0]!.sourceIds = ['missing']; }).some(issue => issue.pointer === '/questions/0/sourceIds/0'));
});

test('rejects raw HTML, inline images, unsafe links and skipped headings', () => {
  for (const body of ['<script>alert(1)</script>', '![caption](https://example.com/image.png)', '[link](javascript:alert)', '# Wrong level', '#### Skipped']) {
    assert(reviewerChange(doc => { doc.sections[0]!.blocks[0]!.body = body; }).some(issue => ['UNSUPPORTED_MARKDOWN', 'UNSAFE_LINK', 'HEADING_LEVEL'].includes(issue.code)), body);
  }
});

test('allows literal HTML examples inside fenced code and safe HTTPS links', () => {
  assert.deepEqual(reviewerChange(doc => { doc.sections[0]!.blocks[0]!.body = '```html\n<script>example</script>\n```\n\n[Source](https://example.com)'; }), []);
});

test('validates media accessibility, source, existence and encoded traversal', () => {
  const withMedia = (src: string, alt = 'Diagram', decorative = false) => changed('question-bank', doc => {
    if (doc.kind === 'question-bank') doc.questions[0]!.media = [{ id: 'diagram', type: 'image', src, alt, decorative, sourceId: 'sample-bank-source', width: 100, height: 100 }];
  });
  const safe = '/content/media/diagram.png';
  assert.deepEqual(validateContent(withMedia(safe), new Set([safe])).issues, []);
  assert(validateContent(withMedia(safe)).issues.some(issue => issue.code === 'MISSING_MEDIA'));
  assert(validateContent(withMedia(safe, ''), new Set([safe])).issues.some(issue => issue.code === 'MEDIA_ALT'));
  assert(validateContent(withMedia(safe, 'Not decorative', true), new Set([safe])).issues.some(issue => issue.code === 'MEDIA_ALT'));
  for (const src of ['/content/media/../private.png', '/content/media/%2e%2e/private.png', '/content/media/%252e%252e/file.png', '/content/media/a%2fb.png', '/content/media/a\\b.png', '/content/media/image.png?x=1']) {
    assert(validateContent(withMedia(src)).issues.some(issue => issue.code === 'UNSAFE_MEDIA_PATH'), src);
  }
});

test('enforces generated count bounds, bank ownership, filters and shuffled order', () => {
  const mutate = (change: (doc: Extract<ContentDocument, {kind:'practice-exam'}>) => void) => issuesAfter('practice-exam', doc => { if (doc.kind === 'practice-exam') change(doc); });
  assert(mutate(doc => { doc.selection.count.min = 5; }).some(issue => issue.code === 'COUNT_RANGE'));
  assert(mutate(doc => { doc.selection.bankIds = ['missing']; }).some(issue => issue.code === 'BROKEN_REFERENCE'));
  assert(mutate(doc => { doc.selection.filters.tags = ['missing']; }).some(issue => issue.code === 'INSUFFICIENT_POOL'));
  assert(mutate(doc => { doc.settings.questionOrder = 'authored'; }).some(issue => issue.code === 'GENERATED_ORDER'));
  // The suggested count may be clamped at setup; it is not an authoring error.
  assert.deepEqual(mutate(doc => { doc.selection.count.default = 20; }), []);
});

test('requires explicit elapsed timing, reveal-after-submit and complete settings', () => {
  for (const values of [{ timing: { mode: 'countdown', pauseAllowed: false } }, { reveal: { answers: 'immediate', explanations: 'after-submit' } }, { scoring: { method: 'partial', passingPercent: 75 } }]) {
    assert(issuesAfter('assessment', doc => Object.assign(doc, { settings: { ...(doc.kind === 'assessment' ? doc.settings : {}), ...values } })).some(issue => issue.code === 'SCHEMA'));
  }
});
