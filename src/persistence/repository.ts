import type { AttemptV1, Quarantined, ReadProgress } from './records';
export interface ProgressRepository {
  load(owner: string): Promise<{ attempts: AttemptV1[]; reading: ReadProgress[]; quarantine: Quarantined[] }>;
  save(record: AttemptV1, expected: number): Promise<void>;
  saveRead(progress: ReadProgress): Promise<void>;
  restore(records: AttemptV1[], reading: ReadProgress[], owner: string, quarantine?: Quarantined[]): Promise<void>;
  removeQuarantined(owner: string, key: string): Promise<void>;
  close(): void;
}
