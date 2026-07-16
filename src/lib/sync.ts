import { supabase } from "@/lib/supabase";
import { loadMemos, replaceAllMemos, type Memo } from "@/store/memos";

type RemoteMemo = {
  id: string;
  title: string;
  content: string | null;
  created_at: string;
  updated_at: string;
};

function toLocal(remote: RemoteMemo): Memo {
  return {
    id: remote.id,
    title: remote.title,
    content: remote.content ?? "",
    createdAt: remote.created_at,
    updatedAt: remote.updated_at,
  };
}

/**
 * Reconciles the local store with the signed-in user's remote memos.
 *
 * Memos written while logged out have no remote counterpart, so they are pushed
 * up on first sync. Where both sides know a memo, the newer `updatedAt` wins.
 * Deletions are not tracked (there are no tombstones), so a memo deleted on one
 * device reappears from the other — acceptable while local stays authoritative.
 */
export async function syncMemosWithRemote(userId: string): Promise<Memo[]> {
  const local = await loadMemos();

  const { data, error } = await supabase
    .from("memos")
    .select("id, title, content, created_at, updated_at")
    .eq("user_id", userId);
  if (error) throw error;

  const remote = (data ?? []).map(toLocal);
  const remoteById = new Map(remote.map((memo) => [memo.id, memo]));

  // Local stamps are `toISOString()` ("…Z") while Postgres returns "…+00:00",
  // so these must be compared as instants, never as strings.
  const toUpload = local.filter((memo) => {
    const match = remoteById.get(memo.id);
    return !match || Date.parse(memo.updatedAt) > Date.parse(match.updatedAt);
  });

  if (toUpload.length > 0) {
    // Memo ids are UUIDs minted on the device, so every object carries the same
    // keys and upsert doubles as insert-or-update. Omitting id on new rows would
    // make the batch's keys differ and PostgREST would reject it (PGRST102).
    const { error: upsertError } = await supabase.from("memos").upsert(
      toUpload.map((memo) => ({
        id: memo.id,
        user_id: userId,
        title: memo.title,
        content: memo.content,
        created_at: memo.createdAt,
        updated_at: memo.updatedAt,
      }))
    );
    if (upsertError) throw upsertError;
  }

  const { data: fresh, error: refetchError } = await supabase
    .from("memos")
    .select("id, title, content, created_at, updated_at")
    .eq("user_id", userId);
  if (refetchError) throw refetchError;

  return replaceAllMemos((fresh ?? []).map(toLocal));
}
