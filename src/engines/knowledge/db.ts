import {
  KbDomainSnapshot,
  KbExamSession,
  KbExercise,
  KbLesson,
  KbModel,
  KbReference,
  KbTableName,
  KbTopic,
  KbUserProgress,
  LocalMediaBlobRecord,
  SyncOutboxEntry,
} from './types';

const DB_NAME = 'pls_knowledge_v1';
const DB_VERSION = 1;

export const KB_STORES: KbTableName[] = [
  'topics',
  'references',
  'lessons',
  'exercises',
  'models',
  'user_progress',
  'exam_sessions',
];

let dbPromise: Promise<IDBDatabase> | null = null;

export function openKnowledgeDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;

      for (const storeName of KB_STORES) {
        if (!db.objectStoreNames.contains(storeName)) {
          const store = db.createObjectStore(storeName, { keyPath: 'id' });
          store.createIndex('by_domain', 'domainId', { unique: false });
        }
      }

      if (!db.objectStoreNames.contains('sync_outbox')) {
        const outbox = db.createObjectStore('sync_outbox', {
          keyPath: 'outboxId',
          autoIncrement: true,
        });
        outbox.createIndex('by_domain', 'domainId', { unique: false });
      }

      if (!db.objectStoreNames.contains('media_blobs')) {
        const media = db.createObjectStore('media_blobs', { keyPath: 'mediaId' });
        media.createIndex('by_domain', 'domainId', { unique: false });
      }

      if (!db.objectStoreNames.contains('sync_meta')) {
        db.createObjectStore('sync_meta', { keyPath: 'key' });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Không thể khởi tạo IndexedDB.'));
    };
  });

  return dbPromise;
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Lỗi giao dịch IndexedDB.'));
    tx.onabort = () => reject(tx.error ?? new Error('Giao dịch IndexedDB bị hủy.'));
  });
}

function reqResult<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Lỗi truy vấn IndexedDB.'));
  });
}

export async function getDomainRecords<T extends { domainId: string; deletedAt?: string | null }>(
  storeName: KbTableName,
  domainId: string,
  includeDeleted = false
): Promise<T[]> {
  const db = await openKnowledgeDb();
  const tx = db.transaction(storeName, 'readonly');
  const index = tx.objectStore(storeName).index('by_domain');
  const all = (await reqResult(index.getAll(domainId))) as T[];
  return includeDeleted ? all : all.filter((item) => !item.deletedAt);
}

export async function getRecordById<T>(storeName: KbTableName, id: string): Promise<T | undefined> {
  const db = await openKnowledgeDb();
  const tx = db.transaction(storeName, 'readonly');
  return (await reqResult(tx.objectStore(storeName).get(id))) as T | undefined;
}

export async function putDomainRecord<
  T extends { id: string; domainId: string; isSeed?: boolean }
>(
  storeName: KbTableName,
  record: T,
  options?: { enqueueSync?: boolean }
): Promise<void> {
  const db = await openKnowledgeDb();
  const shouldQueue = Boolean(options?.enqueueSync && !record.isSeed);
  const stores = shouldQueue ? [storeName, 'sync_outbox'] : [storeName];
  const tx = db.transaction(stores, 'readwrite');

  tx.objectStore(storeName).put(record);

  if (shouldQueue) {
    const entry: SyncOutboxEntry = {
      domainId: record.domainId,
      table: storeName,
      recordId: record.id,
      queuedAt: new Date().toISOString(),
    };
    tx.objectStore('sync_outbox').add(entry);
  }

  await txDone(tx);
}

export async function putDomainRecordsBulk<
  T extends { id: string; domainId: string; isSeed?: boolean }
>(
  storeName: KbTableName,
  records: T[],
  options?: { enqueueSync?: boolean }
): Promise<void> {
  if (records.length === 0) return;
  const db = await openKnowledgeDb();
  const shouldQueue = Boolean(options?.enqueueSync);
  const stores = shouldQueue ? [storeName, 'sync_outbox'] : [storeName];
  const tx = db.transaction(stores, 'readwrite');
  const store = tx.objectStore(storeName);
  const outbox = shouldQueue ? tx.objectStore('sync_outbox') : null;
  const now = new Date().toISOString();

  for (const rec of records) {
    store.put(rec);
    if (outbox && !rec.isSeed) {
      outbox.add({
        domainId: rec.domainId,
        table: storeName,
        recordId: rec.id,
        queuedAt: now,
      } satisfies SyncOutboxEntry);
    }
  }

  await txDone(tx);
}

