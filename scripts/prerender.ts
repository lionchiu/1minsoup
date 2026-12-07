// Pre-render the 7 episode pages as plain HTML + sitemap.
//
//   bun scripts/prerender.ts     (run AFTER `bun run build:client`)
//
// Why: the episode text must be in the served HTML, not JS-only, or
// search engines cannot reliably read it (see
// custom-skills/google-search-essentials). Each episode gets one
// crawlable URL — /soup/day-1/ … /soup/day-7/ — with a descriptive
// Traditional Chinese <title>/<h1>, the full body, quote and step,
// the illustration with Cantonese alt text, and real <a href> links
// to home, the previous/next episode, and the tree hole.
//
// Also writes dist/sitemap.xml and injects the episode link list
// into the <noscript> block of dist/index.html.
//
// Episode wording comes straight from client/src/episodes.ts —
// verbatim from the owner's scripts. Do not paraphrase it here.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { EPISODES, type Episode } from "../client/src/episodes";

const ROOT = import.meta.dir + "/..";
const SITE = "https://1minsoup.com";
const TODAY = "2026-12-07";

function esc(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function episodeLinks(currentDay?: number): string {
  return EPISODES.map((e) =>
    e.day === currentDay
      ? `<span aria-current="page">${esc(e.weekday)}：${esc(e.theme)}</span>`
      : `<a href="/soup/day-${e.day}/">${esc(e.weekday)}：${esc(e.theme)}</a>`,
  ).join(" · ");
}

function pageShell(opts: {
  title: string;
  description: string;
  canonical: string;
  image: string;
  jsonLd: string;
  body: string;
}): string {
  return `<!doctype html>
<html lang="zh-Hant-HK">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" content="#fbf5ea" />
    <meta name="description" content="${esc(opts.description)}" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${esc(opts.title)}" />
    <meta property="og:description" content="${esc(opts.description)}" />
    <meta property="og:url" content="${esc(opts.canonical)}" />
    <meta property="og:image" content="${esc(opts.image)}" />
    <link rel="canonical" href="${esc(opts.canonical)}" />
    <link rel="icon" type="image/webp" href="/icon.webp" />
    <link rel="stylesheet" href="/theme.css" />
    <title>${esc(opts.title)}</title>
    <script type="application/ld+json">${opts.jsonLd}</script>
  </head>
  <body>
${opts.body}
  </body>
</html>
`;
}

function episodePage(e: Episode): string {
  const prev = EPISODES.find((x) => x.day === e.day - 1);
  const next = EPISODES.find((x) => x.day === e.day + 1);
  const url = `${SITE}/soup/day-${e.day}/`;
  const title = `Day ${e.day} ${e.weekday}「${e.theme}」｜1分鐘心靈樹窿`;
  const description = `${e.theme} — ${e.quote} 每日一分鐘廣東話心靈雞湯，畀返工攰嘅香港打工仔。`;
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `${e.weekday}「${e.theme}」`,
    image: `${SITE}${e.image}`,
    author: {
      "@type": "Organization",
      name: "1分鐘心靈樹窿",
      url: `${SITE}/`,
    },
    publisher: {
      "@type": "Organization",
      name: "1分鐘心靈樹窿",
      url: `${SITE}/`,
    },
    inLanguage: "zh-Hant-HK",
    datePublished: TODAY,
  });

  const body = `    <a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-[var(--text)]">跳去主要內容</a>
    <div class="min-h-screen bg-[var(--bg)] font-[family-name:var(--font-sans-hk)]">
      <header class="mx-auto w-full max-w-3xl px-4 pt-6">
        <p class="text-center text-sm"><a href="/" class="font-medium text-[var(--accent-strong)] underline underline-offset-4 hover:text-[var(--accent)]">← 返去 1分鐘心靈樹窿主頁</a></p>
      </header>
      <main id="main" class="mx-auto w-full max-w-3xl px-4 pb-16">
        <article class="mt-6 overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] shadow-[0_2px_14px_rgba(62,50,38,0.06)]">
          <img src="${esc(e.image)}" alt="${esc(e.imageAlt)}" width="1920" height="1280" fetchpriority="high" class="aspect-[3/2] w-full object-cover" />
          <div class="min-w-0 p-5">
            <p class="text-sm font-medium text-[var(--accent)]">Day ${e.day} · ${esc(e.weekday)}</p>
            <h1 class="mt-1 font-[family-name:var(--font-serif-hk)] text-2xl font-semibold text-[var(--text)]">${esc(e.theme)}</h1>
            <blockquote class="mt-4 rounded-r-xl border-l-4 border-[var(--accent)] bg-[var(--peach)] px-4 py-3">
              <p class="text-xs font-medium tracking-wide text-[var(--accent-strong)]">今日金句</p>
              <p class="mt-1 font-[family-name:var(--font-serif-hk)] text-lg leading-relaxed text-[var(--text)]">${esc(e.quote)}</p>
            </blockquote>
            <p class="mt-4 break-words text-base leading-[1.9] text-[var(--text)]">${esc(e.body)}</p>
            <div class="mt-4 rounded-xl bg-[var(--sage-soft)] px-4 py-3">
              <p class="text-xs font-medium tracking-wide text-[var(--sage)]">今日一小步</p>
              <p class="mt-1 text-base leading-relaxed text-[var(--text)]">${esc(e.step)}</p>
            </div>
          </div>
        </article>

        <nav aria-label="其他日子嘅雞湯" class="mt-8 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span>${prev ? `<a href="/soup/day-${prev.day}/" class="font-medium text-[var(--accent-strong)] underline underline-offset-4 hover:text-[var(--accent)]">← 上一集：${esc(prev.weekday)} ${esc(prev.theme)}</a>` : ""}</span>
          <span>${next ? `<a href="/soup/day-${next.day}/" class="font-medium text-[var(--accent-strong)] underline underline-offset-4 hover:text-[var(--accent)]">下一集：${esc(next.weekday)} ${esc(next.theme)} →</a>` : ""}</span>
        </nav>

        <p class="mt-6 text-sm leading-relaxed text-[var(--dim)]">成個星期嘅湯：${episodeLinks(e.day)}</p>

        <section aria-labelledby="tree-hole-cta" class="mt-10 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 id="tree-hole-cta" class="font-[family-name:var(--font-serif-hk)] text-xl font-semibold text-[var(--text)]">心靈樹窿</h2>
          <p class="mt-2 text-base leading-relaxed text-[var(--dim)]">有啲嘢，唔方便同身邊嘅人講，可以講畀呢棵樹聽。去主頁寫低你嘅心事，樹窿會靜靜聽晒，再溫柔咁回你一句。全程匿名。</p>
          <p class="mt-4"><a href="/#tree-hole" class="rounded-full bg-[var(--sage)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90">去樹窿講下</a></p>
        </section>

        <div class="mt-6 rounded-[var(--radius)] bg-[var(--sage-soft)] p-5">
          <p class="text-sm font-semibold text-[var(--sage)]">如果你而家好辛苦，唔好一個人頂</p>
          <ul class="mt-2 space-y-1.5 text-base leading-relaxed text-[var(--text)]">
            <li>撒瑪利亞防止自殺會（24 小時）：<a href="tel:28960000" class="font-semibold underline">2896 0000</a></li>
            <li>生命熱線：<a href="tel:23820000" class="font-semibold underline">2382 0000</a></li>
            <li>緊急情況：<a href="tel:999" class="font-semibold underline">999</a></li>
          </ul>
        </div>
        <p class="mt-4 text-xs leading-relaxed text-[var(--dim)]">呢度係一個陪伴同抒發嘅空間，唔係心理治療或者輔導。情緒真係頂唔順，記得搵專業人士或者可信嘅人傾，唔好自己死頂。</p>

        <footer class="mt-14 border-t border-[var(--border)] pt-6 text-center">
          <p class="font-[family-name:var(--font-serif-hk)] text-base text-[var(--text)]">1分鐘心靈樹窿</p>
          <p class="mt-1 text-sm leading-relaxed text-[var(--dim)]">陪伴同鼓勵，唔係治療。攰嘅時候，返嚟坐下。</p>
        </footer>
      </main>
    </div>`;

  return pageShell({
    title,
    description,
    canonical: url,
    image: `${SITE}${e.image}`,
    jsonLd,
    body,
  });
}

