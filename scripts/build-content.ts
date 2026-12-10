import { createHash } from 'node:crypto';
import { copyFile, mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { assertValid, loadValidatedContent, projectRoot } from './content-files';
import type { ContentManifest } from '../src/types/content';

export async function buildContent(root = projectRoot) {
  const result = await loadValidatedContent(root);
  assertValid(result); // Never publish a partial or invalid catalogue.
  const destination = path.join(root, 'public/content');
  await mkdir(destination, { recursive: true });
  const manifest: ContentManifest = { formatVersion: '1.0.0', subjects: [], resources: [] };
  const questionBanks = new Map(result.entries.flatMap(({ document }) => document.kind === 'question-bank' ? document.questions.map(question => [question.id, document.id] as const) : []));
  for (const { document: doc } of result.entries) {
    const json = `${JSON.stringify(doc)}\n`;
    const hash = createHash('sha256').update(json).digest('hex').slice(0, 16);
    const filename = `${doc.id}.${hash}.json`;
    await writeFile(path.join(destination, filename), json);
    if (doc.kind === 'subject') manifest.subjects.push(doc);
    const selfCheckBanks = doc.kind === 'reviewer' ? { selfCheckBankIds: [...new Set(doc.sections.flatMap(section => section.selfCheckQuestionIds ?? []).map(id => questionBanks.get(id)!))] } : {};
    const assessmentBanks = doc.kind === 'assessment' ? { questionBankIds: [...new Set(doc.selection.questionIds.map(id => questionBanks.get(id)!))] } : {};
    manifest.resources.push({ id: doc.id, kind: doc.kind, title: doc.title, revision: doc.revision, subjectId: doc.kind === 'subject' ? doc.id : doc.subjectId, tags: doc.tags ?? [], url: `content/${filename}`, ...selfCheckBanks, ...assessmentBanks });
  }
  for (const media of result.mediaPaths) {
    const target = path.join(root, 'public', media.slice(1));
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(path.join(root, media.slice(1)), target);
  }
  // Existing content-addressed files remain valid; switch the manifest only last.
  const temporary = path.join(destination, 'manifest.json.tmp');
  await writeFile(temporary, `${JSON.stringify(manifest, null, 2)}\n`);
  await rename(temporary, path.join(destination, 'manifest.json'));
  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(projectRoot, 'scripts/build-content.ts')) {
  try {
    const manifest = await buildContent();
    console.log(`Built ${manifest.resources.length} content-addressed documents and content/manifest.json.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
