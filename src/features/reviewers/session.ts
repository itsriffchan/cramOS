import type { QuestionResponse } from '../../types/content';

export interface SelfCheckState { response: QuestionResponse; revealed: boolean }
export interface ReviewerSession {
  reviewerId: string; revision: number; sectionId: string | null; read: boolean; openChecks: string[]; checks: Record<string, SelfCheckState>;
}
/** Visit-only state. The durable progress repository is deliberately deferred to step 5. */
export function createReviewerSessions() {
  const sessions = new Map<string, ReviewerSession>();
  const key = (id: string, revision: number) => `${id}@${revision}`;
  return {
    read(id: string, revision: number): ReviewerSession {
      return structuredClone(sessions.get(key(id, revision)) ?? { reviewerId: id, revision, sectionId: null, read: false, openChecks: [], checks: {} });
    },
    write(session: ReviewerSession) {
      const id = key(session.reviewerId, session.revision);
      sessions.delete(id); sessions.set(id, structuredClone(session));
      if (sessions.size > 20) sessions.delete(sessions.keys().next().value!);
    },
  };
}
export type ReviewerSessions = ReturnType<typeof createReviewerSessions>;
