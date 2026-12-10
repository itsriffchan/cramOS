import type { ContentDocument, ContentManifest, ContentResource } from '../types/content';
import { isSafeMediaPath } from './paths';

type Validator = (data: unknown) => boolean;
const validators = {
  subject: () => import('./generated/subject.schema-validator.js'),
  reviewer: () => import('./generated/reviewer.schema-validator.js'),
  'question-bank': () => import('./generated/question-bank.schema-validator.js'),
  assessment: () => import('./generated/study-definition.schema-validator.js'),
  'practice-exam': () => import('./generated/study-definition.schema-validator.js'),
};

export function validateManifestRelations(manifest: ContentManifest): boolean {
  const ids = new Set<string>(), topics = new Set<string>();
  for (const subject of manifest.subjects) {
    if (ids.has(subject.id)) return false;
    ids.add(subject.id);
    for (const topic of subject.topics) { if (topics.has(topic.id)) return false; topics.add(topic.id); }
  }
  if ([...topics].some(id => ids.has(id))) return false;
  const resources = new Set<string>();
  for (const resource of manifest.resources) {
    if (resources.has(resource.id) || topics.has(resource.id)) return false;
    resources.add(resource.id);
    const subject = manifest.subjects.find(subject => subject.id === resource.subjectId);
    if (!subject) return false;
    if (resource.kind === 'subject') {
      if (resource.id !== subject.id || resource.title !== subject.title || resource.revision !== subject.revision) return false;
    } else if (ids.has(resource.id)) return false;
    if (resource.selfCheckBankIds) {
      if (resource.kind !== 'reviewer' || resource.selfCheckBankIds.some(id => !manifest.resources.some(bank => bank.id === id && bank.kind === 'question-bank' && bank.subjectId === resource.subjectId))) return false;
    }
    if (resource.questionBankIds && (resource.kind !== 'assessment' || resource.questionBankIds.some(id => !manifest.resources.some(bank => bank.id === id && bank.kind === 'question-bank' && bank.subjectId === resource.subjectId)))) return false;
  }
  return manifest.subjects.every(subject => manifest.resources.some(resource => resource.kind === 'subject' && resource.id === subject.id));
}

export async function parseJson(text: string): Promise<unknown> {
  const { parseTree } = await import('jsonc-parser');
  const errors: import('jsonc-parser').ParseError[] = [];
  const tree = parseTree(text, errors, { disallowComments: true, allowTrailingComma: false, allowEmptyContent: false });
  if (!tree || errors.length) throw new Error('This content is not valid JSON. Please reload the library.');
  const inspect = (node: import('jsonc-parser').Node) => {
    if (node.type === 'object') {
      const keys = new Set<string>();
      for (const property of node.children ?? []) {
        const key = String(property.children?.[0]?.value);
        if (keys.has(key)) throw new Error('This content has duplicate fields. Please reload the library.');
        keys.add(key);
        const child = property.children?.[1]; if (child) inspect(child);
      }
    } else if (node.type === 'array') node.children?.forEach(inspect);
  };
  inspect(tree);
  return JSON.parse(text);
}

export function createContentClient(baseUrl: string, fetcher: typeof fetch = fetch) {
  const base = new URL('./', baseUrl);
  let manifest: ContentManifest | undefined;
  const cache = new Map<string, ContentDocument>();
  async function request(url: string, signal: AbortSignal, validator: Validator): Promise<unknown> {
    const location = new URL(url, base);
    if (location.origin !== base.origin || !location.pathname.startsWith(base.pathname)) throw new Error('This file is outside the study library.');
    const response = await fetcher(location, { signal, credentials: 'same-origin' });
    if (!response.ok) throw new Error(`The study library is unavailable (${response.status}). Please try again.`);
    const value = await parseJson(await response.text());
    signal.throwIfAborted();
    if (!validator(value)) throw new Error('This file uses an invalid or unsupported content format. Please reload the library.');
    return value;
  }
  return {
    mediaUrl(src: string): string | null { return isSafeMediaPath(src) ? new URL(src.slice(1), base).href : null; },
    async manifest(signal: AbortSignal): Promise<ContentManifest> {
      signal.throwIfAborted();
      if (manifest) return manifest;
      const { default: validate } = await import('./generated/manifest.schema-validator.js');
      const value = await request('content/manifest.json', signal, validate) as ContentManifest;
      if (!validateManifestRelations(value)) throw new Error('The library contains conflicting file references. Please reload it.');
      manifest = value;
      return value;
    },
    async document(resource: ContentResource, signal: AbortSignal): Promise<ContentDocument> {
      signal.throwIfAborted();
      const key = `${resource.id}:${resource.url}`;
      const cached = cache.get(key);
      if (cached) { cache.delete(key); cache.set(key, cached); return cached; }
      const { default: validate } = await validators[resource.kind]();
      const value = await request(resource.url, signal, validate) as ContentDocument;
      if (value.id !== resource.id || value.kind !== resource.kind || value.revision !== resource.revision || value.title !== resource.title
        || (value.kind !== 'subject' && value.subjectId !== resource.subjectId)) throw new Error('This file does not match the library version. Please reload it.');
      // Keep only two successful documents; never cache aborted/failed requests.
      cache.set(key, value);
      if (cache.size > 2) cache.delete(cache.keys().next().value!);
      return value;
    },
    clear() { manifest = undefined; cache.clear(); },
  };
}
export type ContentClient = ReturnType<typeof createContentClient>;
