import type { ContentClient } from '../../content/loader';
import { restrictedMarkdown } from '../../content/markdown';
import { httpsUrl } from '../../content/paths';
import { validQuestionKey } from '../../engine/answers';
import type { ResolvedQuestion } from '../../engine/attempt';
import type { ContentManifest } from '../../types/content';

function yieldToBrowser(): Promise<void> {
  return new Promise(resolve => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close(); channel.port2.close(); resolve();
    };
    channel.port2.postMessage(null);
  });
}

/** Practice validates every candidate before filtering, so invalid entries cannot silently disappear. */
export async function loadBanks(client: ContentClient, manifest: ContentManifest, subjectId: string, bankIds: string[], signal: AbortSignal, onlyIds?: Set<string>): Promise<ResolvedQuestion[]> {
  if (!bankIds.length || new Set(bankIds).size !== bankIds.length) throw new Error('This study file has invalid question-bank references.');
  const found = new Map<string, ResolvedQuestion>();
  const topics = new Set(manifest.subjects.find(subject => subject.id === subjectId)?.topics.map(topic => topic.id) ?? []);
  for (const bankId of bankIds) {
    const entry = manifest.resources.find(item => item.id === bankId && item.kind === 'question-bank' && item.subjectId === subjectId);
    if (!entry) throw new Error('This study file references an unavailable bank.');
    const bank = await client.document(entry, signal); signal.throwIfAborted();
    if (bank.kind !== 'question-bank' || bank.subjectId !== subjectId) throw new Error('This question bank could not be opened.');
    const sources = new Set(bank.sources.map(source => source.id));
    if (sources.size !== bank.sources.length || bank.sources.some(source => source.url && !httpsUrl(source.url))) throw new Error('This bank contains invalid source references.');
    for (const [index, question] of bank.questions.entries()) {
      // Semantic/Markdown validation is more expensive than sampling. Keep large
      // banks interruptible without skipping validation of excluded candidates.
      if (index > 0 && index % 50 === 0) {
        await yieldToBrowser();
        signal.throwIfAborted();
      }
      if (onlyIds && !onlyIds.has(question.id)) continue;
      if (found.has(question.id) || !validQuestionKey(question) || !Number.isSafeInteger(question.points) || question.points < 1 || !question.sourceIds.length || !question.topicIds.every(id => topics.has(id)) || !question.sourceIds.every(id => sources.has(id)) || (question.media ?? []).some(media => !client.mediaUrl(media.src) || !sources.has(media.sourceId) || (media.decorative ? media.alt !== '' : !media.alt.trim()))) throw new Error('This question bank contains invalid questions or references.');
      restrictedMarkdown(question.prompt); restrictedMarkdown(question.explanation);
      found.set(question.id, { question, sources: bank.sources, bankId: bank.id, bankRevision: bank.revision });
    }
  }
  return [...found.values()];
}
