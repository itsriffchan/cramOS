import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import Ajv2020 from 'ajv/dist/2020.js';
import type { Manifest } from 'vite';
import manifestSchema from '../schemas/manifest.schema.json';
import commonSchema from '../schemas/common.schema.json';
import subjectSchema from '../schemas/subject.schema.json';
import { validateManifestRelations } from '../src/content/loader';
import type { ContentDocument, ContentManifest, ContentResource } from '../src/types/content';
import { assertValid, loadValidatedContent, projectRoot } from './content-files';

type ReadAsset = (file: string) => Promise<Buffer>;
export function safeArtifactPath(file: string): string {
  assert(/^[a-zA-Z0-9_./-]+$/.test(file) && !file.startsWith('/') && file.split('/').every(part => part && part !== '.' && part !== '..'), `Unsafe artifact path: ${file}`);
  return file;
}

/** Count complete static import closures, not just the small entry filename. */
export async function auditBundles(manifest: Manifest, html: string, read: ReadAsset, startup: readonly string[] = []) {
  const entries = Object.entries(manifest).filter(([, chunk]) => chunk.isEntry);
  assert.equal(entries.length, 1, 'Expected one app entry');
  const [entryKey, entry] = entries[0]!;
  const initial = new Set<string>(), all = new Set<string>();
  function visit(key: string, target: Set<string>, dynamic: boolean) {
    if (target.has(key)) return;
    const chunk = manifest[key];
    assert(chunk, `Missing chunk descriptor: ${key}`);
    target.add(key);
    for (const dependency of chunk.imports ?? []) visit(dependency, target, dynamic);
    if (dynamic) for (const dependency of chunk.dynamicImports ?? []) visit(dependency, target, true);
  }
  visit(entryKey, initial, false);
  // Boot fetches the catalogue and restores progress. Include their asynchronous
  // parser/validators too, even when an empty guest would not need every one.
  for (const key of startup) visit(key, initial, false);
  visit(entryKey, all, true);
  assert(all.size > initial.size, 'Study/reviewer views must remain lazy');
  const linkedAssets = new Set([...all].flatMap(key => [...manifest[key]!.css ?? [], ...manifest[key]!.assets ?? []]));
  for (const [key, descriptor] of Object.entries(manifest)) {
    if (all.has(key)) continue;
    // Vite emits separate descriptors for files referenced by CSS or a chunk.
    assert(linkedAssets.has(descriptor.file) && !/\.[cm]?js$/i.test(descriptor.file)
      && !descriptor.isDynamicEntry && !descriptor.imports?.length && !descriptor.dynamicImports?.length,
    `Unreachable bundle descriptor: ${key}`);
  }
  const assets = new Map<string, Buffer>();
  for (const chunk of Object.values(manifest)) {
    for (const file of [chunk.file, ...chunk.css ?? [], ...chunk.assets ?? []]) {
      safeArtifactPath(file);
      if (!assets.has(file)) assets.set(file, await read(file));
    }
  }
  const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(match => match[1]!);
  assert(urls.includes(`./${entry.file}`), 'HTML must reference the relative production entry');
  for (const url of urls) {
    assert(url.startsWith('./'), `HTML asset must work under a repository subpath: ${url}`);
    const file = safeArtifactPath(url.slice(2));
    assert(assets.has(file), `HTML references an unknown asset: ${file}`);
  }
  const js = (keys: Set<string>) => new Set([...keys].map(key => manifest[key]!.file));
  const initialJs = js(initial), allJs = js(all);
  const css = new Set([...initial].flatMap(key => manifest[key]!.css ?? []));
  const size = (files: Set<string>) => [...files].reduce((sum, file) => sum + gzipSync(assets.get(file)!).byteLength, 0);
  const report = {
    initialJsGzip: size(initialJs),
    // Conservatively include every deferred view/validator, including the reviewer.
    deferredJsGzip: size(new Set([...allJs].filter(file => !initialJs.has(file)))),
    initialCssGzip: size(css),
    chunks: all.size,
  };
  assert(report.initialJsGzip <= 80 * 1024, `Initial JS exceeds 80 KiB gzip: ${report.initialJsGzip}`);
  assert(report.deferredJsGzip <= 50 * 1024, `Deferred JS exceeds 50 KiB gzip: ${report.deferredJsGzip}`);
  assert(report.initialCssGzip <= 35 * 1024, `Initial CSS exceeds 35 KiB gzip: ${report.initialCssGzip}`);
  return report;
}

export function assertContentArtifact(document: ContentDocument, bytes: Buffer, url: string) {
  const expected = Buffer.from(`${JSON.stringify(document)}\n`);
  assert(bytes.equals(expected), `Built document differs from validated source: ${document.id}`);
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  assert.equal(url, `content/${document.id}.${hash}.json`, `Content hash/path mismatch: ${document.id}`);
}

export async function checkRelease(root = projectRoot) {
  const dist = path.join(root, 'dist');
  const read: ReadAsset = file => readFile(path.join(dist, safeArtifactPath(file)));
  const bundleManifest: Manifest = JSON.parse(await readFile(path.join(dist, '.vite/manifest.json'), 'utf8'));
  const bundles = await auditBundles(bundleManifest, (await read('index.html')).toString(), read, [
    'node_modules/jsonc-parser/lib/esm/main.js',
    'src/content/generated/manifest.schema-validator.js',
    'src/content/generated/attempt.schema-validator.js',
  ]);
  const authored = await loadValidatedContent(root);
  assertValid(authored);
  const manifest: ContentManifest = JSON.parse((await read('content/manifest.json')).toString());
  const ajv = new Ajv2020({ strict: true, allErrors: true });
  ajv.addSchema(commonSchema).addSchema(subjectSchema);
  assert(ajv.compile(manifestSchema)(manifest), 'Invalid shipped content manifest');
  assert(validateManifestRelations(manifest), 'Invalid shipped manifest relationships');
  assert.equal(manifest.resources.length, authored.entries.length, 'Stale/extra catalogue resources');
  assert.deepEqual(manifest.subjects, authored.entries.flatMap(({ document }) => document.kind === 'subject' ? [document] : []));
  for (const { document } of authored.entries) {
    const resource: ContentResource | undefined = manifest.resources.find(item => item.id === document.id);
    assert(resource && resource.kind === document.kind && resource.revision === document.revision && resource.title === document.title, `Stale resource metadata: ${document.id}`);
    assert.equal(resource.subjectId, document.kind === 'subject' ? document.id : document.subjectId, `Wrong resource subject: ${document.id}`);
    assert.deepEqual(resource.tags, document.tags ?? [], `Stale resource tags: ${document.id}`);
    assertContentArtifact(document, await read(resource.url), resource.url);
  }
  for (const media of authored.mediaPaths) {
    assert((await read(media.slice(1))).equals(await readFile(path.join(root, media.slice(1)))), `Missing/changed media: ${media}`);
  }
  return { ...bundles, documents: manifest.resources.length, media: authored.mediaPaths.size };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(projectRoot, 'scripts/check-release.ts')) {
  try {
    console.log('Release artifact checks passed:', await checkRelease());
    console.log('These checks do not establish native-browser, accessibility or device-performance acceptance.');
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
