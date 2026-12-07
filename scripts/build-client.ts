// Build the React client into dist/.
//
//   bun scripts/build-client.ts
//
// Steps:
//  1. Bun.build bundles client/src/main.tsx → dist/main.js
//     (React 19, browser target, minified).
//  2. Tailwind v4 CLI compiles client/src/theme.css → dist/theme.css.
//  3. client/public/* (robots.txt, _headers) is copied to dist/ as-is.
//  4. Illustrations are copied from images/*.webp → dist/assets/ and
//     the favicon from website/icon.webp → dist/icon.webp at build
//     time. The images are NOT duplicated in git under client/public/
//     — images/ is the single source of truth (the .webp files are
//     byte-identical to the ones in website/client/src/assets/).
//
// No @hatch/space-sdk, no Vite: Bun does the bundling, the Tailwind
// CLI does the CSS. Run `bun run prerender` after this to generate
// the episode pages, sitemap and the noscript links in dist/index.html.

import { cp, mkdir, readdir } from "node:fs/promises";
import { $ } from "bun";

const ROOT = import.meta.dir + "/..";

async function copyPublic() {
  const pub = `${ROOT}/client/public`;
  const entries = await readdir(pub, { withFileTypes: true });
  for (const entry of entries) {
    await cp(`${pub}/${entry.name}`, `${ROOT}/dist/${entry.name}`, {
      recursive: true,
    });
  }
}

async function copyImages() {
  // images/ is the single source of truth; dist/assets/ is build output.
  await mkdir(`${ROOT}/dist/assets`, { recursive: true });
  const imgs = await readdir(`${ROOT}/images`);
  for (const name of imgs.filter((n) => n.endsWith(".webp"))) {
    await cp(`${ROOT}/images/${name}`, `${ROOT}/dist/assets/${name}`);
  }
  await cp(`${ROOT}/website/icon.webp`, `${ROOT}/dist/icon.webp`);
}

const result = await Bun.build({
  entrypoints: [`${ROOT}/client/src/main.tsx`],
  outdir: `${ROOT}/dist`,
  target: "browser",
  minify: true,
  // Without this, React ships its development build (jsxDEV +
  // warnings) — ~2x the size and slower. Production only.
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  naming: {
    entry: "main.js",
    chunk: "chunk-[hash].js",
    asset: "assets/[name]-[hash].[ext]",
  },
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  throw new Error("Bun.build failed");
}

await mkdir(`${ROOT}/dist`, { recursive: true });
await cp(`${ROOT}/client/index.html`, `${ROOT}/dist/index.html`);

// Tailwind v4 standalone CLI (ships inside the `tailwindcss` package).
await $`bun x tailwindcss -i ./client/src/theme.css -o ./dist/theme.css --minify`.cwd(ROOT);

await copyPublic();
await copyImages();

console.log(
  "client built → dist/ (main.js, theme.css, index.html, public/*, assets/*.webp, icon.webp)",
);
