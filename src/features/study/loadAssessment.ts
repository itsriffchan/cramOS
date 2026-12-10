import type { ContentClient } from '../../content/loader';
import { restrictedMarkdown } from '../../content/markdown';
import { httpsUrl } from '../../content/paths';
import { validQuestionKey } from '../../engine/answers';
import type { ResolvedQuestion } from '../../engine/attempt';
import type { Assessment, ContentManifest, ContentResource } from '../../types/content';

/** Resolve the entire fixed list on explicit Start. Never trim an invalid or unavailable question. */
export async function loadAssessment(client: ContentClient, manifest: ContentManifest, resource: ContentResource, definition: Assessment, signal: AbortSignal): Promise<ResolvedQuestion[]> {
  const found = new Map<string, ResolvedQuestion>();
  const ids = definition.selection.questionIds;
  const topics = new Set(manifest.subjects.find(subject => subject.id === definition.subjectId)?.topics.map(topic => topic.id) ?? []);
  if (!resource.questionBankIds?.length) throw new Error('This assessment has no question-bank index. Reload the library.');
  for (const bankId of resource.questionBankIds) {
    const entry = manifest.resources.find(item => item.id === bankId && item.kind === 'question-bank' && item.subjectId === definition.subjectId);
    if (!entry) throw new Error('This assessment references an unavailable bank.');
    const bank = await client.document(entry, signal); signal.throwIfAborted();
    if (bank.kind !== 'question-bank') throw new Error('This question bank could not be opened.');
    const sources = new Set(bank.sources.map(source => source.id));
    if (sources.size !== bank.sources.length || bank.sources.some(source => source.url && !httpsUrl(source.url))) throw new Error('This bank contains invalid source references.');
    for (const question of bank.questions.filter(question => ids.includes(question.id))) {
      if (found.has(question.id) || !validQuestionKey(question) || !Number.isSafeInteger(question.points) || question.points < 1 || !question.topicIds.every(id => topics.has(id)) || !question.sourceIds.every(id => sources.has(id)) || (question.media ?? []).some(media => !client.mediaUrl(media.src) || !sources.has(media.sourceId) || (media.decorative ? media.alt !== '' : !media.alt.trim()))) throw new Error('This assessment contains invalid questions or references.');
      restrictedMarkdown(question.prompt); restrictedMarkdown(question.explanation);
      found.set(question.id, { question, sources: bank.sources, bankId: bank.id, bankRevision: bank.revision });
    }
  }
  if (found.size !== ids.length || new Set(ids).size !== ids.length) throw new Error('All authored questions must be available before starting. Try reloading the library.');
  return ids.map(id => found.get(id)!);
}
