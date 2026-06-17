---
name: DB table creation via pg
description: How to create tables in Supabase from bash scripts in this workspace
---
Use pg@8.20.0 from the pnpm virtual store. Path: `/home/runner/workspace/node_modules/.pnpm/pg@8.20.0/node_modules/pg`.

**Why:** drizzle-kit push doesn't work in non-TTY environments (Replit shell). exec_sql RPC is not available on this Supabase project.

**How to apply:**
```js
const { Pool } = require('/home/runner/workspace/node_modules/.pnpm/pg@8.20.0/node_modules/pg');
const pool = new Pool({ connectionString: process.env.SUPABASE_DATABASE_URL, ssl: { rejectUnauthorized: false } });
pool.connect().then(async client => {
  await client.query('CREATE TABLE IF NOT EXISTS ...');
  client.release(); await pool.end();
});
```
