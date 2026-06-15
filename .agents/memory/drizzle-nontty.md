---
name: Drizzle non-TTY migration
description: drizzle-kit push fails in non-interactive environments because it prompts the user. Use direct SQL instead.
---

## Rule
Never run `pnpm --filter @workspace/db run push` from bash or agent tools. It hangs waiting for interactive input.

**Why:** `drizzle-kit push` shows an interactive confirmation prompt ("Are you sure?") before applying schema changes. In non-TTY environments (agent bash, CI) there is no stdin to respond, so the command hangs indefinitely.

**How to apply:**
- For development schema changes: apply SQL directly via the `executeSql()` callback in `code_execution`, or via the Supabase SQL editor.
- Extract the SQL from `drizzle-kit generate` output and apply it manually.
- For production: use the database skill with `environment: "production"` to run migrations.
