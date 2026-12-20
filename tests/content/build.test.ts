import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { buildContent } from '../../scripts/build-content';
import { projectRoot, readContent } from '../../scripts/content-files';

test('build writes deterministic hashed content, key-free metadata and valid resource URLs', async context => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'cramos-build-'));
  context.after(async () => {
    const relative = path.relative(os.tmpdir(), root);
    assert(relative && !relative.startsWith('..') && !path.isAbsolute(relative) && path.basename(root).startsWith('cramos-build-'));
    await rm(root, { recursive: true, force: true });
  });
  await cp(path.join(projectRoot, 'content'), path.join(root, 'content'), { recursive: true });
  const first = await buildContent(root);
  const second = await buildContent(root);
  assert.deepEqual(first, second);
  const { files } = await readContent(root);
  assert.deepEqual(first.resources.map(resource => resource.id).sort(), files.map(file => JSON.parse(file.text).id).sort());
  const metadata = JSON.stringify(first);
  assert(!metadata.includes('correctChoiceId'));
  assert(!metadata.includes('acceptedAnswers'));
  assert.deepEqual(first.resources.find(resource => resource.id === 'sample-assessment')!.questionBankIds, ['sample-bank']);
  for (const resource of first.resources) {
    const bytes = await readFile(path.join(root, 'public', resource.url));
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    assert(resource.url.endsWith(`.${hash}.json`));
    assert.equal(JSON.parse(bytes.toString()).id, resource.id);
  }
  // A failed build must retain the last usable manifest unchanged.
  const manifestPath = path.join(root, 'public/content/manifest.json');
  const published = await readFile(manifestPath, 'utf8');
  await writeFile(path.join(root, 'content/subjects/sample-study-skills.json'), '{"kind":"unknown"}');
  await assert.rejects(() => buildContent(root), /UNKNOWN_KIND/);
  assert.equal(await readFile(manifestPath, 'utf8'), published);
});
