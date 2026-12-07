// 「1分鐘心靈樹窿」— text chicken soup for Hong Kong office workers,
// plus an anonymous tree hole that answers back with a warm AI reply.
//
// Page shape (mobile-first, one column):
//   hero (tree illustration) → 今日雞湯 (7 episode cards, today first)
//   → 心靈樹窿 (composer + AI reply + crisis hotlines)
//   → 站主查看 (owner view of saved submissions, collapsed by default)
//
// Ported from the Muse Space version (see archive/muse-space/):
// no @hatch/space-sdk, no react-query — plain fetch() to /api/confess
// and /api/confessions (see ./api.ts). Episode wording is verbatim
// from the owner's scripts (see ./episodes.ts).

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  listConfessions,
  submitConfession,
  type Category,
  type Confession,
} from "./api";
import { EPISODES, type Episode } from "./episodes";

const HERO_IMG = "/assets/hero-tree-hole.webp";
const HERO_ALT =
  "水彩插畫：一棵大樹，樹幹有個發光嘅樹窿，窿邊貼滿一封封信，樹下有一張長凳，背景係黃昏嘅城市";

const CATEGORIES: readonly Category[] = [
  "返工壓力",
  "同事關係",
  "感情",
  "家庭",
  "瞓唔好",
  "其他",
];

/** JS getDay(): 0=Sun..6=Sat → episode day 1=Mon..7=Sun. */
function todayEpisodeDay(): number {
  return ((new Date().getDay() + 6) % 7) + 1;
}

/** Day picker state is reflected in the URL hash (#day-3) so a day
 *  can be linked to and the back button works. */
function dayFromHash(): number {
  const match = window.location.hash.match(/^#day-([1-7])$/);
  return match?.[1] ? Number(match[1]) : todayEpisodeDay();
}

function EpisodeCard({ episode, large }: { episode: Episode; large?: boolean }) {
  return (
    <article className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] shadow-[0_2px_14px_rgba(62,50,38,0.06)]">
      <img
        src={episode.image}
        alt={episode.imageAlt}
        width={1920}
        height={1280}
        className="aspect-[3/2] w-full object-cover"
        loading={large ? "eager" : "lazy"}
        {...(large ? { fetchPriority: "high" as const } : {})}
      />
      <div className="min-w-0 p-5">
        <p className="text-sm font-medium text-[var(--accent)]">
          Day {episode.day} · {episode.weekday}
        </p>
        <h3
          className={`mt-1 font-[family-name:var(--font-serif-hk)] font-semibold text-[var(--text)] ${
            large ? "text-2xl" : "text-xl"
          }`}
        >
          <a
            href={`/soup/day-${episode.day}/`}
            className="underline-offset-4 hover:underline"
          >
            {episode.theme}
          </a>
        </h3>
        <blockquote className="mt-4 rounded-r-xl border-l-4 border-[var(--accent)] bg-[var(--peach)] px-4 py-3">
          <p className="text-xs font-medium tracking-wide text-[var(--accent-strong)]">
            今日金句
          </p>
          <p className="mt-1 font-[family-name:var(--font-serif-hk)] text-lg leading-relaxed text-[var(--text)]">
            {episode.quote}
          </p>
        </blockquote>
        <p className="mt-4 break-words text-base leading-[1.9] text-[var(--text)]">
          {episode.body}
        </p>
        <div className="mt-4 rounded-xl bg-[var(--sage-soft)] px-4 py-3">
          <p className="text-xs font-medium tracking-wide text-[var(--sage)]">
            今日一小步
          </p>
          <p className="mt-1 text-base leading-relaxed text-[var(--text)]">
            {episode.step}
          </p>
        </div>
        <p className="mt-4 text-sm">
          <a
            href={`/soup/day-${episode.day}/`}
            className="font-medium text-[var(--accent-strong)] underline underline-offset-4 hover:text-[var(--accent)]"
          >
            睇呢集全文（{episode.weekday}）
          </a>
        </p>
      </div>
    </article>
  );
}

