// 「1分鐘心靈樹窿」— text chicken soup for Hong Kong office workers,
// plus an anonymous tree hole that answers back with a warm AI reply.
//
// Page shape (mobile-first, one column):
//   hero (tree illustration) → 今日雞湯 (7 episode cards, today first)
//   → 心靈樹窿 (composer + AI reply + crisis hotlines)
//   → 站主查看 (owner view of saved submissions, collapsed by default)

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim, setFailureNoticeText } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";
import { EPISODES, type Episode } from "./episodes";
import heroImg from "./assets/hero.webp";

setFailureNoticeText(() => "頭先有少少問題，請你再試一次。");

const FIELDS = actionFields<typeof Actions>();

const CATEGORIES = [
  "返工壓力",
  "同事關係",
  "感情",
  "家庭",
  "瞓唔好",
  "其他",
] as const;
type Category = (typeof CATEGORIES)[number];

type Confession = ApiResponse<typeof api, "listConfessions">["confessions"][number];

/** JS getDay(): 0=Sun..6=Sat → episode day 1=Mon..7=Sun. */
function todayEpisodeDay(): number {
  return ((new Date().getDay() + 6) % 7) + 1;
}

function EpisodeCard({ episode, large }: { episode: Episode; large?: boolean }) {
  return (
    <article className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] shadow-[0_2px_14px_rgba(62,50,38,0.06)]">
      <img
        src={episode.image}
        alt={episode.imageAlt}
        className="aspect-[3/2] w-full object-cover"
        loading={large ? "eager" : "lazy"}
      />
      <div className="p-5">
        <p className="text-sm font-medium text-[var(--accent)]">
          Day {episode.day} · {episode.weekday}
        </p>
        <h3
          className={`mt-1 font-[family-name:var(--font-serif-hk)] font-semibold text-[var(--text)] ${
            large ? "text-2xl" : "text-xl"
          }`}
        >
          {episode.theme}
        </h3>
        <blockquote className="mt-4 border-l-4 border-[var(--accent)] bg-[var(--peach)] px-4 py-3 rounded-r-xl">
          <p className="text-xs font-medium tracking-wide text-[var(--accent-strong)]">
            今日金句
          </p>
          <p className="mt-1 font-[family-name:var(--font-serif-hk)] text-lg leading-relaxed text-[var(--text)]">
            {episode.quote}
          </p>
        </blockquote>
        <p className="mt-4 text-base leading-[1.9] text-[var(--text)]">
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
      </div>
    </article>
  );
}

