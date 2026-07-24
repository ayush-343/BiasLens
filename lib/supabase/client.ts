import { createBrowserClient } from "@supabase/ssr";
import { Database } from "@/types/database";

export function createClient() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPERBASE_URL ||
    "https://fhunvndwutlyripbpoxi.supabase.co";

  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPERBASE_ANON_KEY ||
    "sb_publishable_JQb-OKZareJxHH4_4_WRug_r64P4VLR";

  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}
