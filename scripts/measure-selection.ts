import assert from 'node:assert/strict';
import { cpus, platform, release, totalmem } from 'node:os';
import { monitorEventLoopDelay, performance } from 'node:perf_hooks';
import { createContentClient } from '../src/content/loader';
import { emptyFilters, generatePractice } from '../src/engine/practice';
import { loadPractice } from '../src/features/study/loadPractice';
import type { ContentManifest, ContentResource, QuestionBank } from '../src/types/content';
import { assertValid, loadValidatedContent } from './content-files';

// Node diagnostic using the real strict parser, standalone schema, semantic bank
// checks and sampling path. No network/rendering, browser throttling or heap claim.
const authored = await loadValidatedContent();
assertValid(authored);
const documents = authored.entries.map(entry => entry.document);
const original = documents.find(doc => doc.kind === 'question-bank');
const template = documents.find(doc => doc.kind === 'practice-exam' && doc.subjectId === original?.subjectId);
assert(original?.kind === 'question-bank' && original.questions.length && template?.kind === 'practice-exam', 'Provide a sample bank and practice definition first');
const bank: QuestionBank = {
  ...original,
  questions: Array.from({ length: 1000 }, (_, index) => ({
    ...structuredClone(original.questions[index % original.questions.length]!),
    id: `benchmark-q-${String(index).padStart(4, '0')}`,
  })),
};
const definition = structuredClone(template);
definition.selection = { strategy: 'generated', bankIds: [bank.id], filters: emptyFilters(), count: { min: 1, max: 50, default: 50 } };
const resource: ContentResource = { id: bank.id, kind: bank.kind, title: bank.title, revision: bank.revision, subjectId: bank.subjectId, tags: [], url: 'content/benchmark-bank.json' };
const manifest: ContentManifest = { formatVersion: '1.0.0', subjects: documents.flatMap(doc => doc.kind === 'subject' ? [doc] : []), resources: [resource] };
const text = JSON.stringify(bank), signal = new AbortController().signal;
const samples: { loadMs: number; selectMs: number; totalMs: number }[] = [];
const delay = monitorEventLoopDelay({ resolution: 1 });
delay.enable();
for (let index = 0; index < 40; index++) {
  if (index === 10) delay.reset();
  const client = createContentClient('https://benchmark.invalid/cramos/', async () => new Response(text));
  const start = performance.now();
  const pool = await loadPractice(client, manifest, definition, signal);
  const loaded = performance.now();
  const result = generatePractice(definition, pool, { count: 50, filters: emptyFilters() }, `benchmark-${index}`);
  const end = performance.now();
  assert.equal(new Set(result.selected.map(item => item.question.id)).size, 50);
  if (index >= 10) samples.push({ loadMs: loaded - start, selectMs: end - loaded, totalMs: end - start });
}
await new Promise<void>(resolve => setTimeout(resolve, 1));
delay.disable();
const stats = (key: keyof typeof samples[number]) => {
  const values = samples.map(sample => sample[key]).sort((a, b) => a - b);
  return Object.fromEntries([['median', values[Math.ceil(values.length * .5) - 1]!], ['p95', values[Math.ceil(values.length * .95) - 1]!], ['max', values.at(-1)!]].map(([label, value]) => [label, Number(Number(value).toFixed(2))]));
};
console.log(JSON.stringify({
  environment: { node: process.version, os: `${platform()} ${release()}`, arch: process.arch, cpu: cpus()[0]?.model, logicalCpus: cpus().length, ramGiB: Math.round(totalmem() / 1024 ** 3) },
  fixture: { questions: 1000, types: [...new Set(bank.questions.map(question => question.type))], bytes: Buffer.byteLength(text), selected: 50, warmups: 10, samples: samples.length },
  milliseconds: { strictLoadAndValidation: stats('loadMs'), selection: stats('selectMs'), combined: stats('totalMs') },
  eventLoopDelayMs: { p95: Number((delay.percentile(95) / 1e6).toFixed(2)), max: Number((delay.max / 1e6).toFixed(2)) },
  note: 'Node-only diagnostic with an in-memory response. Browser long tasks, load/interaction metrics and retained heap still need device measurements.',
}, null, 2));
