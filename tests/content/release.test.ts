import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import type { Manifest } from 'vite';
import { assertContentArtifact, auditBundles, safeArtifactPath } from '../../scripts/check-release';
import type { Subject } from '../../src/types/content';

function bundles() {
  const manifest: Manifest = {
    'index.html': { file: 'assets/app.js', isEntry: true, imports: ['shared'], dynamicImports: ['study'], css: ['assets/app.css'] },
    shared: { file: 'assets/shared.js' },
    study: { file: 'assets/study.js', imports: ['shared'], dynamicImports: ['validator'] },
    validator: { file: 'assets/validator.js' },
  };
  const files = new Map(['app.js', 'shared.js', 'study.js', 'validator.js', 'app.css'].map(file => [`assets/${file}`, Buffer.from(file.repeat(20))]));
  const read = async (file: string) => { const bytes = files.get(file); assert(bytes, `Missing asset: ${file}`); return bytes; };
  const html = '<script src="./assets/app.js"></script><link href="./assets/app.css">';
  return { manifest, files, read, html };
}

test('release budgets count transitive static imports once and include nested deferred validators', async () => {
  const { manifest, files, read, html } = bundles();
  const result = await auditBundles(manifest, html, read);
  const size = (file: string) => gzipSync(files.get(`assets/${file}`)!).length;
  assert.equal(result.initialJsGzip, size('app.js') + size('shared.js'));
  assert.equal(result.deferredJsGzip, size('study.js') + size('validator.js'));
  assert.equal(result.initialCssGzip, size('app.css'));
  assert.equal(result.chunks, 4);
  const restored = await auditBundles(manifest, html, read, ['validator']);
  assert.equal(restored.initialJsGzip, result.initialJsGzip + size('validator.js'));
  assert.equal(restored.deferredJsGzip, size('study.js'));
});

test('release gate rejects oversized imported code, missing chunks and root-relative HTML assets', async () => {
  const { manifest, files, read, html } = bundles();
  files.set('assets/shared.js', randomBytes(85 * 1024));
  await assert.rejects(() => auditBundles(manifest, html, read), /Initial JS exceeds/);
  files.set('assets/shared.js', Buffer.from('shared'));
  const validator = files.get('assets/validator.js')!;
  files.set('assets/validator.js', randomBytes(55 * 1024));
  await assert.rejects(() => auditBundles(manifest, html, read), /Deferred JS exceeds/);
  files.set('assets/validator.js', validator);
  await assert.rejects(() => auditBundles(manifest, html.replace('./assets/app.css', '/assets/app.css'), read), /repository subpath/);
  files.delete('assets/validator.js');
  await assert.rejects(() => auditBundles(manifest, html, read), /Missing asset/);
  delete manifest.validator;
  await assert.rejects(() => auditBundles(manifest, html, read), /Missing chunk descriptor/);
});

test('release gate verifies reachable stylesheets and their emitted assets without counting images as JS', async () => {
  const { manifest, files, read, html } = bundles();
  const asset = 'assets/reviewer-oak.webp';
  manifest['src/assets/reviewer-oak.webp'] = { file: asset, src: 'src/assets/reviewer-oak.webp' };
  files.set(asset, Buffer.from('wood texture'));
  await assert.rejects(() => auditBundles(manifest, html, read), /Unreachable bundle descriptor/);
  manifest['index.html']!.assets = [asset];
  assert.equal((await auditBundles(manifest, html, read)).chunks, 4);
  files.delete(asset);
  await assert.rejects(() => auditBundles(manifest, html, read), /Missing asset/);
});

test('release gate rejects modified/stale content and paths outside the build', () => {
  const doc: Subject = { kind: 'subject', formatVersion: '1.0.0', id: 'example', title: 'Example', revision: 1, yearLevels: [1], topics: [] };
  const bytes = Buffer.from(`${JSON.stringify(doc)}\n`);
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  assertContentArtifact(doc, bytes, `content/example.${hash}.json`);
  assert.throws(() => assertContentArtifact(doc, Buffer.from('{}'), `content/example.${hash}.json`), /differs from validated source/);
  assert.throws(() => assertContentArtifact(doc, bytes, 'content/example.0000000000000000.json'), /hash\/path mismatch/);
  for (const file of ['../private.json', '/private.json', 'content/../../private.json', 'C:/private.json', 'content/%2e%2e/private.json', 'content\\private.json']) assert.throws(() => safeArtifactPath(file), /Unsafe artifact path/);
});
