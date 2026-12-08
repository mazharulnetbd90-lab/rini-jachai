import type {BranchData, BranchInfo, FieldSettings, LoanVisitRecord} from '../types';

const DB_NAME = 'rini_jachai_offline_db';
const DB_VERSION = 1;
const STORE_BRANCHES = 'branches';
const STORE_META = 'meta';
const ACTIVE_KEY_META = 'activeBranchKey';

export function makeBranchKey(orgName: string, branchCode: string): string {
  return `${orgName.trim().toLowerCase()}::${branchCode.trim().toLowerCase()}`;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_BRANCHES)) {
        db.createObjectStore(STORE_BRANCHES, {keyPath: 'key'});
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, {keyPath: 'id'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetBranch(key: string): Promise<BranchData | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BRANCHES, 'readonly');
      const store = tx.objectStore(STORE_BRANCHES);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as BranchData | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    const raw = localStorage.getItem(`rini_branch_${key}`);
    return raw ? (JSON.parse(raw) as BranchData) : null;
  }
}

async function idbPutBranch(data: BranchData): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BRANCHES, 'readwrite');
      const store = tx.objectStore(STORE_BRANCHES);
      const req = store.put(data);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    localStorage.setItem(`rini_branch_${data.key}`, JSON.stringify(data));
  }
}

export async function listSavedBranches(): Promise<BranchData[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BRANCHES, 'readonly');
      const store = tx.objectStore(STORE_BRANCHES);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as BranchData[] | undefined) ?? [];
        list.sort((a, b) => (Date.parse(b.updatedAt || '0') || 0) - (Date.parse(a.updatedAt || '0') || 0));
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getActiveBranchKey(): Promise<string | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get(ACTIVE_KEY_META);
      req.onsuccess = () => resolve((req.result as {id: string; value: string} | undefined)?.value ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return localStorage.getItem(ACTIVE_KEY_META);
  }
}

export async function setActiveBranchKey(key: string | null): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      const store = tx.objectStore(STORE_META);
      const req = key ? store.put({id: ACTIVE_KEY_META, value: key}) : store.delete(ACTIVE_KEY_META);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    if (key) localStorage.setItem(ACTIVE_KEY_META, key);
    else localStorage.removeItem(ACTIVE_KEY_META);
  }
}

