import type { Session } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { supabase, type Profile } from "@/lib/supabase";
import { syncMemosWithRemote } from "@/lib/sync";

type SignUpArgs = {
  userName: string;
  userId: string;
  email: string;
  password: string;
  avatarUri: string | null;
};

type AuthValue = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  /** Resolves to true when a session was established, false when the address needs confirming first. */
  signUp: (args: SignUpArgs) => Promise<boolean>;
  signOut: () => Promise<void>;
  updateProfile: (changes: { userName?: string; avatarUri?: string | null }) => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  return data ?? null;
}

/** Uploads a local image into the avatars bucket and returns its public URL. */
async function uploadAvatar(userId: string, uri: string): Promise<string> {
  const response = await fetch(uri);
  const bytes = await response.arrayBuffer();
  const path = `${userId}/avatar-${Date.now()}.jpg`;

  const { error } = await supabase.storage
    .from("avatars")
    .upload(path, bytes, { contentType: "image/jpeg", upsert: true });
  if (error) throw error;

  return supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // Pull the profile and reconcile memos whenever we gain a session.
  useEffect(() => {
    if (!session) {
      setProfile(null);
      return;
    }
    let active = true;
    fetchProfile(session.user.id).then((next) => {
      if (active) setProfile(next);
    });
    // Sync is best-effort — the local store stays authoritative — but a failure
    // must still be visible, or a broken sync looks exactly like a working one.
    syncMemosWithRemote(session.user.id).catch((error) => {
      console.warn("[sync] failed to reconcile memos with Supabase:", error);
    });
    return () => {
      active = false;
    };
  }, [session]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(async (args: SignUpArgs) => {
    const { data: available, error: rpcError } = await supabase.rpc("is_user_id_available", {
      candidate: args.userId,
    });
    if (rpcError) throw rpcError;
    if (!available) throw new Error("このユーザーIDは既に使われています");

    // handle_new_user() reads these to build the profile row, which lets signup
    // work even when the session is withheld pending email confirmation.
    const { data, error } = await supabase.auth.signUp({
      email: args.email,
      password: args.password,
      options: { data: { user_id: args.userId, user_name: args.userName } },
    });
    if (error) throw error;
    if (!data.session) return false;

    if (args.avatarUri) {
      const avatarUrl = await uploadAvatar(data.session.user.id, args.avatarUri);
      await supabase.from("profiles").update({ avatar_url: avatarUrl }).eq("id", data.session.user.id);
    }
    setProfile(await fetchProfile(data.session.user.id));
    return true;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const updateProfile = useCallback(
    async (changes: { userName?: string; avatarUri?: string | null }) => {
      if (!session) return;

      const patch: { user_name?: string; avatar_url?: string } = {};
      if (changes.userName) patch.user_name = changes.userName.trim();
      if (changes.avatarUri) patch.avatar_url = await uploadAvatar(session.user.id, changes.avatarUri);
      if (Object.keys(patch).length === 0) return;

      const { error } = await supabase.from("profiles").update(patch).eq("id", session.user.id);
      if (error) throw error;
      setProfile(await fetchProfile(session.user.id));
    },
    [session]
  );

  const value = useMemo(
    () => ({ session, profile, loading, signIn, signUp, signOut, updateProfile }),
    [session, profile, loading, signIn, signUp, signOut, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
