import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";

import { syncMemosToWidget } from "@/lib/widget";

const STORAGE_KEY = "memos";

export type Memo = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

// Sorts by instant rather than lexically: after a sync, createdAt can be either
// a local "…Z" stamp or Postgres's "…+00:00", which do not compare as strings.
function sortNewestFirst(memos: Memo[]) {
  return [...memos].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function loadMemos(): Promise<Memo[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return sortNewestFirst(JSON.parse(raw) as Memo[]);
  } catch {
    // A corrupt blob should not brick the memo list.
    return [];
  }
}

const listeners = new Set<(memos: Memo[]) => void>();

export function subscribeToMemos(listener: (memos: Memo[]) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * The single write path for memos. Every mutation below funnels through here so
 * the widget and every mounted screen can never drift out of sync with storage.
 */
async function persist(memos: Memo[]): Promise<Memo[]> {
  const sorted = sortNewestFirst(memos);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
  syncMemosToWidget(sorted);
  listeners.forEach((listener) => listener(sorted));
  return sorted;
}

export async function addMemo(title: string, content: string): Promise<Memo[]> {
  const now = new Date().toISOString();
  const memo: Memo = {
    // A UUID rather than a local-only id: memos.id doubles as the remote primary
    // key, so minting it here lets sync upsert every memo with an identical set
    // of keys. PostgREST rejects a batch whose objects' keys differ (PGRST102).
    id: Crypto.randomUUID(),
    title: title.trim(),
    content: content.trim(),
    createdAt: now,
    updatedAt: now,
  };
  return persist([memo, ...(await loadMemos())]);
}

export async function deleteMemos(ids: string[]): Promise<Memo[]> {
  const remove = new Set(ids);
  return persist((await loadMemos()).filter((memo) => !remove.has(memo.id)));
}

export async function replaceAllMemos(memos: Memo[]): Promise<Memo[]> {
  return persist(memos);
}

/**
 * Re-pushes stored memos to the widget without changing them. Call on launch so
 * the widget picks up payload shape changes written by an older build.
 */
export async function refreshWidget(): Promise<void> {
  syncMemosToWidget(await loadMemos());
}
