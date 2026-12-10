import { fixture } from './catalog';
import { createContentClient } from '../../src/content/loader';
import { loadPractice } from '../../src/features/study/loadPractice';

export async function practiceFixture() {
  const data = await fixture(), client = createContentClient('https://example.test/cramos/', data.fetcher), signal = new AbortController().signal;
  const resource = data.manifest.resources.find(item => item.kind === 'practice-exam')!;
  const definition = await client.document(resource, signal);
  if (definition.kind !== 'practice-exam') throw new Error('Invalid practice fixture.');
  const pool = await loadPractice(client, data.manifest, definition, signal);
  return { data, client, definition, pool };
}
