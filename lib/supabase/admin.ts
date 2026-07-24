import { createClient } from "@supabase/supabase-js";
import { Database } from "@/types/database";

/**
 * Service-role Supabase client for pipeline writes.
 * Bypasses RLS — never import from client components.
 */
export function createAdminClient() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPERBASE_URL ||
    "https://fhunvndwutlyripbpoxi.supabase.co";

  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPERBASE_SERVICE_ROLE_KEY ||
    "";

  if (!serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  }

  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });
}
