import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPERBASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPERBASE_SERVICE_ROLE_KEY || '';

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false }
});

async function main() {
  console.log("Testing Supabase connection to:", supabaseUrl);

  // Try querying articles table
  const { data, error } = await supabase.from('articles').select('id, slug, title').limit(5);

  if (error) {
    console.log("Query error (tables might not be created yet):", error);
  } else {
    console.log("Successfully fetched articles from Supabase:", data);
  }
}

main().catch(console.error);
