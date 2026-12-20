'use strict';

// Planning-only checks. This is not the future content/schema validator or a UI test.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const files = [
  'docs/REQUIREMENTS.md', 'docs/DESIGN.md', 'docs/DATA_FORMAT.md',
  'docs/ARCHITECTURE.md', 'docs/IMPLEMENTATION_PLAN.md', 'docs/RELEASE_CHECKS.md',
  'docs/REVIEWER_LIBRARY_PLAN.md', 'AGENTS.md', 'CONTRIBUTING.md', 'README.md'
];
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
let linkCount = 0;
for (const file of files) {
  const markdown = read(file);
  assert(markdown.includes('CramOS'), `${file}: missing project name`);
  for (const [, raw] of markdown.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    if (/^(https?:|mailto:)/.test(raw)) continue;
    const target = raw.split('#')[0];
    if (!target) continue;
    const resolved = path.resolve(root, path.dirname(file), target);
    assert(fs.existsSync(resolved), `${file}: broken link ${raw}`);
    assert(!path.relative(root, resolved).startsWith('..'), `${file}: link outside project`);
    linkCount++;
  }
}

const fixture = [...read('docs/DATA_FORMAT.md').matchAll(/```json\s*\n([\s\S]*?)```/g)]
  .map((match, index) => {
    try { return JSON.parse(match[1]); }
    catch (error) { throw new Error(`Fixture ${index + 1}: ${error.message}`); }
  });
