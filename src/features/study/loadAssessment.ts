import type { ContentClient } from '../../content/loader';
import type { ResolvedQuestion } from '../../engine/attempt';
import type { Assessment, ContentManifest, ContentResource } from '../../types/content';
import { loadBanks } from './loadBanks';

/** Resolve the entire fixed list on explicit Start. Never trim an invalid or unavailable question. */
export async function loadAssessment(client: ContentClient, manifest: ContentManifest, resource: ContentResource, definition: Assessment, signal: AbortSignal): Promise<ResolvedQuestion[]> {
  const ids = definition.selection.questionIds;
  if (!resource.questionBankIds?.length) throw new Error('This assessment has no question-bank index. Reload the library.');
  const found = new Map((await loadBanks(client, manifest, definition.subjectId, resource.questionBankIds, signal, new Set(ids))).map(item => [item.question.id, item]));
  if (found.size !== ids.length || new Set(ids).size !== ids.length) throw new Error('All authored questions must be available before starting. Try reloading the library.');
  return ids.map(id => found.get(id)!);
}
