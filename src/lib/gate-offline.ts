const DB_NAME = "naf-gate-v1";
const DB_VERSION = 1;

export type CachedPermit = {
  token: string; // permit number — keyPath
  permitId: string;
  visitDate: string;
  visitEndDate: string | null;
  startTime: string;
  endTime: string;
  permitStatus: string;
  purpose: string;
  vehicleRegistration: string | null;
  vehicleType: string | null;
  visitorPhotoUrl: string | null;
  visitor: { fullName: string; phone: string };
  resident: { fullName: string; houseNumber: string };
  visitStatus: string | null;
  entryAt: string | null;
  exitAt: string | null;
  cachedAt: number;
};

export type QueuedAction = {
  id?: number; // auto-increment primary key
  type: "entry" | "exit" | "deny";
  permitId: string;
  token: string;
  gateId: string;
  reason?: string;
  queuedAt: number;
};

function open(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB not available"));
  }
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("permits")) {
        db.createObjectStore("permits", { keyPath: "token" });
      }
      if (!db.objectStoreNames.contains("queue")) {
        db.createObjectStore("queue", { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txOp<T>(
  db: IDBDatabase,
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = db.transaction(storeName, mode);
    const req = fn(t.objectStore(storeName));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function cachePermit(permit: CachedPermit): Promise<void> {
  const db = await open();
  await txOp(db, "permits", "readwrite", (s) => s.put(permit));
  db.close();
}

export async function cachePermits(permits: CachedPermit[]): Promise<void> {
  if (permits.length === 0) return;
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction("permits", "readwrite");
    const store = t.objectStore("permits");
    for (const p of permits) store.put(p);
    t.oncomplete = () => { db.close(); resolve(); };
    t.onerror = () => reject(t.error);
  });
}

export async function getCachedPermit(token: string): Promise<CachedPermit | null> {
  const db = await open();
  const result = await txOp<CachedPermit | undefined>(
    db,
    "permits",
    "readonly",
    (s) => s.get(token)
  );
  db.close();
  return result ?? null;
}

export async function queueAction(action: Omit<QueuedAction, "id">): Promise<void> {
  const db = await open();
  await txOp(db, "queue", "readwrite", (s) => s.add(action));
  db.close();
}

export async function getPendingQueue(): Promise<QueuedAction[]> {
  const db = await open();
  const result = await txOp<QueuedAction[]>(db, "queue", "readonly", (s) =>
    s.getAll()
  );
  db.close();
  return result;
}

export async function removeFromQueue(id: number): Promise<void> {
  const db = await open();
  await txOp(db, "queue", "readwrite", (s) => s.delete(id));
  db.close();
}

export async function pruneOldPermits(): Promise<void> {
  const cutoff = Date.now() - 2 * 24 * 60 * 60 * 1000;
  const db = await open();
  const all = await txOp<CachedPermit[]>(db, "permits", "readonly", (s) =>
    s.getAll()
  );
  const stale = all.filter((p) => p.cachedAt < cutoff);
  if (stale.length === 0) { db.close(); return; }
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction("permits", "readwrite");
    const store = t.objectStore("permits");
    for (const p of stale) store.delete(p.token);
    t.oncomplete = () => { db.close(); resolve(); };
    t.onerror = () => reject(t.error);
  });
}