assert.equal(fixture.length, 5, 'Expected exactly five complete authored examples');
const byKind = Object.fromEntries(fixture.map(doc => [doc.kind, doc]));
const kinds = ['subject', 'reviewer', 'question-bank', 'assessment', 'practice-exam'];
for (const kind of kinds) assert(byKind[kind], `Missing ${kind}`);
const subject = byKind.subject, bank = byKind['question-bank'], reviewer = byKind.reviewer;
const assessment = byKind.assessment, practice = byKind['practice-exam'];
const idPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const seen = new Set();
function register(id, label) {
  assert.equal(typeof id, 'string', `${label}: ID must be a string`);
  assert(idPattern.test(id), `${label}: invalid ID ${id}`);
  assert(!seen.has(id), `${label}: duplicate global ID ${id}`);
  seen.add(id);
}
function unique(values, label) {
  assert(Array.isArray(values), `${label}: expected array`);
  assert.equal(new Set(values).size, values.length, `${label}: duplicate values`);
}
function nonempty(value, label) {
  assert.equal(typeof value, 'string', `${label}: expected text`);
  assert(value.trim(), `${label}: empty text`);
}
function positiveInteger(value, label) {
  assert(Number.isSafeInteger(value) && value > 0, `${label}: expected positive safe integer`);
}
function refs(values, ids, label) {
  unique(values, label);
  for (const value of values) assert(ids.has(value), `${label}: unresolved ${value}`);
}
for (const doc of fixture) {
  register(doc.id, doc.kind);
  assert.equal(doc.formatVersion, '1.0.0');
  positiveInteger(doc.revision, doc.id);
  nonempty(doc.title, doc.id);
  if (doc.kind !== 'subject') assert.equal(doc.subjectId, subject.id, `${doc.id}: subject mismatch`);
}
unique(subject.yearLevels, 'yearLevels');
assert(subject.yearLevels.length > 0 && subject.yearLevels.every(year => [1, 2, 3].includes(year)));
const topics = new Set();
for (const topic of subject.topics) { register(topic.id, 'topic'); topics.add(topic.id); nonempty(topic.title, topic.id); }
assert(topics.size > 0);
function sourcesFor(doc) {
  const ids = new Set();
  for (const source of doc.sources ?? []) {
    assert(idPattern.test(source.id));
    assert(!ids.has(source.id), `${doc.id}: duplicate source ID`);
    ids.add(source.id);
    for (const field of ['title', 'attribution', 'license']) nonempty(source[field], `${doc.id}: source ${field}`);
    assert(['original', 'licensed', 'public-domain', 'permission-granted'].includes(source.permission));
    if (source.url) assert(source.url.startsWith('https://'));
  }
  return ids;
}
const bankSources = sourcesFor(bank), reviewerSources = sourcesFor(reviewer);
assert(bank.questions.length > 0);
const questions = new Map(), supported = new Set(['single-choice', 'multi-choice', 'fill-blanks', 'dropdown']);
for (const question of bank.questions) {
  register(question.id, 'question'); questions.set(question.id, question);
  assert(supported.has(question.type));
  refs(question.topicIds, topics, question.id + ': topics');
  assert(question.topicIds.length > 0);
  assert(['easy', 'medium', 'hard'].includes(question.difficulty));
  nonempty(question.prompt, question.id + ': prompt'); nonempty(question.explanation, question.id + ': explanation');
  positiveInteger(question.points, question.id + ': points');
  refs(question.sourceIds, bankSources, question.id + ': sources'); assert(question.sourceIds.length > 0);
  unique(question.tags ?? [], question.id + ': tags');
  const options = (items, label) => {
    assert(items.length >= 2, label + ': fewer than two options');
    const ids = new Set();
    for (const item of items) {
      assert(idPattern.test(item.id) && !ids.has(item.id), label + ': invalid/duplicate option');
      ids.add(item.id); nonempty(item.text, label + ': option text');
    }
    return ids;
  };
  if (question.type === 'single-choice' || question.type === 'multi-choice') {
    const ids = options(question.choices, question.id);
    if (question.type === 'single-choice') assert(ids.has(question.correctChoiceId), question.id + ': bad key');
    else { refs(question.correctChoiceIds, ids, question.id + ': keys'); assert(question.correctChoiceIds.length > 0); }
  }
  if (question.type === 'fill-blanks') {
    assert(question.blanks.length > 0); unique(question.blanks.map(item => item.id), 'blank IDs');
    for (const blank of question.blanks) {
      assert(idPattern.test(blank.id)); nonempty(blank.label, 'blank label');
      assert.equal(typeof blank.normalization.trim, 'boolean');
      assert.equal(typeof blank.normalization.caseSensitive, 'boolean');
      assert(blank.acceptedAnswers.length > 0);
      const normalized = blank.acceptedAnswers.map(answer => {
        nonempty(answer, 'blank key'); let value = answer.normalize('NFC');
        if (blank.normalization.trim) value = value.trim();
        if (!blank.normalization.caseSensitive) value = value.toLowerCase();
        nonempty(value, 'normalized key'); return value;
      });
      unique(normalized, 'normalized keys');
    }
  }
  if (question.type === 'dropdown') {
    assert(question.slots.length > 0); unique(question.slots.map(item => item.id), 'slot IDs');
    for (const slot of question.slots) {
      assert(idPattern.test(slot.id)); nonempty(slot.label, 'slot label');
      assert(options(slot.options, slot.id).has(slot.correctOptionId), slot.id + ': bad key');
    }
  }
}
assert.deepEqual(new Set(bank.questions.map(question => question.type)), supported, 'All four types should be illustrated');
refs(reviewer.topicIds, topics, 'reviewer topics'); assert(reviewer.sections.length >= 2);
const reviewerIds = [];
for (const section of reviewer.sections) {
  reviewerIds.push(section.id); nonempty(section.heading, 'section heading'); assert(section.blocks.length > 0);
  refs(section.selfCheckQuestionIds ?? [], new Set(questions.keys()), 'self-checks');
  for (const block of section.blocks) {
    reviewerIds.push(block.id); assert(['text', 'example', 'summary'].includes(block.type));
    nonempty(block.body, 'block body'); refs(block.sourceIds ?? [], reviewerSources, 'block sources');
  }
}
unique(reviewerIds, 'reviewer section/block IDs');
assert(reviewerIds.every(id => idPattern.test(id)));
assert.equal(assessment.selection.strategy, 'fixed');
assert(assessment.selection.questionIds.length >= 1 && assessment.selection.questionIds.length <= 200);
refs(assessment.selection.questionIds, new Set(questions.keys()), 'assessment IDs');
assert.equal(practice.selection.strategy, 'generated');
refs(practice.selection.bankIds, new Set([bank.id]), 'practice banks');
const filters = practice.selection.filters, count = practice.selection.count;
refs(filters.topicIds, topics, 'practice topics');
refs(filters.difficulties, new Set(['easy', 'medium', 'hard']), 'practice difficulties');
refs(filters.questionTypes, supported, 'practice types');
refs(filters.tags, new Set(bank.questions.flatMap(question => question.tags ?? [])), 'practice tags');
assert([count.min, count.max, count.default].every(Number.isSafeInteger));
assert(1 <= count.min && count.min <= count.default && count.default <= count.max && count.max <= 50);
const eligible = bank.questions.filter(question =>
  (!filters.topicIds.length || question.topicIds.some(topic => filters.topicIds.includes(topic))) &&
  (!filters.difficulties.length || filters.difficulties.includes(question.difficulty)) &&
  (!filters.questionTypes.length || filters.questionTypes.includes(question.type)) &&
  filters.tags.every(tag => (question.tags ?? []).includes(tag))
);
assert(eligible.length >= count.default, 'Fixture default count exceeds eligible pool');
for (const definition of [assessment, practice]) {
  const settings = definition.settings;
  assert.equal(settings.presentation, 'single');
  assert(['authored', 'shuffled'].includes(settings.questionOrder));
  if (definition.kind === 'practice-exam') assert.equal(settings.questionOrder, 'shuffled');
  for (const field of ['shuffleChoices', 'allowExamMode', 'allowSkip', 'allowFlag']) assert.equal(typeof settings[field], 'boolean');
  assert(['free', 'forward-only'].includes(settings.navigation));
  assert.deepEqual(settings.timing, {mode:'elapsed', pauseAllowed:false});
  assert.deepEqual(settings.reveal, {answers:'after-submit', explanations:'after-submit'});
  assert.equal(settings.scoring.method, 'all-or-nothing');
  assert(Number.isFinite(settings.scoring.passingPercent) && settings.scoring.passingPercent >= 0 && settings.scoring.passingPercent <= 100);
  assert.equal(settings.retakes, 'unlimited');
}

