# Archived: the original Muse Space version

This directory is the **verbatim** Muse Space build of 1分鐘心靈樹窿
(created 7 Dec 2026), kept at its original location `website/`.

- Do not build from here. It needs `@hatch/space-sdk` and the Muse
  Space runtime, which do not exist outside Muse.
- Do not edit it — it is the reference for what was ported. The
  ported code lives at the repo root (`client/`, `src/`, `drizzle/`,
  `scripts/`). If something in the port looks wrong, diff it against
  the files here first.
- Its own `AGENTS.md` (build only through the web-artifact tools)
  still applies to this directory and only this directory.
- The live submissions database (`app.db`) was never in the repo
  and is not here — the public site starts with an empty `confessions`
  table from `drizzle/`.
