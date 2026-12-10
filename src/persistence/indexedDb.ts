import { checkRevision, same, validRead, validateRecord, type AttemptV1, type Quarantined, type ReadProgress } from './records';
import type { ProgressRepository } from './repository';

const request = <T>(value: IDBRequest<T>) => new Promise<T>((resolve, reject) => { value.onsuccess = () => resolve(value.result); value.onerror = () => reject(value.error); });
function completed(transaction: IDBTransaction) { return new Promise<void>((resolve, reject) => { transaction.oncomplete = () => resolve(); transaction.onabort = () => reject(transaction.error ?? new Error('The save transaction was canceled.')); transaction.onerror = () => { /* onabort is authoritative */ }; }); }
/** DB version 1 creates stores atomically; failed upgrades leave the previous database intact. */
export function createIndexedDbRepository(factory: IDBFactory | undefined = globalThis.indexedDB, name = 'cramos-progress'): ProgressRepository {
  let connection: Promise<IDBDatabase> | undefined;
  const open = () => connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (!factory) { reject(new Error('Browser storage is unavailable.')); return; }
    const opening = factory.open(name, 1); let blocked = false;
    opening.onupgradeneeded = () => {
      const db = opening.result;
      for (const store of ['attempts', 'reading', 'quarantine']) {
        const object = db.createObjectStore(store, { keyPath: store === 'attempts' ? ['ownerKey', 'attempt.id'] : store === 'reading' ? ['ownerKey', 'reviewerId', 'revision'] : ['ownerKey', 'key'] });
        object.createIndex('owner', 'ownerKey');
      }
    };
    opening.onerror = () => { connection = undefined; reject(opening.error); };
    opening.onblocked = () => { blocked = true; connection = undefined; reject(new Error('Close other CramOS tabs to update browser storage, then Retry.')); };
    opening.onsuccess = () => { const db = opening.result; if (blocked) { db.close(); return; } db.onversionchange = () => { db.close(); connection = undefined; }; resolve(db); };
  }).catch(error => { connection = undefined; throw error; });
  return {
    async load(owner) {
      const db = await open(), tx = db.transaction(['attempts', 'reading', 'quarantine'], 'readonly'), done = completed(tx);
      const [[rawAttempts, rawReading, previous]] = await Promise.all([Promise.all(['attempts', 'reading', 'quarantine'].map(store => request(tx.objectStore(store).index('owner').getAll(owner)))), done]);
      const attempts: AttemptV1[] = [], reading: ReadProgress[] = [], bad: { store: string; raw: unknown; key: IDBValidKey; reason: string }[] = [];
      for (const raw of rawAttempts!) { try { attempts.push(await validateRecord(raw, owner)); } catch (error) { bad.push({ store: 'attempts', raw, key: [owner, raw.attempt.id], reason: (error as Error).message }); } }
      for (const raw of rawReading!) { if (validRead(raw, owner)) reading.push(raw); else bad.push({ store: 'reading', raw, key: [owner, raw.reviewerId, raw.revision], reason: 'Damaged saved reviewer position.' }); }
      const active = attempts.filter(record => record.attempt.status === 'active');
      if (active.length > 1) {
        for (const record of active) { attempts.splice(attempts.indexOf(record), 1); bad.push({ store: 'attempts', raw: record, key: [owner, record.attempt.id], reason: 'Conflicting active assessments; export both copies before recovery.' }); }
      }
      const quarantine = previous as Quarantined[];
      if (bad.length) {
        const migration = db.transaction(['attempts', 'reading', 'quarantine'], 'readwrite'), migrated = completed(migration);
        let changed = false;
        for (const item of bad) {
          const check = migration.objectStore(item.store).get(item.key);
          check.onsuccess = () => {
            try {
              if (!same(check.result, item.raw)) { changed = true; return; }
              const entry: Quarantined = { ownerKey: owner, key: crypto.randomUUID(), reason: item.reason, raw: item.raw };
              migration.objectStore('quarantine').put(entry); migration.objectStore(item.store).delete(item.key); quarantine.push(entry);
            } catch { migration.abort(); }
          };
        }
        await migrated;
        if (changed) throw new Error('Saved progress changed while opening. Retry to load the newer copy.');
      }
      return { attempts, reading, quarantine };
    },
    async save(record, expected) {
      await validateRecord(record, record.ownerKey);
      const db = await open(), tx = db.transaction('attempts', 'readwrite'), done = completed(tx), store = tx.objectStore('attempts');
      let conflict: Error | undefined;
      const scan = store.index('owner').getAll(record.ownerKey);
      scan.onsuccess = () => {
        try {
          const records = scan.result as AttemptV1[], previous = records.find(item => item.attempt.id === record.attempt.id);
          checkRevision(previous, record, expected);
          if (record.attempt.status === 'active' && records.some(item => item.attempt.id !== record.attempt.id && item.attempt.status === 'active')) throw new Error('Another study session is active in this browser. Reload to resume it.');
          store.put(record);
        } catch (error) { conflict = error as Error; tx.abort(); }
      };
      try { await done; } catch (error) { throw conflict ?? error; }
    },
    async saveRead(progress) {
      if (!validRead(progress, progress.ownerKey)) throw new Error('Invalid reviewer progress.');
      const db = await open(), tx = db.transaction('reading', 'readwrite'), done = completed(tx); tx.objectStore('reading').put(progress); await done;
    },
    async restore(records, reading, owner, quarantine = []) {
      for (const record of records) await validateRecord(record, owner);
      if (!reading.every(item => validRead(item, owner))) throw new Error('Invalid reviewer recovery data.');
      if (quarantine.some(item => item.ownerKey !== owner)) throw new Error('Invalid recovery owner.');
      const db = await open(), tx = db.transaction(['attempts', 'reading', 'quarantine'], 'readwrite'), done = completed(tx), store = tx.objectStore('attempts');
      let conflict: Error | undefined;
      const scan = store.index('owner').getAll(owner);
      scan.onsuccess = () => {
        try {
          const saved = scan.result as AttemptV1[], combined = new Map(saved.map(item => [item.attempt.id, item]));
          for (const record of records) {
            const previous = combined.get(record.attempt.id);
            if (previous && !same(previous.attempt, record.attempt)) throw new Error('A different saved copy exists. Both copies are preserved; export before resolving this conflict.');
            if (!previous) combined.set(record.attempt.id, { ...record, recordRevision: 1 });
          }
          if ([...combined.values()].filter(item => item.attempt.status === 'active').length > 1) throw new Error('Resume or abandon the current assessment before importing another active session.');
          for (const record of combined.values()) if (!saved.some(item => item.attempt.id === record.attempt.id)) store.add(record);
          for (const progress of reading) {
            const check = tx.objectStore('reading').get([owner, progress.reviewerId, progress.revision]);
            check.onsuccess = () => { if (!check.result) tx.objectStore('reading').add(progress); };
          }
          for (const entry of quarantine) {
            const archive = tx.objectStore('quarantine'), check = archive.get([owner, entry.key]);
            check.onsuccess = () => { if (!check.result) archive.add(entry); else if (!same(check.result, entry)) archive.add({ ...entry, key: crypto.randomUUID() }); };
          }
        } catch (error) { conflict = error as Error; tx.abort(); }
      };
      try { await done; } catch (error) { throw conflict ?? error; }
    },
    async removeQuarantined(owner, key) { const db = await open(), tx = db.transaction('quarantine', 'readwrite'), done = completed(tx); tx.objectStore('quarantine').delete([owner, key]); await done; },
    close() { void connection?.then(db => db.close()); connection = undefined; },
  };
}