const html = read('mockup/index.html');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
const staticHtml = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
const htmlIds = [...staticHtml.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const templateIds = new Set(scripts.flatMap(match => [...match[1].matchAll(/\bid="([^"]+)"/g)].map(id => id[1])));
unique(htmlIds, 'HTML IDs');
for (const [, target] of staticHtml.matchAll(/\b(?:href|aria-controls)="#?([^"\s]+)"/g)) {
  assert(htmlIds.includes(target), `HTML: unresolved target ${target}`);
}
for (const [, target] of staticHtml.matchAll(/\baria-(?:labelledby|describedby)="([^"]+)"/g)) {
  for (const id of target.split(/\s+/)) assert(htmlIds.includes(id) || templateIds.has(id), `HTML: unresolved accessible label ${id}`);
}
assert(!/<(?:script|link|img)\b[^>]*(?:src|href)="https?:/i.test(html), 'Mockup must not fetch remote dependencies');
assert(scripts.length > 0, 'Expected inline mockup scripts');
scripts.forEach((script, index) => new vm.Script(script[1], {filename:`mockup/index.html inline script ${index + 1}`}));
for (const year of [1, 2, 3]) assert(html.includes(`data-year="${year}"`));
assert(html.includes('prefers-reduced-motion'));
console.log(`PASS: ${files.length} Markdown files, ${linkCount} local links, five JSON examples, ${questions.size} questions/all four types, resolved fixture references, HTML IDs and inline JavaScript syntax.`);
console.log('Not checked by this planning checker: browser rendering, interactive behavior, accessibility conformance, schema execution, auth/sync, application build or performance.');
