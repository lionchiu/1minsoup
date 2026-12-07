# 1分鐘心靈樹窿 (1-Minute Chicken Soup Tree Hole)

A small Cantonese emotional-reset project for Hong Kong office workers （打工仔）,
live at **https://1minsoup.com** (once DNS is active — see "Deploy" below).
Two halves:

1. **文字版心靈雞湯** — a daily one-minute Cantonese text "chicken soup for the
   soul": 7 episodes (Mon–Sun), each with a matching watercolor illustration,
   a gold line （金句） and one small step （今日一小步）. The site auto-selects
   today's episode. Every episode also has its own crawlable page
   (`/soup/day-1/` … `/soup/day-7/`) with the full text in the served HTML.
2. **心靈樹窿 (tree hole)** — visitors anonymously pour out what's on their
   mind (category: 返工壓力／同事關係／感情／家庭／瞓唔好／其他， optional
   nickname, no contact details), and an AI immediately replies in warm
   Cantonese: reflect the feeling back → validate it → one small doable step.
   Submissions are saved for the site owner, who can review them in a
   PIN-gated owner view at the bottom of the page.

**Positioning guardrail:** companionship and encouragement, *not* therapy or
counselling. The tree-hole section carries a standing "this is not therapy"
note with Hong Kong crisis hotlines （撒瑪利亞防止自殺會 2896 0000 ·
生命熱線 2382 0000 · 緊急 999), and submissions containing self-harm wording
get the hotline block appended to the AI reply automatically, plus a flag in
the owner view. The crisis-term screen, reply system prompt and fallback
reply are copied verbatim from the original Space version — see
`src/lib/crisis.ts` and `src/lib/reply.ts`.

## Layout (branch `cloudflare-port`)

The original repo had the whole site nested under `website/` as a Muse
Space. That layout was restructured on this branch for a Cloudflare
Worker + Static Assets repo (lionc approved the restructure, 7 Dec 2026).
Nothing was deleted — the Space version is preserved verbatim under
`website/` (see `website/ARCHIVE.md`).

**Before** (`main`):

```
website/          Muse Space (client/, server/, drizzle/, space.json)
content/  images/  image-prompts.md  audio-samples/
```

**After** (this branch):

```
client/           React 19 + TypeScript + Tailwind client (de-Spaced)
  index.html      Shell: lang="zh-Hant-HK", meta description, favicon
  public/         Static files copied to dist/ as-is
    robots.txt    Allows all, Disallow: /api/
    _headers      Cache rules for /assets/*, /main.js, /theme.css
  (illustrations are NOT stored here — the build copies them from
   images/*.webp to dist/assets/; see "Illustrations" below)
  src/
    App.tsx       Home page: day picker (#day-N in URL), episode cards,
                  tree-hole form, PIN-gated owner view
    api.ts        Plain fetch() to /api/confess + /api/confessions
    episodes.ts   The 7 episode scripts, VERBATIM (only the image
                  plumbing changed: imports → "/assets/…" paths)
    main.tsx      React root (no SDK, no react-query)
    theme.css     Cream/amber/sage palette, focus-visible + reduced-motion
src/              Cloudflare Worker
  index.ts        Routes: /api/confess (POST), /api/confessions (GET,
                  PIN-gated), everything else → static assets
  schema.ts       Drizzle confessions table (SQLite/D1)
  lib/crisis.ts   Crisis-term screen + crisis block (verbatim)
  lib/reply.ts    Reply system prompt + fallback (verbatim), Workers AI
                  model @cf/meta/llama-3.1-8b-instruct-awq
  env.d.ts        Cloudflare Workers types
scripts/
  build-client.ts Bun.build (main.tsx → dist/main.js, production React)
                  + Tailwind v4 CLI (theme.css → dist/theme.css)
                  + copy client/public/* and index.html → dist/
                  + copy images/*.webp → dist/assets/,
                    website/icon.webp → dist/icon.webp
  prerender.ts    Generates dist/soup/day-1/ … day-7/ (full episode text
                  as plain HTML), dist/sitemap.xml, and the <noscript>
                  episode links in dist/index.html
drizzle/          SQL migrations (confessions table)
wrangler.toml     Worker + Static Assets + D1 + Workers AI bindings
                  (database_id is a placeholder until D1 is created)
website/          The original Muse Space project, VERBATIM. Do not
                  build from here — see website/ARCHIVE.md.
content/          MVP-kit.md, 7-day PDF, weekend-recording-plan.md
images/           The 8 original illustrations (1920×1280 WebP) — the
                  single source of truth; the build copies them to
                  dist/assets/, they are not duplicated in git
image-prompts.md  Prompts for regenerating / extending the illustrations
audio-samples/    AI-voice experiments for the (parked) voice version
```

