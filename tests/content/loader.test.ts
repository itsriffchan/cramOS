import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createContentClient, validateManifestRelations } from '../../src/content/loader';
import type { ContentManifest } from '../../src/types/content';
import { fixture } from '../helpers/catalog';

test('remote schema checks work under a repository subpath and do not preload question banks', async () => {
  const data = await fixture();
  const client = createContentClient('https://example.test/cramos/', data.fetcher);
  const manifest = await client.manifest(new AbortController().signal);
  assert.deepEqual(manifest, data.manifest);
  assert.deepEqual(data.requested, ['content/manifest.json']);
  const reviewer = manifest.resources.find(resource => resource.kind === 'reviewer')!;
  assert.equal((await client.document(reviewer, new AbortController().signal)).kind, 'reviewer');
  assert.equal((await client.document(reviewer, new AbortController().signal)).kind, 'reviewer');
  assert.equal(data.requested.length, 2);
  assert(!data.requested.some(url => url.includes('sample-bank.')));
});

test('runtime manifest rejects versions, extra keys, duplicate IDs and unsafe resource URLs', async () => {
  for (const change of [
    (doc: ContentManifest) => Object.assign(doc, { formatVersion: '2.0.0' }),
    (doc: ContentManifest) => Object.assign(doc, { unexpected: true }),
    (doc: ContentManifest) => { doc.resources.push(doc.resources[0]!); },
    (doc: ContentManifest) => { doc.resources[0]!.url = 'https://other.test/private.json'; },
    (doc: ContentManifest) => { doc.resources[0]!.subjectId = 'missing'; },
    (doc: ContentManifest) => { doc.resources.find(resource => resource.kind === 'reviewer')!.selfCheckBankIds = ['missing']; },
    (doc: ContentManifest) => { doc.resources.find(resource => resource.kind === 'assessment')!.selfCheckBankIds = []; },
    (doc: ContentManifest) => { doc.resources.find(resource => resource.kind === 'assessment')!.questionBankIds = ['missing']; },
    (doc: ContentManifest) => { doc.resources.find(resource => resource.kind === 'reviewer')!.questionBankIds = ['sample-bank']; },
  ]) {
    const data = await fixture(); change(data.manifest);
    data.responses.set('content/manifest.json', JSON.stringify(data.manifest));
    const client = createContentClient('https://example.test/cramos/', data.fetcher);
    await assert.rejects(() => client.manifest(new AbortController().signal));
  }
});

test('runtime parser rejects duplicate JSON properties and failed loads can be retried', async () => {
  const data = await fixture();
  data.responses.set('content/manifest.json', '{"formatVersion":"1.0.0","formatVersion":"1.0.0"}');
  const client = createContentClient('https://example.test/cramos/', data.fetcher);
  await assert.rejects(() => client.manifest(new AbortController().signal), /duplicate fields/);
  data.responses.set('content/manifest.json', JSON.stringify(data.manifest));
  assert.deepEqual((await client.manifest(new AbortController().signal)).subjects, data.manifest.subjects);
});

test('remote documents reject malformed structures and stale identity before returning typed data', async () => {
  const data = await fixture();
  const reviewer = data.manifest.resources.find(resource => resource.kind === 'reviewer')!;
  const original = data.responses.get(reviewer.url)!;
  const client = createContentClient('https://example.test/cramos/', data.fetcher);
  data.responses.set(reviewer.url, JSON.stringify({ ...JSON.parse(original), sections: 'invalid' }));
  await assert.rejects(() => client.document(reviewer, new AbortController().signal), /unsupported content format/);
  data.responses.set(reviewer.url, JSON.stringify({ ...JSON.parse(original), revision: 20 }));
  await assert.rejects(() => client.document(reviewer, new AbortController().signal), /library version/);
});

test('aborted late responses are not returned or cached; successful cache is bounded', async () => {
  const data = await fixture();
  const controller = new AbortController();
  const fetcher: typeof fetch = async (input, options) => { const response = await data.fetcher(input, options); controller.abort(); return response; };
  const client = createContentClient('https://example.test/cramos/', fetcher);
  await assert.rejects(() => client.document(data.manifest.resources[0]!, controller.signal), { name: 'AbortError' });
  const cached = createContentClient('https://example.test/cramos/', data.fetcher);
  const resources = data.manifest.resources;
  for (const resource of resources.slice(0, 3)) await cached.document(resource, new AbortController().signal);
  const before = data.requested.length;
  await cached.document(resources[0]!, new AbortController().signal);
  assert.equal(data.requested.length, before + 1);
});

test('an empty catalogue is valid and conflicting topics are not', async () => {
  assert(validateManifestRelations({ formatVersion: '1.0.0', subjects: [], resources: [] }));
  const data = await fixture();
  data.manifest.subjects[0]!.topics.push(data.manifest.subjects[0]!.topics[0]!);
  assert(!validateManifestRelations(data.manifest));
});