function TreeHole() {
  const [text, setText] = useState("");
  const [category, setCategory] = useState<Category | undefined>(undefined);
  const [nickname, setNickname] = useState("");
  const [shareConsent, setShareConsent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [reply, setReply] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const replyRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    if (!text.trim()) {
      setFormError("寫低少少你嘅心事先啦，唔使長，一句都得。");
      textRef.current?.focus();
      return;
    }
    setPending(true);
    try {
      const data = await submitConfession({
        text: text.trim(),
        category,
        nickname: nickname.trim() ? nickname.trim() : undefined,
        shareConsent,
      });
      setReply(data.reply);
      setText("");
      setCategory(undefined);
      setNickname("");
      setShareConsent(false);
      requestAnimationFrame(() => {
        const reduceMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        replyRef.current?.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "center",
        });
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "樹窿啱啱收唔到你嘅心事，請你再試一次。",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <section id="tree-hole" aria-labelledby="tree-hole-heading" className="mt-14">
      <h2
        id="tree-hole-heading"
        className="font-[family-name:var(--font-serif-hk)] text-2xl font-semibold text-[var(--text)]"
      >
        心靈樹窿
      </h2>
      <p className="mt-2 text-base leading-relaxed text-[var(--dim)]">
        有啲嘢，唔方便同身邊嘅人講，可以講畀呢棵樹聽。寫低你嘅心事，樹窿會靜靜聽晒，再溫柔咁回你一句。全程匿名，唔使留名、唔使留聯絡方法。
      </p>

      <form
        onSubmit={handleSubmit}
        aria-labelledby="tree-hole-heading"
        className="mt-5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_2px_14px_rgba(62,50,38,0.06)]"
      >
        <label
          htmlFor="confession-text"
          className="text-base font-medium text-[var(--text)]"
        >
          你嘅心事
        </label>
        <textarea
          ref={textRef}
          id="confession-text"
          name="confession-text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (formError) setFormError(null);
          }}
          rows={6}
          maxLength={2000}
          required
          aria-invalid={formError ? true : undefined}
          aria-describedby="confession-count"
          placeholder="例如：今日又 OT 到好夜，心入面有啲嘢唔知同邊個講…"
          className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base leading-relaxed text-[var(--text)] placeholder:text-[var(--dim)] focus:border-[var(--accent)]"
        />
        <p id="confession-count" className="mt-1 text-right text-xs text-[var(--dim)]">
          {text.length} / 2000 字
        </p>

        <fieldset className="mt-4">
          <legend className="text-sm font-medium text-[var(--text)]">
            係關於咩嘅？（唔揀都得）
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const active = category === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(active ? undefined : c)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors hover:opacity-90 ${
                    active
                      ? "bg-[var(--sage)] text-white"
                      : "bg-[var(--sage-soft)] text-[var(--sage)]"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </fieldset>

        <label
          htmlFor="confession-nickname"
          className="mt-5 block text-sm font-medium text-[var(--text)]"
        >
          匿名花名（唔填都得）
        </label>
        <input
          id="confession-nickname"
          name="confession-nickname"
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={30}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="例如：夜歸人…"
          className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-base text-[var(--text)] placeholder:text-[var(--dim)] focus:border-[var(--accent)]"
        />

        <label className="mt-5 flex min-h-9 cursor-pointer items-start gap-3 text-sm leading-relaxed text-[var(--text)]">
          <input
            type="checkbox"
            name="share-consent"
            checked={shareConsent}
            onChange={(e) => setShareConsent(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[#66795a]"
          />
          <span>
            我同意將呢段心事匿名分享喺呢個網站，畀同路人睇到（唔會顯示任何可以認到我嘅資料）
          </span>
        </label>

        {formError ? (
          <p role="alert" className="mt-4 text-sm font-medium text-[#b3402e]">
            {formError}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="mt-5 w-full rounded-full bg-[var(--accent)] px-6 py-3.5 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "樹窿聽緊你講…" : "講畀樹窿聽"}
        </button>
        <p className="mt-3 text-center text-xs leading-relaxed text-[var(--dim)]">
          回覆由 AI 即時寫畀你，唔係真人；你嘅心事會儲存低，畀站主之後睇返同整理。
        </p>
      </form>

      {reply ? (
        <div
          ref={replyRef}
          className="mt-6 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--peach)] p-5"
          aria-live="polite"
        >
          <p className="text-sm font-semibold text-[var(--accent-strong)]">
            樹窿回你：
          </p>
          {reply.split(/\n{2,}/).map((para, i) => (
            <p
              key={i}
              className="mt-2 font-[family-name:var(--font-serif-hk)] text-lg leading-[1.9] text-[var(--text)]"
            >
              {para}
            </p>
          ))}
          <p className="mt-4 text-sm text-[var(--dim)]">
            你嘅心事已經收好喇。想再講，隨時返嚟。
          </p>
        </div>
      ) : null}

      <div className="mt-6 rounded-[var(--radius)] bg-[var(--sage-soft)] p-5">
        <p className="text-sm font-semibold text-[var(--sage)]">
          如果你而家好辛苦，唔好一個人頂
        </p>
        <ul className="mt-2 space-y-1.5 text-base leading-relaxed text-[var(--text)]">
          <li>
            撒瑪利亞防止自殺會（24 小時）：{" "}
            <a href="tel:28960000" className="font-semibold underline">
              2896 0000
            </a>
          </li>
          <li>
            生命熱線：{" "}
            <a href="tel:23820000" className="font-semibold underline">
              2382 0000
            </a>
          </li>
          <li>
            緊急情況：{" "}
            <a href="tel:999" className="font-semibold underline">
              999
            </a>
          </li>
        </ul>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-[var(--dim)]">
        呢度係一個陪伴同抒發嘅空間，唔係心理治療或者輔導。情緒真係頂唔順，記得搵專業人士或者可信嘅人傾，唔好自己死頂。
      </p>
    </section>
  );
}

function OwnerView() {
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [confessions, setConfessions] = useState<Confession[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unlock = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const rows = await listConfessions(pin);
      setConfessions(rows);
      setUnlocked(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "載入唔到，請你再試一次。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-labelledby="owner-heading" className="mt-14">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-5 py-4 text-left hover:opacity-90"
      >
        <span
          id="owner-heading"
          className="text-base font-semibold text-[var(--text)]"
        >
          站主查看：收集到嘅心事
        </span>
        <span aria-hidden="true" className="text-[var(--dim)]">
          {open ? "收起" : "展開"}
        </span>
      </button>

      {open ? (
        <div className="mt-4 space-y-4">
          {!unlocked ? (
            <form
              onSubmit={unlock}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <label
                htmlFor="owner-pin"
                className="text-sm font-medium text-[var(--text)]"
              >
                站主 PIN 碼
              </label>
              <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                呢度只係畀站主睇，唔會喺搜尋結果出現。PIN 碼只會用嚟開呢一次，唔會儲存喺你部機。
              </p>
              <input
                id="owner-pin"
                name="owner-pin"
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                inputMode="numeric"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                required
                placeholder="輸入 PIN 碼…"
                className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-base text-[var(--text)] placeholder:text-[var(--dim)] focus:border-[var(--accent)]"
              />
              {error ? (
                <p role="alert" className="mt-3 text-sm font-medium text-[#b3402e]">
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={loading}
                className="mt-4 w-full rounded-full bg-[var(--sage)] px-6 py-3 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {loading ? "開緊…" : "查看心事"}
              </button>
            </form>
          ) : confessions.length === 0 ? (
            <p className="rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-[var(--surface)] p-5 text-base text-[var(--dim)]">
              暫時未有投稿。有人嚟樹窿講心事之後，就會喺呢度出現。
            </p>
          ) : (
            confessions.map((c) => (
              <article
                key={c.id}
                className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--dim)]">
                  <time dateTime={c.created_at}>
                    {new Date(c.created_at).toLocaleString("zh-HK", {
                      year: "numeric",
                      month: "numeric",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                  {c.category ? (
                    <span className="rounded-full bg-[var(--sage-soft)] px-2.5 py-0.5 font-medium text-[var(--sage)]">
                      {c.category}
                    </span>
                  ) : null}
                  {c.nickname ? <span>花名：{c.nickname}</span> : null}
                  {c.shareConsent ? (
                    <span className="rounded-full bg-[var(--peach)] px-2.5 py-0.5 font-medium text-[var(--accent-strong)]">
                      同意匿名分享
                    </span>
                  ) : null}
                  {c.crisis ? (
                    <span className="rounded-full bg-[#fbe3dc] px-2.5 py-0.5 font-semibold text-[#b3402e]">
                      需要額外關心
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-base leading-[1.85] text-[var(--text)]">
                  {c.text}
                </p>
                <div className="mt-3 rounded-xl bg-[var(--peach)] px-4 py-3">
                  <p className="text-xs font-medium text-[var(--accent-strong)]">
                    樹窿嘅回覆
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-[1.85] text-[var(--text)]">
                    {c.reply}
                  </p>
                </div>
              </article>
            ))
          )}
        </div>
      ) : null}
    </section>
  );
}

export function App() {
  const [selectedDay, setSelectedDay] = useState<number>(() => dayFromHash());
  const selected = EPISODES.find((e) => e.day === selectedDay) ?? EPISODES[0];
  const others = EPISODES.filter((e) => e.day !== selectedDay);

  useEffect(() => {
    const onHash = () => setSelectedDay(dayFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const pickDay = (day: number) => {
    setSelectedDay(day);
    window.history.replaceState(null, "", `#day-${day}`);
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] font-[family-name:var(--font-sans-hk)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-[var(--text)]"
      >
        跳去主要內容
      </a>

      <header className="mx-auto w-full max-w-3xl px-4 pt-6">
        <img
          src={HERO_IMG}
          alt={HERO_ALT}
          width={1920}
          height={1280}
          fetchPriority="high"
          className="aspect-[3/2] w-full rounded-[var(--radius)] object-cover"
        />
        <h1 className="mt-6 text-center font-[family-name:var(--font-serif-hk)] text-4xl font-bold leading-tight text-[var(--text)]">
          1分鐘心靈樹窿
        </h1>
        <p className="mx-auto mt-3 max-w-md text-center text-base leading-relaxed text-[var(--dim)]">
          每日一分鐘，畀返工攰到冇電嘅你：一碗文字版心靈雞湯，同一個肯聽你講嘢嘅樹窿。
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <a
            href="#soup"
            className="rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            睇今日雞湯
          </a>
          <a
            href="#tree-hole"
            className="rounded-full bg-[var(--sage)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            去樹窿講下
          </a>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-3xl px-4 pb-16">
        <section id="soup" aria-labelledby="soup-heading" className="mt-12">
          <h2
            id="soup-heading"
            className="font-[family-name:var(--font-serif-hk)] text-2xl font-semibold text-[var(--text)]"
          >
            文字版心靈雞湯
          </h2>
          <p className="mt-2 text-base leading-relaxed text-[var(--dim)]">
            語音版仲準備緊，文字版先陪你行一星期：星期一到星期日，每日一篇，一分鐘讀完，帶住一句金句同一件做得到嘅小事出門。
          </p>

          <div
            className="mt-5 flex flex-wrap gap-2"
            role="group"
            aria-label="揀邊一日嘅雞湯"
          >
            {EPISODES.map((e) => {
              const active = e.day === selectedDay;
              return (
                <button
                  key={e.day}
                  type="button"
                  aria-pressed={active}
                  onClick={() => pickDay(e.day)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors hover:opacity-90 ${
                    active
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--peach)] text-[var(--accent-strong)]"
                  }`}
                >
                  {e.weekday}
                  {e.day === todayEpisodeDay() ? "（今日）" : ""}
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            {selected ? <EpisodeCard episode={selected} large /> : null}
          </div>

          <h3 className="mt-10 font-[family-name:var(--font-serif-hk)] text-xl font-semibold text-[var(--text)]">
            成個星期嘅湯
          </h3>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {others.map((e) => (
              <EpisodeCard key={e.day} episode={e} />
            ))}
          </div>
          <p className="mt-6 text-sm leading-relaxed text-[var(--dim)]">
            每一集都有獨立一頁，方便分享同搵返：{" "}
            {EPISODES.map((e, i) => (
              <span key={e.day}>
                {i > 0 ? " · " : ""}
                <a
                  href={`/soup/day-${e.day}/`}
                  className="font-medium text-[var(--accent-strong)] underline underline-offset-4 hover:text-[var(--accent)]"
                >
                  {e.weekday}：{e.theme}
                </a>
              </span>
            ))}
          </p>
        </section>

        <TreeHole />
        <OwnerView />

        <footer className="mt-14 border-t border-[var(--border)] pt-6 text-center">
          <p className="font-[family-name:var(--font-serif-hk)] text-base text-[var(--text)]">
            1分鐘心靈樹窿
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
            陪伴同鼓勵，唔係治療。攰嘅時候，返嚟坐下。
          </p>
          <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">
            關於呢個站：每日一碗廣東話心靈雞湯，加一個肯聽你講嘢嘅樹窿。雞湯係真人寫嘅稿；樹窿嘅回覆由
            AI 即時寫畀你，唔係真人。
          </p>
        </footer>
      </main>
    </div>
  );
}