function TreeHole() {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [category, setCategory] = useState<Category | undefined>(undefined);
  const [nickname, setNickname] = useState("");
  const [shareConsent, setShareConsent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [reply, setReply] = useState<string | null>(null);
  const replyRef = useRef<HTMLDivElement>(null);

  const submit = useMutation({
    mutationFn: async () =>
      await api.submitConfession({
        text: text.trim(),
        category,
        nickname: nickname.trim() ? nickname.trim() : undefined,
        shareConsent,
      }),
    onSuccess: (data) => {
      setReply(data.reply);
      setText("");
      setCategory(undefined);
      setNickname("");
      setShareConsent(false);
      queryClient.invalidateQueries({ queryKey: ["confessions"] });
      requestAnimationFrame(() => {
        replyRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    },
    onError: () => {
      setFormError("樹窿啱啱收唔到你嘅心事，請你再試一次。");
    },
  });

  const handleSubmit = () => {
    setFormError(null);
    if (!text.trim()) {
      setFormError("寫低少少你嘅心事先啦，唔使長，一句都得。");
      return;
    }
    submit.mutate();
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

      <div className="mt-5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_2px_14px_rgba(62,50,38,0.06)]">
        <label
          htmlFor="confession-text"
          className="text-base font-medium text-[var(--text)]"
        >
          你嘅心事
        </label>
        <textarea
          id="confession-text"
          {...FIELDS.submitConfession.text}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder="例如：今日又 OT 到好夜，心入面有啲嘢唔知同邊個講……"
          className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base leading-relaxed text-[var(--text)] placeholder:text-[var(--dim)] focus:border-[var(--accent)] focus:outline-none"
        />
        <p className="mt-1 text-right text-xs text-[var(--dim)]">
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
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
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
          type="text"
          {...FIELDS.submitConfession.nickname}
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="例如：夜歸人"
          className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-base text-[var(--text)] placeholder:text-[var(--dim)] focus:border-[var(--accent)] focus:outline-none"
        />

        <label className="mt-5 flex min-h-9 cursor-pointer items-start gap-3 text-sm leading-relaxed text-[var(--text)]">
          <input
            type="checkbox"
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
          type="button"
          onClick={handleSubmit}
          disabled={submit.isPending}
          className="mt-5 w-full rounded-full bg-[var(--accent)] px-6 py-3.5 text-base font-semibold text-white transition-opacity disabled:opacity-60"
        >
          {submit.isPending ? "樹窿聽緊你講……" : "講畀樹窿聽"}
        </button>
        <p className="mt-3 text-center text-xs leading-relaxed text-[var(--dim)]">
          回覆由 AI 即時寫畀你，唔係真人；你嘅心事會儲存低，畀站主之後睇返同整理。
        </p>
      </div>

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
  const confessions = useQuery({
    queryKey: ["confessions"],
    queryFn: () => api.listConfessions({ limit: 100 }),
    enabled: open,
  });

  return (
    <section aria-labelledby="owner-heading" className="mt-14">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-5 py-4 text-left"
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
          {confessions.isPending ? (
            <p className="text-base text-[var(--dim)]">載入緊……</p>
          ) : confessions.isError ? (
            <p className="text-base text-[#b3402e]">
              載入唔到，請你再試一次。
            </p>
          ) : confessions.data.confessions.length === 0 ? (
            <p className="rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-[var(--surface)] p-5 text-base text-[var(--dim)]">
              暫時未有投稿。有人嚟樹窿講心事之後，就會喺呢度出現。
            </p>
          ) : (
            confessions.data.confessions.map((c: Confession) => (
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
                <p className="mt-3 whitespace-pre-wrap text-base leading-[1.85] text-[var(--text)]">
                  {c.text}
                </p>
                <div className="mt-3 rounded-xl bg-[var(--peach)] px-4 py-3">
                  <p className="text-xs font-medium text-[var(--accent-strong)]">
                    樹窿嘅回覆
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-[1.85] text-[var(--text)]">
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
  const [selectedDay, setSelectedDay] = useState<number>(todayEpisodeDay());
  const selected =
    EPISODES.find((e) => e.day === selectedDay) ?? EPISODES[0];
  const others = EPISODES.filter((e) => e.day !== selectedDay);

  return (
    <div className="min-h-screen bg-[var(--bg)] font-[family-name:var(--font-sans-hk)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />

      <header className="mx-auto w-full max-w-3xl px-4 pt-6">
        <img
          src={heroImg}
          alt="水彩插畫：一棵大樹，樹幹有個發光嘅樹窿，窿邊貼滿一封封信，樹下有一張長凳，背景係黃昏嘅城市"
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
            className="rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white"
          >
            睇今日雞湯
          </a>
          <a
            href="#tree-hole"
            className="rounded-full bg-[var(--sage)] px-5 py-2.5 text-sm font-semibold text-white"
          >
            去樹窿講下
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 pb-16">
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
                  onClick={() => setSelectedDay(e.day)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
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

          <div className="mt-5">{selected ? <EpisodeCard episode={selected} large /> : null}</div>

          <h3 className="mt-10 font-[family-name:var(--font-serif-hk)] text-xl font-semibold text-[var(--text)]">
            成個星期嘅湯
          </h3>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {others.map((e) => (
              <EpisodeCard key={e.day} episode={e} />
            ))}
          </div>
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
        </footer>
      </main>
    </div>
  );
}
