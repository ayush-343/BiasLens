import fs from 'fs';
import path from 'path';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const projectRef = process.env.SUPABASE_PROJECT_REF || '';

async function applyVectorMigration() {
  const sqlPath = path.join(process.cwd(), 'supabase', 'migrations', '20260724000000_vector_embeddings.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  console.log("Applying vector migration to Supabase project:", projectRef);

  const endpoints = [
    `${supabaseUrl}/rest/v1/rpc/exec_sql`,
    `https://api.supabase.com/v1/projects/${projectRef}/sql`,
  ];

  for (const ep of endpoints) {
    try {
      console.log("Trying endpoint:", ep);
      const res = await fetch(ep, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${serviceRoleKey}`,
          'apikey': serviceRoleKey,
        },
        body: JSON.stringify({ query: sql, sql: sql })
      });
      const text = await res.text();
      console.log(`Status ${res.status}:`, text.substring(0, 300));
      if (res.ok) {
        console.log("✓ Vector migration applied successfully!");
        return true;
      }
    } catch (err) {
      console.log("Endpoint failed:", ep, err instanceof Error ? err.message : String(err));
    }
  }
  return false;
}

applyVectorMigration();