for (const e of EPISODES) {
  const dir = `${ROOT}/dist/soup/day-${e.day}`;
  await mkdir(dir, { recursive: true });
  await writeFile(`${dir}/index.html`, episodePage(e));
}

// Sitemap — home + 7 episode pages only. Tree-hole submissions are
// never pages, and /api/* is disallowed in robots.txt.
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}/</loc><lastmod>${TODAY}</lastmod></url>
${EPISODES.map((e) => `  <url><loc>${SITE}/soup/day-${e.day}/</loc><lastmod>${TODAY}</lastmod></url>`).join("\n")}
</urlset>
`;
await writeFile(`${ROOT}/dist/sitemap.xml`, sitemap);

// Inject the episode link list into the <noscript> block of the home page.
const indexPath = `${ROOT}/dist/index.html`;
const indexHtml = await readFile(indexPath, "utf-8");
const noscriptLinks = `<ul>\n${EPISODES.map((e) => `          <li><a href="/soup/day-${e.day}/">${esc(e.weekday)}：${esc(e.theme)} — ${esc(e.quote)}</a></li>`).join("\n")}\n        </ul>`;
if (!indexHtml.includes("<!-- noscript-episode-links -->")) {
  throw new Error("dist/index.html is missing the <!-- noscript-episode-links --> marker");
}
await writeFile(
  indexPath,
  indexHtml.replace("<!-- noscript-episode-links -->", noscriptLinks),
);

console.log(
  `pre-rendered ${EPISODES.length} episode pages → dist/soup/day-1/ … day-7/ + sitemap.xml`,
);
