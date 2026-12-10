import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readContent } from '../../scripts/content-files';
import type { ContentDocument, ContentManifest } from '../../src/types/content';

export async function fixture() {
  const { files } = await readContent();
  const manifest: ContentManifest = { formatVersion: '1.0.0', subjects: [], resources: [] };
  const responses = new Map<string, string>();
  for (const file of files) {
    const doc = JSON.parse(file.text) as ContentDocument;
    const text = `${JSON.stringify(doc)}\n`;
    const hash = createHash('sha256').update(text).digest('hex').slice(0, 16);
    const url = `content/${doc.id}.${hash}.json`;
    responses.set(url, text);
    if (doc.kind === 'subject') manifest.subjects.push(doc);
    manifest.resources.push({ id: doc.id, kind: doc.kind, title: doc.title, revision: doc.revision, subjectId: doc.kind === 'subject' ? doc.id : doc.subjectId, tags: doc.tags ?? [], url });
  }
  responses.set('content/manifest.json', JSON.stringify(manifest));
  const requested: string[] = [];
  const fetcher: typeof fetch = async input => {
    const url = new URL(String(input));
    assert.equal(url.origin, 'https://example.test');
    assert(url.pathname.startsWith('/cramos/'));
    const key = url.pathname.slice('/cramos/'.length); requested.push(key);
    const text = responses.get(key);
    return new Response(text ?? 'not found', { status: text ? 200 : 404 });
  };
  return { manifest, responses, requested, fetcher };
}

