import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

if (!url || !key) {
  throw new Error(
    "EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_KEY are missing. Copy .env.local from the project root."
  );
}

export const supabase = createClient(url, key, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // There is no URL to parse a session out of in a native app, and leaving
    // this on makes getSession() hang.
    detectSessionInUrl: false,
  },
});

export type Profile = {
  id: string;
  user_id: string;
  user_name: string;
  avatar_url: string | null;
};
