// 1分鐘心靈樹窿 — Cloudflare Worker + Static Assets.
//
// Routes:
//   GET  /                        static home page (dist/index.html)
//   GET  /soup/day-N/             static pre-rendered episode pages
//   GET  /sitemap.xml /robots.txt static SEO files (generated at build)
//   POST /api/confess             anonymous tree-hole submission → AI reply
//   GET  /api/confessions         owner view, PIN-gated (X-Owner-PIN)
//
// Everything else is served from the built client in dist/ via the
// ASSETS binding. No submission is ever published as an indexable page;
// the API routes carry `X-Robots-Tag: noindex`.
//
// Safety, kept from the Muse Space version (archive/muse-space/):
// crisis-term screen + crisis block, fallback reply on AI failure,
// 2000-character max, no contact details collected, submissions only
// in D1. See README.md "Before going public" for the rate-limiting
// and moderation steps that must be enabled before launch.

import { desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";
import { CRISIS_BLOCK, screenCrisis } from "./lib/crisis";
import { generateReply } from "./lib/reply";

export interface Env {
  DB: D1Database;
  AI: Ai;
  ASSETS: Fetcher;
  /** Set with `wrangler secret put OWNER_PIN`. Never hardcode a PIN. */
  OWNER_PIN: string;
}

const CATEGORIES = [
  "返工壓力",
  "同事關係",
  "感情",
  "家庭",
  "瞓唔好",
  "其他",
] as const;
type Category = (typeof CATEGORIES)[number];

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });
}

/** Constant-time string compare, so a wrong PIN does not leak how
 *  many leading characters were right. */
function pinMatches(provided: string, expected: string): boolean {
  if (provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < provided.length; i++) {
    diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

async function handleConfess(request: Request, env: Env): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "收唔到你嘅心事，請你再試一次。" }, 400);
  }
  if (!isRecord(body)) {
    return json({ error: "收唔到你嘅心事，請你再試一次。" }, 400);
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) {
    return json({ error: "寫低少少你嘅心事先啦，唔使長，一句都得。" }, 400);
  }
  if (text.length > 2000) {
    return json({ error: "心事最多 2000 字，寫短少少再試過。" }, 400);
  }
  const category =
    typeof body.category === "string" &&
    (CATEGORIES as readonly string[]).includes(body.category)
      ? (body.category as Category)
      : undefined;
  const nickname =
    typeof body.nickname === "string" ? body.nickname.trim() : "";
  if (nickname.length > 30) {
    return json({ error: "花名最多 30 字。" }, 400);
  }
  const shareConsent = body.shareConsent === true;

  const crisis = screenCrisis(text);

  // AI reply first (or the warm fallback on any failure — the visitor
  // is never met with an error after pouring their heart out).
  let reply = await generateReply(env.AI, category, text);
  if (crisis) {
    reply = `${reply}\n\n${CRISIS_BLOCK}`;
  }

  const db = drizzle(env.DB, { schema });
  const inserted = await db
    .insert(schema.confessions)
    .values({
      text,
      category: category ?? null,
      nickname: nickname ? nickname : null,
      shareConsent,
      reply,
      crisisFlag: crisis,
    })
    .returning({ id: schema.confessions.id });
  const row = inserted[0];
  if (!row) {
    return json({ error: "樹窿啱啱收唔到你嘅心事，請你再試一次。" }, 500);
  }
  return json({ id: row.id, reply, crisis });
}

async function handleListConfessions(
  request: Request,
  env: Env,
): Promise<Response> {
  if (!env.OWNER_PIN) {
    return json({ error: "站主查看未設定，請站主設定 PIN 碼先。" }, 503);
  }
  const pin = request.headers.get("X-Owner-PIN") ?? "";
  if (!pinMatches(pin, env.OWNER_PIN)) {
    return json({ error: "PIN 唔啱，請再試過。" }, 401);
  }
  const url = new URL(request.url);
  const limit = Math.min(
    Math.max(Number(url.searchParams.get("limit") ?? "50") || 50, 1),
    200,
  );
  const db = drizzle(env.DB, { schema });
  const rows = await db
    .select()
    .from(schema.confessions)
    .orderBy(desc(schema.confessions.id))
    .limit(limit);
  return json({
    confessions: rows.map((row) => ({
      id: row.id,
      text: row.text,
      category: row.category,
      nickname: row.nickname,
      shareConsent: row.shareConsent,
      reply: row.reply,
      crisis: row.crisisFlag,
      created_at: row.createdAt.toISOString(),
    })),
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/confess") {
      if (request.method !== "POST") {
        return json({ error: "呢個位置只接受 POST。" }, 405);
      }
      return handleConfess(request, env);
    }

    if (url.pathname === "/api/confessions") {
      if (request.method !== "GET") {
        return json({ error: "呢個位置只接受 GET。" }, 405);
      }
      return handleListConfessions(request, env);
    }

    // Static site (home, /soup/day-N/, sitemap, robots, assets).
    const res = await env.ASSETS.fetch(request);
    // The owner view lives inside the home page app, not on its own
    // URL — but belt and braces: never let an API response be indexed.
    if (res.headers.get("content-type")?.includes("text/html")) {
      const headers = new Headers(res.headers);
      headers.set("x-content-type-options", "nosniff");
      headers.set("referrer-policy", "strict-origin-when-cross-origin");
      return new Response(res.body, { status: res.status, headers });
    }
    return res;
  },
} satisfies ExportedHandler<Env>;