export async function softDeleteDomainRecord(
  storeName: KbTableName,
  id: string,
  domainId: string
): Promise<void> {
  const existing = await getRecordById<Record<string, unknown>>(storeName, id);
  if (!existing) return;

  const now = new Date().toISOString();
  const wasSeed = Boolean(existing.isSeed);

  if (wasSeed) {
    // Seed records never lived on Cloud, still mark deleted locally so seed won't re-inject it
    await putDomainRecord(
      storeName,
      {
        ...existing,
        id,
        domainId,
        isSeed: true,
        updatedAt: now,
        deletedAt: now,
      },
      { enqueueSync: false }
    );
    return;
  }

  await putDomainRecord(
    storeName,
    {
      ...existing,
      id,
      domainId,
      isSeed: false,
      updatedAt: now,
      deletedAt: now,
    },
    { enqueueSync: true }
  );
}

export async function listOutboxEntries(domainId: string): Promise<SyncOutboxEntry[]> {
  const db = await openKnowledgeDb();
  const tx = db.transaction('sync_outbox', 'readonly');
  const idx = tx.objectStore('sync_outbox').index('by_domain');
  return (await reqResult(idx.getAll(domainId))) as SyncOutboxEntry[];
}

export async function removeOutboxEntries(outboxIds: number[]): Promise<void> {
  if (outboxIds.length === 0) return;
  const db = await openKnowledgeDb();
  const tx = db.transaction('sync_outbox', 'readwrite');
  const store = tx.objectStore('sync_outbox');
  for (const id of outboxIds) {
    store.delete(id);
  }
  await txDone(tx);
}

export async function getSyncMeta(key: string): Promise<string | null> {
  const db = await openKnowledgeDb();
  const tx = db.transaction('sync_meta', 'readonly');
  const rec = (await reqResult(tx.objectStore('sync_meta').get(key))) as
    | { key: string; value: string }
    | undefined;
  return rec?.value ?? null;
}

export async function setSyncMeta(key: string, value: string): Promise<void> {
  const db = await openKnowledgeDb();
  const tx = db.transaction('sync_meta', 'readwrite');
  tx.objectStore('sync_meta').put({ key, value });
  await txDone(tx);
}

export async function saveLocalMediaBlob(record: LocalMediaBlobRecord): Promise<void> {
  const db = await openKnowledgeDb();
  const tx = db.transaction('media_blobs', 'readwrite');
  tx.objectStore('media_blobs').put(record);
  await txDone(tx);
}

export async function getLocalMediaBlob(
  mediaId: string
): Promise<LocalMediaBlobRecord | undefined> {
  const db = await openKnowledgeDb();
  const tx = db.transaction('media_blobs', 'readonly');
  return (await reqResult(tx.objectStore('media_blobs').get(mediaId))) as
    | LocalMediaBlobRecord
    | undefined;
}

export async function exportDomainSnapshot(domainId: string): Promise<KbDomainSnapshot> {
  const [topics, references, lessons, exercises, models, userProgress, examSessions] =
    await Promise.all([
      getDomainRecords<KbTopic>('topics', domainId),
      getDomainRecords<KbReference>('references', domainId),
      getDomainRecords<KbLesson>('lessons', domainId),
      getDomainRecords<KbExercise>('exercises', domainId),
      getDomainRecords<KbModel>('models', domainId),
      getDomainRecords<KbUserProgress>('user_progress', domainId),
      getDomainRecords<KbExamSession>('exam_sessions', domainId),
    ]);

  return {
    version: 1,
    domainId,
    exportedAt: new Date().toISOString(),
    topics,
    references,
    lessons,
    exercises,
    models,
    userProgress,
    examSessions,
  };
}

export async function importDomainSnapshot(
  snapshot: Partial<KbDomainSnapshot>,
  domainId: string,
  enqueueSync = true
): Promise<void> {
  const now = new Date().toISOString();
  const clean = <T extends { id: string; domainId?: string; isSeed?: boolean; updatedAt?: string }>(
    arr?: T[]
  ): (T & { domainId: string; isSeed: boolean; updatedAt: string })[] =>
    Array.isArray(arr)
      ? arr
          .filter((item) => Boolean(item && typeof item.id === 'string'))
          .map((item) => ({
            ...item,
            domainId,
            isSeed: false,
            updatedAt: item.updatedAt || now,
          }))
      : [];

  await putDomainRecordsBulk('topics', clean(snapshot.topics), { enqueueSync });
  await putDomainRecordsBulk('references', clean(snapshot.references), { enqueueSync });
  await putDomainRecordsBulk('lessons', clean(snapshot.lessons), { enqueueSync });
  await putDomainRecordsBulk('exercises', clean(snapshot.exercises), { enqueueSync });
  await putDomainRecordsBulk('models', clean(snapshot.models), { enqueueSync });
  await putDomainRecordsBulk('user_progress', clean(snapshot.userProgress), { enqueueSync });
  await putDomainRecordsBulk('exam_sessions', clean(snapshot.examSessions), { enqueueSync });
}
