import { useEffect, useState } from "react";

import { loadMemos, subscribeToMemos, type Memo } from "@/store/memos";

export function useMemos() {
  const [memos, setMemos] = useState<Memo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadMemos().then((stored) => {
      if (!active) return;
      setMemos(stored);
      setLoading(false);
    });
    const unsubscribe = subscribeToMemos(setMemos);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return { memos, loading };
}
