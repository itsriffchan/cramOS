import type { QuestionResponse } from '../../types/content';
import type { StudySessions } from '../study/session';

export interface SelfCheckState { response: QuestionResponse; revealed: boolean }
export interface ReviewerSession {
  reviewerId: string; revision: number; sectionId: string | null; read: boolean; scrollOffset?: number; openChecks: string[]; checks: Record<string, SelfCheckState>;
}
/** Durable position/read marks via the progress port; self-check drafts remain visit-only. */
export function createReviewerSessions(progress?: StudySessions) {
  const sessions = new Map<string, ReviewerSession>();
  const key = (id: string, revision: number) => `${id}@${revision}`;
  return {
    read(id: string, revision: number): ReviewerSession {
      const saved = progress?.readProgress(id, revision);
      return structuredClone(sessions.get(key(id, revision)) ?? { reviewerId: id, revision, sectionId: saved?.sectionId ?? null, scrollOffset: saved?.scrollOffset ?? 0, read: saved?.read ?? false, openChecks: [], checks: {} });
    },
    write(session: ReviewerSession) {
      if (progress && !progress.canEdit()) return;
      const id = key(session.reviewerId, session.revision);
      sessions.delete(id); sessions.set(id, structuredClone(session));
      if (sessions.size > 20) sessions.delete(sessions.keys().next().value!);
      const saved = progress?.readProgress(session.reviewerId, session.revision);
      if (!saved || saved.sectionId !== session.sectionId || saved.scrollOffset !== (session.scrollOffset ?? 0) || saved.read !== session.read) progress?.updateReading({ reviewerId: session.reviewerId, revision: session.revision, sectionId: session.sectionId, scrollOffset: session.scrollOffset ?? 0, read: session.read });
    },
    progress,
  };
}
export type ReviewerSessions = ReturnType<typeof createReviewerSessions>;
