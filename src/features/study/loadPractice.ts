import type { ContentClient } from '../../content/loader';
import { validatePracticeDefinition } from '../../engine/practice';
import type { ContentManifest, PracticeExam } from '../../types/content';
import { loadBanks } from './loadBanks';

export async function loadPractice(client: ContentClient, manifest: ContentManifest, definition: PracticeExam, signal: AbortSignal) {
  const pool = await loadBanks(client, manifest, definition.subjectId, definition.selection.bankIds, signal);
  signal.throwIfAborted(); validatePracticeDefinition(definition, pool); return pool;
}
