import fs from 'fs';
import path from 'path';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const projectRef = process.env.SUPABASE_PROJECT_REF || '';

async function applySql() {
  const sql = fs.readFileSync(path.join(process.cwd(), 'supabase', 'schema.sql'), 'utf8');
  console.log("Applying schema to Supabase project:", projectRef);

  // Try endpoints for running SQL with service role / secret key
  const endpoints = [
    `${supabaseUrl}/rest/v1/rpc/exec_sql`,
    `https://api.supabase.com/v1/projects/${projectRef}/sql`,
    `https://api.supabase.io/v1/projects/${projectRef}/sql`,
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
      console.log("Status:", res.status);
      const text = await res.text();
      console.log("Response:", text.substring(0, 300));
      if (res.ok) {
        console.log("Schema applied successfully!");
        return;
      }
    } catch (err) {
      console.log("Endpoint failed:", ep, err.message);
    }
  }
}

applySql();
