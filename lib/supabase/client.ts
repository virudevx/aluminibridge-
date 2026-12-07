/**
 * Optional Supabase configuration reader.
 * Never exposes service-role credentials to client bundles and returns null cleanly
 * when Supabase environment variables are absent so Demo Mode remains self-contained.
 */
export interface SupabaseEnvConfig {
  url: string;
  anonKey: string;
}

export function getPublicSupabaseConfig(): SupabaseEnvConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return null;
  }

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getPublicSupabaseConfig() !== null;
}