export function mergeVisitLists(localList: LoanVisitRecord[], remoteList: LoanVisitRecord[]): LoanVisitRecord[] {
  const map = new Map<string, LoanVisitRecord>();
  for (const item of localList) {
    if (item?.id) map.set(item.id, item);
  }
  for (const item of remoteList) {
    if (!item?.id) continue;
    const prev = map.get(item.id);
    if (!prev) {
      map.set(item.id, item);
    } else {
      const prevTime = Date.parse(prev.updatedAt || prev.createdAt || '0') || 0;
      const nextTime = Date.parse(item.updatedAt || item.createdAt || '0') || 0;
      if (nextTime >= prevTime) {
        map.set(item.id, item);
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    const tA = Date.parse(a.createdAt || '0') || 0;
    const tB = Date.parse(b.createdAt || '0') || 0;
    return tB - tA;
  });
}

export async function loadActiveBranch(): Promise<BranchData | null> {
  const activeKey = await getActiveBranchKey();
  if (!activeKey) return null;
  const local = await idbGetBranch(activeKey);
  if (!local) return null;

  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const url = `/api/branch?org=${encodeURIComponent(local.branchInfo.orgName)}&code=${encodeURIComponent(local.branchInfo.branchCode)}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = (await res.json()) as {found: boolean; data: BranchData | null};
        if (json.found && json.data) {
          const merged: BranchData = {
            ...local,
            visits: mergeVisitLists(local.visits, json.data.visits || []),
            fieldSettings:
              local.fieldSettings?.customFields?.length ||
              local.fieldSettings?.disabledStandardFields?.length ||
              local.fieldSettings?.samities?.length ||
              local.fieldSettings?.officers?.length
                ? local.fieldSettings
                : (json.data.fieldSettings || {disabledStandardFields: [], customFields: [], samities: [], officers: []}),
            updatedAt: new Date().toISOString(),
            pendingSync: false,
          };
          await idbPutBranch(merged);
          return merged;
        }
      }
    } catch {
      // Offline or unreachable server: return local data cleanly
    }
  }

  return local;
}

export async function enterBranch(info: Omit<BranchInfo, 'updatedAt'>): Promise<BranchData> {
  const key = makeBranchKey(info.orgName, info.branchCode);
  const now = new Date().toISOString();
  const localExisting = await idbGetBranch(key);

  let remoteData: BranchData | null = null;
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const url = `/api/branch?org=${encodeURIComponent(info.orgName.trim())}&code=${encodeURIComponent(info.branchCode.trim())}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = (await res.json()) as {found: boolean; data: BranchData | null};
        if (json.found && json.data) {
          remoteData = json.data;
        }
      }
    } catch {
      // Fallback to local
    }
  }

  const mergedVisits = mergeVisitLists(localExisting?.visits || [], remoteData?.visits || []);
  const defaultSettings: FieldSettings = {disabledStandardFields: [], customFields: [], samities: [], officers: []};
  const mergedSettings: FieldSettings =
    localExisting?.fieldSettings &&
    (localExisting.fieldSettings.customFields.length > 0 ||
      localExisting.fieldSettings.disabledStandardFields.length > 0 ||
      (localExisting.fieldSettings.samities?.length || 0) > 0 ||
      (localExisting.fieldSettings.officers?.length || 0) > 0)
      ? localExisting.fieldSettings
      : remoteData?.fieldSettings || defaultSettings;

  const branchData: BranchData = {
    key,
    branchInfo: {
      orgName: info.orgName.trim(),
      branchName: info.branchName.trim() || localExisting?.branchInfo.branchName || remoteData?.branchInfo.branchName || '',
      branchCode: info.branchCode.trim(),
      managerName: info.managerName.trim() || localExisting?.branchInfo.managerName || remoteData?.branchInfo.managerName || '',
      orgLogo: localExisting?.branchInfo.orgLogo || remoteData?.branchInfo.orgLogo,
      updatedAt: now,
    },
    fieldSettings: mergedSettings,
    visits: mergedVisits,
    updatedAt: now,
    pendingSync: true,
  };

  await idbPutBranch(branchData);
  await setActiveBranchKey(key);
  void syncBranchToServer(branchData);
  return branchData;
}

export async function saveBranchData(data: BranchData): Promise<BranchData> {
  const updated: BranchData = {
    ...data,
    updatedAt: new Date().toISOString(),
    pendingSync: true,
  };
  await idbPutBranch(updated);
  void syncBranchToServer(updated);
  return updated;
}

export async function syncBranchToServer(data: BranchData): Promise<BranchData | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }
  try {
    const res = await fetch('/api/branch/sync', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(data),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {ok: boolean; data?: BranchData};
    if (json.ok && json.data) {
      const currentLocal = await idbGetBranch(data.key);
      const localTime = Date.parse(currentLocal?.updatedAt || '0') || 0;
      const sentTime = Date.parse(data.updatedAt || '0') || 0;
      if (currentLocal && localTime > sentTime) {
        return currentLocal;
      }

      const synced: BranchData = {
        ...json.data,
        branchInfo: {
          ...json.data.branchInfo,
          orgLogo: json.data.branchInfo?.orgLogo ?? data.branchInfo.orgLogo,
        },
        fieldSettings: {
          disabledStandardFields:
            json.data.fieldSettings?.disabledStandardFields ??
            data.fieldSettings.disabledStandardFields,
          customFields:
            json.data.fieldSettings?.customFields ?? data.fieldSettings.customFields,
          samities:
            json.data.fieldSettings?.samities ?? data.fieldSettings.samities ?? [],
          officers:
            json.data.fieldSettings?.officers ?? data.fieldSettings.officers ?? [],
        },
        pendingSync: false,
      };
      await idbPutBranch(synced);
      return synced;
    }
    return null;
  } catch {
    return null;
  }
}

export async function syncAllPendingBranches(): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  const all = await listSavedBranches();
  for (const branch of all) {
    if (branch.pendingSync) {
      await syncBranchToServer(branch);
    }
  }
}
