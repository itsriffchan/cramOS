import { parseJson } from '../content/loader';
import { validateRecord, validRead, type AttemptV1, type Quarantined } from './records';
import type { ProgressRepository } from './repository';

/** The previous visit export is the only legacy shape; unknown versions never guess a migration. */
export async function restoreBackup(repository: ProgressRepository, owner: string, input: unknown) {
  const raw = typeof input === 'string' ? await parseJson(input) : input;
  if (!raw || typeof raw !== 'object') throw new Error('Choose a CramOS recovery JSON file.');
  const value = raw as Record<string, unknown>;
  if (value.format === 'cramos-visit-export' && value.version === 1) {
    const migrated = await validateRecord({ storageVersion: 1, contentFormatVersion: '1.0.0', ownerKey: owner, recordRevision: 1, updatedAt: Date.now(), attempt: value.attempt }, owner);
    await repository.restore([migrated], [], owner); return;
  }
  if (value.format !== 'cramos-recovery' || value.storageVersion !== 1 || value.ownerKey !== owner || !Array.isArray(value.attempts) || !Array.isArray(value.reading) || value.attempts.length > 1000) throw new Error('Unsupported recovery version or owner.');
  const records: AttemptV1[] = [];
  for (const item of value.attempts) records.push(await validateRecord(item, owner));
  if (new Set(records.map(item => item.attempt.id)).size !== records.length || !value.reading.every(item => validRead(item, owner))) throw new Error('Recovery data contains invalid or duplicate records.');
  const quarantine = value.quarantine ?? [];
  if (!Array.isArray(quarantine) || quarantine.length > 1000 || quarantine.some(item => !item || typeof item !== 'object' || item.ownerKey !== owner || typeof item.key !== 'string' || typeof item.reason !== 'string' || !Object.hasOwn(item, 'raw'))) throw new Error('Invalid recovery archive.');
  await repository.restore(records, value.reading, owner, quarantine as Quarantined[]);
}
