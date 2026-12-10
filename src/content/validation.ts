import Ajv2020 from 'ajv/dist/2020.js';
import { parseTree, printParseErrorCode, type Node as JsonNode, type ParseError } from 'jsonc-parser';
import { marked, type Token } from 'marked';
import common from '../../schemas/common.schema.json';
import subjectSchema from '../../schemas/subject.schema.json';
import reviewerSchema from '../../schemas/reviewer.schema.json';
import bankSchema from '../../schemas/question-bank.schema.json';
import definitionSchema from '../../schemas/study-definition.schema.json';
import type { ContentDocument, ContentEntry, ContentFile, ContentIssue, Media, Question, Source, Subject } from '../types/content';

const ajv = new Ajv2020({ allErrors: true, strict: true });
for (const schema of [common, subjectSchema, reviewerSchema, bankSchema, definitionSchema]) ajv.addSchema(schema);
const schemaIds = new Map([
  ['subject', subjectSchema.$id], ['reviewer', reviewerSchema.$id], ['question-bank', bankSchema.$id],
  ['assessment', definitionSchema.$id], ['practice-exam', definitionSchema.$id],
]);
const escapePointer = (value: string) => value.replaceAll('~', '~0').replaceAll('/', '~1');
export interface ValidationResult { entries: ContentEntry[]; issues: ContentIssue[] }

