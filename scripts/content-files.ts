import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateContent } from '../src/content/validation';
import type { ContentFile } from '../src/types/content';

export const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const folders = new Set(['subjects', 'reviewers', 'banks', 'definitions', 'media']);

export async function readContent(root = projectRoot) {
  const files: ContentFile[] = [], mediaPaths = new Set<string>();
  async function walk(relative: string) {
    const entries = await readdir(path.join(root, relative), { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const file = `${relative}/${entry.name}`;
      if (entry.isSymbolicLink()) throw new Error(`${file}: content symlinks are not supported; use a file inside content/.`);
      if (entry.isDirectory()) {
        if (relative === 'content' && !folders.has(entry.name)) throw new Error(`${file}: unsupported content directory.`);
        await walk(file);
      } else if (file.startsWith('content/media/')) mediaPaths.add(`/${file}`);
      else if (entry.name.endsWith('.json')) files.push({ file, text: await readFile(path.join(root, file), 'utf8') });
      else throw new Error(`${file}: authored content must be a JSON file.`);
    }
  }
  await walk('content');
  return { files, mediaPaths };
}

export async function loadValidatedContent(root = projectRoot) {
  const { files, mediaPaths } = await readContent(root);
  const result = validateContent(files, mediaPaths);
  const expectedFolders = { subject: 'subjects', reviewer: 'reviewers', 'question-bank': 'banks', assessment: 'definitions', 'practice-exam': 'definitions' };
  for (const { file, document } of result.entries) {
    const expected = `content/${expectedFolders[document.kind]}/${document.id}.json`;
    if (file !== expected) result.issues.push({ file, pointer: '/id', code: 'CONTENT_PATH', message: `Move this document to ${expected} so its file and stable ID agree.` });
  }
  return { ...result, mediaPaths };
}

export function assertValid(result: Awaited<ReturnType<typeof loadValidatedContent>>) {
  if (result.issues.length) {
    throw new Error(result.issues.map(issue => `${issue.file}#${issue.pointer}\n${issue.code}: ${issue.message}`).join('\n\n'));
  }
}
