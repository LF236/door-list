import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";

export async function authenticateOrganizer(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return null;
  if (!supabaseConfig) throw new Error("Supabase is not configured.");

  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(8000)]);
  const client = createClient(supabaseConfig.url, supabaseConfig.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => fetch(input, { ...init, signal, cache: "no-store" }),
    },
  });
  const { data: auth, error: authError } = await client.auth.getUser(token);
  if (authError && (!authError.status || authError.status >= 500)) throw authError;
  return auth.user ? { client, ownerId: auth.user.id } : null;
}
