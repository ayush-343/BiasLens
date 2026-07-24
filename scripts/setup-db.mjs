import pkg from 'pg';
const { Client } = pkg;
import fs from 'fs';
import path from 'path';

const projectRef = process.env.SUPABASE_PROJECT_REF || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// Possible connection URLs or passwords
const passwords = [
  serviceRoleKey,
  process.env.DB_PASSWORD
].filter(Boolean);

const hosts = [
  `db.${projectRef}.supabase.co`,
  `aws-0-us-east-1.pooler.supabase.com`,
  `aws-0-eu-central-1.pooler.supabase.com`,
  `aws-0-ap-southeast-1.pooler.supabase.com`
];

async function tryConnect() {
  const sql = fs.readFileSync(path.join(process.cwd(), 'supabase', 'schema.sql'), 'utf8');

  for (const host of hosts) {
    for (const pass of passwords) {
      const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(pass)}@${host}:6543/postgres?sslmode=require`;
      const directString = `postgresql://postgres:${encodeURIComponent(pass)}@${host}:5432/postgres?sslmode=require`;

      for (const conn of [connectionString, directString]) {
        const client = new Client({
          connectionString: conn,
          connectionTimeoutMillis: 3000,
          ssl: { rejectUnauthorized: false }
        });

        try {
          console.log(`Connecting to ${host}...`);
          await client.connect();
          console.log(`SUCCESS! Connected with ${conn}`);
          console.log("Executing schema SQL...");
          await client.query(sql);
          console.log("Schema & seed data executed successfully!");
          await client.end();
          return true;
        } catch (err) {
          // silently continue
          await client.end().catch(() => {});
        }
      }
    }
  }
  console.log("Could not connect via direct PG connections.");
  return false;
}

tryConnect();
