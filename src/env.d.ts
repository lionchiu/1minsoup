/// <reference types="@cloudflare/workers-types" />

// Env is declared in src/index.ts. This file only pulls in the
// Cloudflare Workers types (Ai, D1Database, Fetcher, ExportedHandler)
// so `bun run typecheck` knows them. Install with:
//   bun add -d @cloudflare/workers-types