## Develop

```bash
bun install
bun run typecheck   # tsc --noEmit
bun run build       # build:client + prerender → dist/
```

Serve `dist/` locally to check the static output, e.g.
`python3 -m http.server --directory dist 8130` — `/`,
`/soup/day-1/`, `/main.js`, `/theme.css`, `/sitemap.xml` should all
return 200. The `/api/*` routes need the Worker (see Deploy) and
return 401/503 without a D1 database and `OWNER_PIN`.

## Deploy — exact commands (NOT run yet)

Prerequisites: the Cloudflare zone `1minsoup.com` (id
`f7dc4600c3cda7d879c5b400e2256e37`) must be **active** first — change the
nameservers at Spaceship from `launch1/2.spaceship.net` to
`arya.ns.cloudflare.com` + `keaton.ns.cloudflare.com`, then wait for
the zone status to flip from pending to active.

```bash
# 1. Create the D1 database (once) and paste the returned id into
#    wrangler.toml (database_id) and the deploy checklist below.
bunx wrangler d1 create 1minsoup-confessions

# 2. Apply the migrations to the new database (local + remote).
bun run db:migrate:local
bun run db:migrate:remote

# 3. Set the owner-view PIN (never commit a PIN; never hardcode one).
#    The owner view sends it as the X-Owner-PIN header; it is kept in
#    memory in the browser and never stored.
bunx wrangler secret put OWNER_PIN

# 4. Point the Worker at the live domain (uncomment the routes in
#    wrangler.toml first), build, and deploy.
bun run deploy
# — or the two steps separately:
bun run build && bunx wrangler deploy
```

Optional: connect Workers Builds to this repo (GitHub → Cloudflare
dashboard → Workers & Pages → Create → connect `lionchiu/1minsoup`,
branch `main`, build command `bun run build`, deploy command
`bunx wrangler deploy`) so pushes to `main` deploy automatically,
like LionHome.

After deploy, verify: `https://1minsoup.com/` returns 200, an episode
page contains its full text, `POST /api/confess` returns an AI reply,
and `GET /api/confessions` without a PIN returns 401. Then submit the
sitemap in Google Search Console.

## Before going public

These are launch blockers, not build steps — do them before sharing
the URL widely. The tree hole is an anonymous public form.

- **Rate limiting:** create a Cloudflare Rate Limiting rule (free plan:
  1 rule) on `POST /api/confess` — e.g. 10 requests per 10 minutes per
  IP, block for 10 minutes. Consider Cloudflare Turnstile (free,
  no CAPTCHA friction for most visitors) if spam appears.
- **Moderation:** submissions are stored, never auto-published as
  indexable pages. The owner view is PIN-gated and carries
  `X-Robots-Tag: noindex`; `/api/` is disallowed in `robots.txt`.
  Decide who reads submissions and how long they are kept.
- **AI quality check:** submit a few real Cantonese vents on the
  deployed site and read the Workers AI replies. If the Cantonese is
  weaker than the Space inference was, swap `AI_MODEL` in
  `src/lib/reply.ts` to `@cf/meta/llama-3.3-70b-instruct-fp8-fast`
  (better, slower) or to an external LLM key — the prompt, fallback
  and crisis handling stay the same.
- **Owner identity:** add the owners' names / an About byline before
  launch (Google's E-E-A-T guidance: it must be clear who made the
  site; never fabricate authorship). The footer currently says only
  that the soup is human-written and the tree-hole replies are AI.
- **Search Console:** submit `https://1minsoup.com/sitemap.xml`,
  check `site:1minsoup.com` after a few days.

## Illustrations

8 warm watercolor storybook illustrations (cream / amber / muted teal, Hong
Kong office-worker scenes, no text in image): one hero tree-hole image plus
one per day. Originals in `images/`; the build copies them to
`dist/assets/` at build time (they are not duplicated in git under
`client/public/`). See `image-prompts.md` for the prompt set —
note the honest caveat in that file about reconstruction.

## Audio samples (parked voice route)

The original concept was a daily 60-second Cantonese voice note. The owner
does not want to record manually, and the built-in TTS voices tried so far
were rejected as too stiff / not native-Cantonese enough, so the voice version
is parked and the text version went first. `audio-samples/` keeps the
experiments for reference. One hard-won finding if you retry TTS: Cantonese
only reads correctly with the language set to **zh-HK** (a `yue` setting came
out in Mandarin). Native Hong Kong voices worth trying next: Microsoft
zh-HK neural voices (HiuMaan / WanLung) via Azure Speech or edge-tts.