export function isSafeMediaPath(value: string): boolean {
  try {
    const decoded = decodeURIComponent(value);
    return decoded.startsWith('/content/media/') && !/%(?:2f|5c)/i.test(value) && !/[\\%?#\u0000-\u001f]/.test(decoded)
      && decoded.slice(1).split('/').every(segment => segment !== '' && segment !== '.' && segment !== '..');
  } catch { return false; }
}

export function validateContent(files: ContentFile[], mediaPaths: ReadonlySet<string> = new Set()): ValidationResult {
  const issues: ContentIssue[] = [], entries: ContentEntry[] = [];
  const issue = (file: string, pointer: string, code: string, message: string) => issues.push({ file, pointer, code, message });

  for (const { file, text } of files) {
    const errors: ParseError[] = [];
    const tree = parseTree(text, errors, { disallowComments: true, allowTrailingComma: false, allowEmptyContent: false });
    if (!tree || errors.length) {
      for (const error of errors) issue(file, '', 'JSON_PARSE', `${printParseErrorCode(error.error)} at offset ${error.offset}; use strict JSON without comments or trailing commas.`);
      if (!errors.length) issue(file, '', 'JSON_PARSE', 'Expected a JSON document.');
      continue;
    }
    let duplicate = false;
    function checkKeys(node: JsonNode, pointer: string) {
      if (node.type === 'object') {
        const keys = new Set<string>();
        for (const property of node.children ?? []) {
          const key = String(property.children?.[0]?.value);
          const next = `${pointer}/${escapePointer(key)}`;
          if (keys.has(key)) { duplicate = true; issue(file, next, 'DUPLICATE_KEY', `Remove the repeated JSON property "${key}".`); }
          keys.add(key);
          const value = property.children?.[1];
          if (value) checkKeys(value, next);
        }
      } else if (node.type === 'array') node.children?.forEach((child, index) => checkKeys(child, `${pointer}/${index}`));
    }
    checkKeys(tree, '');
    if (duplicate) continue;
    const parsed: unknown = JSON.parse(text);
    const kind = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>).kind : undefined;
    const schemaId = typeof kind === 'string' ? schemaIds.get(kind) : undefined;
    if (!schemaId) { issue(file, '/kind', 'UNKNOWN_KIND', 'Use subject, reviewer, question-bank, assessment or practice-exam.'); continue; }
    const validate = ajv.getSchema<ContentDocument>(schemaId);
    if (!validate) throw new Error(`Missing compiled content schema: ${schemaId}`);
    if (!validate(parsed)) {
      for (const error of validate.errors ?? []) {
        issue(file, error.instancePath, 'SCHEMA', `${error.message ?? 'Invalid value'} (${JSON.stringify(error.params)}); see DATA_FORMAT.md.`);
      }
      continue;
    }
    // The complete structural schema has succeeded; semantic checks follow below.
    entries.push({ file, document: parsed as ContentDocument });
  }

  const globalIds = new Map<string, string>();
  const subjects = new Map<string, Subject>();
  const banks = new Map(entries.flatMap(entry => entry.document.kind === 'question-bank' ? [[entry.document.id, entry.document] as const] : []));
  const questions = new Map<string, { question: Question; subjectId: string }>();
  function register(file: string, pointer: string, id: string) {
    const previous = globalIds.get(id);
    if (previous) issue(file, pointer, 'DUPLICATE_ID', `ID "${id}" is already defined at ${previous}; use a globally unique ID.`);
    else globalIds.set(id, `${file}#${pointer}`);
  }
  for (const { file, document: doc } of entries) {
    register(file, '/id', doc.id);
    if (doc.kind === 'subject') {
      subjects.set(doc.id, doc);
      doc.topics.forEach((topic, index) => register(file, `/topics/${index}/id`, topic.id));
    }
    if (doc.kind === 'question-bank') doc.questions.forEach((question, index) => {
      register(file, `/questions/${index}/id`, question.id);
      questions.set(question.id, { question, subjectId: doc.subjectId });
    });
  }

  function localIds(file: string, pointer: string, items: { id: string }[]) {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      if (seen.has(item.id)) issue(file, `${pointer}/${index}/id`, 'DUPLICATE_ID', `Use a unique local ID instead of repeated "${item.id}".`);
      seen.add(item.id);
    });
    return seen;
  }
  function reference(file: string, pointer: string, id: string, allowed: ReadonlySet<string>, code = 'BROKEN_REFERENCE') {
    if (!allowed.has(id)) issue(file, pointer, code, `"${id}" does not resolve here; use an existing ID in the same subject/document.`);
  }
  function references(file: string, pointer: string, ids: string[], allowed: ReadonlySet<string>, code = 'BROKEN_REFERENCE') {
    ids.forEach((id, index) => reference(file, `${pointer}/${index}`, id, allowed, code));
  }
  function markdown(file: string, pointer: string, body: string, baseDepth: number, parentHeadings: string[] = []) {
    let previousDepth = baseDepth;
    const unsupported = new Set(['html', 'image', 'table', 'blockquote', 'del', 'hr']);
    marked.walkTokens(marked.lexer(body), (token: Token) => {
      if (unsupported.has(token.type)) issue(file, pointer, 'UNSUPPORTED_MARKDOWN', `Remove ${token.type}; use supported Markdown and structured media.`);
      if (token.type === 'link' && 'href' in token) {
        try { if (new URL(token.href as string).protocol !== 'https:') throw new Error(); }
        catch { issue(file, pointer, 'UNSAFE_LINK', 'Use an absolute HTTPS link.'); }
      }
      if (token.type === 'heading' && 'depth' in token) {
        const depth = token.depth as number;
        if (depth < 2 || depth > 4 || depth > previousDepth + 1) issue(file, pointer, 'HEADING_LEVEL', 'Use h2–h4 without skipping heading levels.');
        if (parentHeadings.some(heading => heading.trim().toLowerCase() === String(token.text).trim().toLowerCase())) issue(file, pointer, 'DUPLICATE_HEADING', 'Do not repeat the enclosing section/block heading in its body.');
        previousDepth = depth;
      }
    });
  }
  function sources(file: string, items: Source[]) {
    const ids = localIds(file, '/sources', items);
    items.forEach((source, index) => {
      if (source.url) {
        try { if (new URL(source.url).protocol !== 'https:') throw new Error(); }
        catch { issue(file, `/sources/${index}/url`, 'UNSAFE_LINK', 'Provide a valid absolute HTTPS source URL.'); }
      }
    });
    return ids;
  }
  function media(file: string, pointer: string, items: Media[], sourceIds: Set<string>) {
    localIds(file, pointer, items);
    items.forEach((item, index) => {
      const at = `${pointer}/${index}`;
      if (item.decorative ? item.alt !== '' : !item.alt.trim()) issue(file, `${at}/alt`, 'MEDIA_ALT', 'Decorative images need empty alt; informative images need meaningful text.');
      reference(file, `${at}/sourceId`, item.sourceId, sourceIds);
      if (!isSafeMediaPath(item.src)) issue(file, `${at}/src`, 'UNSAFE_MEDIA_PATH', 'Use a path inside /content/media/ without traversal, encoded separators, queries or fragments.');
      else if (!mediaPaths.has(decodeURIComponent(item.src))) issue(file, `${at}/src`, 'MISSING_MEDIA', `Add the referenced image file: ${item.src}`);
    });
  }

  for (const { file, document: doc } of entries) {
    if (doc.kind === 'subject') continue;
    const subject = subjects.get(doc.subjectId);
    if (!subject) issue(file, '/subjectId', 'BROKEN_REFERENCE', `Add subject "${doc.subjectId}" or correct subjectId.`);
    const topicIds = new Set(subject?.topics.map(topic => topic.id) ?? []);
    if (doc.kind === 'reviewer') {
      references(file, '/topicIds', doc.topicIds, topicIds);
      const sourceIds = sources(file, doc.sources ?? []);
      const scopedQuestions = new Set([...questions].filter(([, value]) => value.subjectId === doc.subjectId).map(([id]) => id));
      localIds(file, '/sections', doc.sections);
      const blockIds = new Set(doc.sections.map(section => section.id));
      doc.sections.forEach((section, sectionIndex) => {
        const at = `/sections/${sectionIndex}`;
        references(file, `${at}/selfCheckQuestionIds`, section.selfCheckQuestionIds ?? [], scopedQuestions);
        section.blocks.forEach((block, blockIndex) => {
          const blockAt = `${at}/blocks/${blockIndex}`;
          if (blockIds.has(block.id)) issue(file, `${blockAt}/id`, 'DUPLICATE_ID', `Block ID "${block.id}" is repeated within this reviewer.`);
          blockIds.add(block.id);
          references(file, `${blockAt}/sourceIds`, block.sourceIds ?? [], sourceIds);
          media(file, `${blockAt}/media`, block.media ?? [], sourceIds);
          markdown(file, `${blockAt}/body`, block.body, block.heading ? 3 : 2, [section.heading, ...(block.heading ? [block.heading] : [])]);
        });
      });
    } else if (doc.kind === 'question-bank') {
      const sourceIds = sources(file, doc.sources);
      doc.questions.forEach((question, index) => {
        const at = `/questions/${index}`;
        references(file, `${at}/topicIds`, question.topicIds, topicIds);
        references(file, `${at}/sourceIds`, question.sourceIds, sourceIds);
        media(file, `${at}/media`, question.media ?? [], sourceIds);
        markdown(file, `${at}/prompt`, question.prompt, 1);
        markdown(file, `${at}/explanation`, question.explanation, 1);
        if (question.type === 'single-choice' || question.type === 'multi-choice') {
          const choices = localIds(file, `${at}/choices`, question.choices);
          if (question.type === 'single-choice') reference(file, `${at}/correctChoiceId`, question.correctChoiceId, choices, 'UNKNOWN_CHOICE');
          else references(file, `${at}/correctChoiceIds`, question.correctChoiceIds, choices, 'UNKNOWN_CHOICE');
        } else if (question.type === 'fill-blanks') {
          localIds(file, `${at}/blanks`, question.blanks);
          question.blanks.forEach((blank, blankIndex) => {
            const normalized = blank.acceptedAnswers.map(answer => {
              let value = answer.normalize('NFC');
              if (blank.normalization.trim) value = value.trim();
              return blank.normalization.caseSensitive ? value : value.toLowerCase();
            });
            if (new Set(normalized).size !== normalized.length || normalized.some(answer => !answer.trim())) issue(file, `${at}/blanks/${blankIndex}/acceptedAnswers`, 'DUPLICATE_ANSWER', 'Accepted answers must stay nonempty and unique after the declared normalization.');
          });
        } else {
          localIds(file, `${at}/slots`, question.slots);
          question.slots.forEach((slot, slotIndex) => {
            const options = localIds(file, `${at}/slots/${slotIndex}/options`, slot.options);
            reference(file, `${at}/slots/${slotIndex}/correctOptionId`, slot.correctOptionId, options, 'UNKNOWN_CHOICE');
          });
        }
      });
    } else if (doc.kind === 'assessment') {
      const eligible = new Set([...questions].filter(([, value]) => value.subjectId === doc.subjectId).map(([id]) => id));
      references(file, '/selection/questionIds', doc.selection.questionIds, eligible);
    } else {
      const { selection } = doc;
      const allowedBanks = new Set([...banks].filter(([, bank]) => bank.subjectId === doc.subjectId).map(([id]) => id));
      references(file, '/selection/bankIds', selection.bankIds, allowedBanks);
      const pool = selection.bankIds.flatMap(id => allowedBanks.has(id) ? banks.get(id)?.questions ?? [] : []);
      references(file, '/selection/filters/topicIds', selection.filters.topicIds, new Set(pool.flatMap(question => question.topicIds)));
      references(file, '/selection/filters/difficulties', selection.filters.difficulties, new Set(pool.map(question => question.difficulty)));
      references(file, '/selection/filters/questionTypes', selection.filters.questionTypes, new Set(pool.map(question => question.type)));
      references(file, '/selection/filters/tags', selection.filters.tags, new Set(pool.flatMap(question => question.tags ?? [])));
      const { min, max, default: defaultCount } = selection.count;
      if (!(min <= defaultCount && defaultCount <= max)) issue(file, '/selection/count', 'COUNT_RANGE', 'Expected 1 <= min <= default <= max <= 50.');
      const filters = selection.filters;
      const eligible = pool.filter(question =>
        (!filters.topicIds.length || question.topicIds.some(id => filters.topicIds.includes(id))) &&
        (!filters.difficulties.length || filters.difficulties.includes(question.difficulty)) &&
        (!filters.questionTypes.length || filters.questionTypes.includes(question.type)) &&
        filters.tags.every(tag => (question.tags ?? []).includes(tag)));
      if (eligible.length < min) issue(file, '/selection/filters', 'INSUFFICIENT_POOL', `Only ${eligible.length} eligible questions; add questions or lower the minimum ${min}.`);
      if (doc.settings.questionOrder !== 'shuffled') issue(file, '/settings/questionOrder', 'GENERATED_ORDER', 'Generated practice exams require shuffled order.');
    }
  }
  return { entries, issues };
}
