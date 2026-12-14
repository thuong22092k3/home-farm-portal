export type JournalDraft = {
  plotId: string;
  selectedTreeId?: string;
  selectedOrderId?: string;
  growthStage: string;
  countFruit: boolean;
  observations: { treeId: string; count: string }[];
  aiTreeId: string;
  representative: boolean;
  activityType: string;
  occurredAt: string;
  description: string;
  media: string;
  photo: File | null;
  uploadedUrl?: string;
  attempt: { content: string; syncId: string } | null;
  savedAt: number;
};

export function journalDraftTimestamp() {
  return Date.now();
}

async function withDraftStore<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("homefarm-farmer-drafts", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("journal");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction("journal", mode);
      const request = operation(transaction.objectStore("journal"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error("Journal draft transaction aborted"));
    });
  } finally {
    database.close();
  }
}

export function readJournalDraft(key: string): Promise<JournalDraft | undefined> {
  return withDraftStore("readonly", (store) => store.get(key));
}

export function saveJournalDraft(key: string, draft: JournalDraft) {
  return withDraftStore("readwrite", (store) => store.put(draft, key));
}

export function removeJournalDraft(key: string) {
  return withDraftStore("readwrite", (store) => store.delete(key));
}
