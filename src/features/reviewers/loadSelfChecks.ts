import type { ContentClient } from '../../content/loader';
import { validQuestionKey } from '../../engine/answers';
import type { ContentManifest, ContentResource, Question, Source } from '../../types/content';

export type LoadedSelfCheck = { id: string; question: Question; sources: Source[] } | { id: string; error: string };
export async function loadSelfChecks(client: ContentClient, manifest: ContentManifest, reviewer: ContentResource, ids: string[], signal: AbortSignal): Promise<LoadedSelfCheck[]> {
  const found = new Map<string, LoadedSelfCheck>();
  const topics = new Set(manifest.subjects.find(subject => subject.id === reviewer.subjectId)?.topics.map(topic => topic.id) ?? []);
  for (const bankId of reviewer.selfCheckBankIds ?? []) {
    const bankResource = manifest.resources.find(resource => resource.id === bankId && resource.kind === 'question-bank' && resource.subjectId === reviewer.subjectId);
    if (!bankResource) continue;
    const bank = await client.document(bankResource, signal);
    signal.throwIfAborted();
    if (bank.kind !== 'question-bank' || bank.subjectId !== reviewer.subjectId) continue;
    const sourceIds = new Set(bank.sources.map(source => source.id));
    for (const question of bank.questions.filter(question => ids.includes(question.id))) {
      const valid = validQuestionKey(question) && question.topicIds.every(id => topics.has(id)) && question.sourceIds.every(id => sourceIds.has(id)) && sourceIds.size === bank.sources.length && bank.questions.filter(item => item.id === question.id).length === 1;
      if (found.has(question.id)) throw new Error('These self-check references conflict. Please reload the library.');
      found.set(question.id, valid ? { id: question.id, question, sources: bank.sources } : { id: question.id, error: 'This self-check has invalid content and is unavailable.' });
    }
    if (ids.every(id => found.has(id))) break;
  }
  return ids.map(id => found.get(id) ?? { id, error: 'This self-check is unavailable. Your reading material is still accessible.' });
}
