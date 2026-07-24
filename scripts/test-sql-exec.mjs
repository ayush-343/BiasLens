import fs from 'fs';
import path from 'path';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const projectRef = process.env.SUPABASE_PROJECT_REF || '';

async function testAuth() {
  const sql = fs.readFileSync(path.join(process.cwd(), 'supabase', 'schema.sql'), 'utf8');

  // Test different authorization formats for Supabase SQL endpoint
  const authHeaders = [
    { 'Authorization': `Bearer ${serviceRoleKey}`, 'apikey': serviceRoleKey },
    { 'Authorization': `Bearer ${serviceRoleKey}`, 'apikey': anonKey },
    { 'x-api-key': serviceRoleKey },
    { 'Authorization': serviceRoleKey }
  ];

  const urls = [
    `https://api.supabase.com/v1/projects/${projectRef}/sql`,
    `https://fhunvndwutlyripbpoxi.supabase.co/rest/v1/sql`,
    `https://fhunvndwutlyripbpoxi.supabase.co/sql`
  ];

  for (const url of urls) {
    for (const [idx, headers] of authHeaders.entries()) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({ query: sql })
        });
        console.log(`URL: ${url} (header variation ${idx+1}): status ${res.status}`);
        const txt = await res.text();
        if (res.status !== 404 && res.status !== 401) {
          console.log("Success/Interesting Response:", txt.substring(0, 300));
        }
      } catch (e) {
        // ignore network error
      }
    }
  }
}

testAuth();
