# 1分鐘心靈樹窿 (1-Minute Chicken Soup Tree Hole)

A small Cantonese emotional-reset project for Hong Kong office workers （打工仔）,
built as a prototype in December 2026. Two halves:

1. **文字版心靈雞湯** — a daily one-minute Cantonese text "chicken soup for the
   soul": 7 episodes (Mon–Sun), each with a matching watercolor illustration,
   a gold line （金句） and one small step （今日一小步）. The site auto-selects
   today's episode.
2. **心靈樹窿 (tree hole)** — visitors anonymously pour out what's on their
   mind (category: 返工壓力／同事關係／感情／家庭／瞓唔好／其他， optional
   nickname, no contact details), and an AI immediately replies in warm
   Cantonese: reflect the feeling back → validate it → one small doable step.
   Submissions are saved for the site owner, who can review them in an
   owner view at the bottom of the page.

**Positioning guardrail:** companionship and encouragement, *not* therapy or
counselling. No 「治療／治癒抑鬱／焦慮」 language anywhere. The tree-hole
section carries a standing "this is not therapy" note with Hong Kong crisis
hotlines （撒瑪利亞防止自殺會 2896 0000 · 生命熱線 2382 0000 · 緊急 999), and
submissions containing self-harm wording get the hotline block appended to the
AI reply automatically, plus a flag in the owner view.

## What's in this package

```
website/          Full source of the working site (see "Running it" below)
  client/         React 19 + TypeScript + Tailwind client
    src/episodes.ts   The 7 episode scripts as typed content
    src/assets/       The 8 illustrations as used by the site
  server/src/     Server actions (submitConfession, listConfessions) + schema
  drizzle/        SQL migrations (confessions table)
  DATA-PLAN.md    Design notes: data model, AI reply spec, safety behaviour
content/
  MVP-kit.md                          Original MVP kit: brand, all 7 scripts,
                                      recording checklist, 14-day launch plan,
                                      recruitment copy, pricing
  chicken-soup-text-version-7-days.pdf  Shareable 9-page text edition (7 days
                                      + illustrations + tree-hole explainer)
  weekend-recording-plan.md           Earlier voice-version plan (superseded)
images/           The 8 original illustrations (1920×1280 WebP), clean names
image-prompts.md  Prompts for regenerating / extending the illustration set
audio-samples/    AI-voice experiments for the (parked) voice version — see below
```

## Running it

The site was built as a **Muse Space** (a full-stack artifact inside the Muse
app), so two pieces are platform-specific and need replacing for public
hosting:

- `@hatch/space-sdk` in `website/package.json` points at a local file path and
  won't resolve outside Muse. The server actions in
  `website/server/src/actions.ts` use two platform services:
  - `ctx.inference.complete(prompt, { system, schema })` for the AI reply —
    swap in any LLM API call. The full system prompt, crisis-term screen and
    fallback reply are in `actions.ts`; keep them.
  - `ctx.db` (Drizzle over SQLite) for storing submissions — the schema is in
    `website/server/src/schema.ts` and migrations in `website/drizzle/`, so
    pointing Drizzle at your own SQLite/Postgres is straightforward.
- The client is plain React + Tailwind and ports as-is; `client/src/api.ts`
  is the only file that talks to the actions layer, so repoint it at your own
  API routes.

Suggested public stack: static client on any host + one small API endpoint
(submit + owner list) + SQLite + an LLM API key. Add rate limiting and basic
abuse controls before opening the tree hole to the public — it's an anonymous
submission form.

**Not included on purpose:** the live `app.db` submissions database (visitor
privacy — start with an empty `confessions` table from the migrations),
`node_modules`, and build outputs.

## Illustrations

8 warm watercolor storybook illustrations (cream / amber / muted teal, Hong
Kong office-worker scenes, no text in image): one hero tree-hole image plus
one per day. Originals in `images/`; the site uses copies in
`website/client/src/assets/`. See `image-prompts.md` for the prompt set —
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
