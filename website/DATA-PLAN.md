# Data Plan

## Context provenance
- `喺1分鐘心靈雞湯語音版未整好之前先整文字版心靈雞湯配合相關圖片另外整個網站要來收集大家俾人做樹窿叫做1分鐘心靈樹窿` (verbatim build request: text chicken soup first with matching illustrations, plus a site named 「1分鐘心靈樹窿」 to collect people's venting)
- `個樹窿背後要有AI比情緒價值抒發心聲嘅人` (follow-up requirement: behind the tree hole there must be an AI that gives emotional value back to the person venting — the AI reply is the core feature)
- `頭 7 集完整稿` in `~/workspace/your_files/1-min-chicken-soup-workers/MVP-kit.md` (the user's own finished 7 episode scripts, Day 1 Monday – Day 7 Sunday, each with 主題、金句、今日一小步 and full 稿 text — used verbatim as Section 1 content)
- Brand guardrails from the same MVP-kit.md: 「唔用『治療、治癒抑鬱／焦慮』等字眼；定位係陪伴同鼓勵，唔係輔導」 (shaped the standing not-therapy note and the AI reply system prompt)

## Tested sources
### User's own MVP kit (7 episode scripts)
**Used by**: client build-time content (Section 1 cards)
**Test command**: `muse.read ~/workspace/your_files/1-min-chicken-soup-workers/MVP-kit.md`
**Sample output**: Day 1 星期一「朝早已經攰」金句「人唔係靠突然充滿電，係靠每日慳返少少電。」… Day 7 星期日「唔想返工嘅夜晚」— all 7 episodes present with title, 金句， 今日一小步 and full text
**Processing**: transcribed verbatim into a typed content module in the client; no edits to wording

### Watercolor illustrations (8 files, local)
**Used by**: client build-time assets (hero + one per day card)
**Test command**: `gm identify` on every .webp in `~/workspace/your_files/1-min-chicken-soup-workers/images/`
**Sample output**: all 8 files WEBP 1920x1280 — hero tree-hole, day1-monday, day2-tuesday, day3-wednesday, day4-thursday, day5-friday, day6-saturday, day7-sunday; hero and Day 1 visually inspected: warm watercolor, big banyan tree with glowing hollow and letters (hero), HK office worker by a harbour-view window (Day 1)
**Processing**: copied byte-for-byte into `client/src/assets/` and imported by the client; meaningful Cantonese alt text per image

### ctx.inference (AI tree-hole reply)
**Used by**: `submitConfession` server action
**Test command**: `bun /opt/muse/assets/spaces/ts-runtime/dist/probe-ctx.js < /tmp/probe-inference.ts` with `ctx.inference.complete(prompt, { system, schema: z.object({ reply: z.string() }) })`
**Sample output**: for a sample OT/返工壓力 submission, returned a ~170-character Cantonese reply that reflected the specifics (OT 到十點、臨收工派新嘢、聽朝九點交）, validated the feeling （唔係你懶，係你真係用盡晒力）, and closed with one small doable step （飲幾啖暖水、放空五分鐘） — exactly the required emotional-value shape
**Processing**: system prompt fixed in the action (reflect back → validate → one small comfort/step, 100–200 chars, never diagnose, never claim to be a therapist or human); a keyword screen for self-harm/suicide terms runs before inference and, when hit, the action appends the fixed HK crisis block （撒瑪利亞防止自殺會 2896 0000、生命熱線 2382 0000、緊急 999) to whatever reply is returned; on inference failure the submission is still saved and a warm canned fallback reply is returned so the visitor is never met with an error

## Long-term data behavior
- **Refresh policy**: none — chicken-soup content is the user's fixed 7 scripts; tree-hole submissions are created by visitors at runtime. No scheduled refresh.
- **Growth**: one `confessions` row per submission (text, optional category, optional nickname, share-consent flag, AI reply, crisis-flag, created_at); grows unbounded by design, owner view paginates by limit.
- **Ordering**: owner/admin view lists newest first.
- **Time semantics**: created_at stored as timestamp_ms at insert; rendered viewer-local in the owner view.

## Rejected approaches
- **Tried**: `ctx.inference.complete({ system, messages, schema })` single-object call in the probe
  **Why rejected**: runtime API is `complete(prompt, options)` — first probe failed with 'requires a schema'; corrected signature verified working with real output above.
- **Tried**: generating Day 3 / Day 4 illustrations during this build
  **Why rejected**: unnecessary — the parent supplied all 8 finished illustrations (Day 3 and Day 4 landed at 02:13–02:14, after the earlier partial set); all 8 verified on disk at 1920x1280.
