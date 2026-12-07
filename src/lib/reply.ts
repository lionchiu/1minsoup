// Tree-hole AI reply — system prompt and fallback copied VERBATIM from
// archive/muse-space/server/src/actions.ts. The only change is the
// inference call itself: the Space used ctx.inference.complete(); here we
// call Workers AI (env.AI) with the same prompt and the same reply shape.

export const REPLY_SYSTEM = `你係「1分鐘心靈樹窿」入面嘅樹窿，一個溫柔、識得聆聽嘅陪伴者。你用廣東話回覆（繁體中文、口語化，好似同朋友傾偈咁），對象係一位啱啱寫低心事嘅香港打工仔。

回覆要求：
- 約 100 至 200 字，一分鐘內讀得完。
- 首先具體講返對方分享過嘅事情同感受，等佢真係覺得被聽見，唔好用空泛嘅開場白。
- 肯定佢嘅感受係合理、可以理解嘅；唔好否定、唔好輕描淡寫、唔好講教、唔好用「加油」「睇開啲」呢類空洞正能量收尾。
- 最後畀一個好細、今日就做得到嘅安慰或者小行動，心靈雞湯式，唔好畀一列建議清單。
- 你唔係心理治療師或者輔導員，唔好診斷、唔好用專業術語、唔好自稱係真人或者專業人士。
- 只輸出回覆本身，唔好加標題、引號或者解釋。`;

// Used only if inference is unavailable: the visitor must never be met
// with an error screen after pouring their heart out.
export const FALLBACK_REPLY =
  "你寫低嘅每一句，樹窿都收到晒。肯將心入面嘅嘢講出嚟，本身已經唔容易，你唔係一個人喺度頂。今晚唔使諗住解決晒所有嘢，畀自己飲杯暖水、唞一陣，慢慢嚟。你嘅感受，值得被認真對待。";

/**
 * Workers AI model for the tree-hole reply.
 *
 * @cf/meta/llama-3.1-8b-instruct-awq — why this one:
 * - Instruction-tuned chat model with good Traditional Chinese /
 *   Cantonese written output for its size.
 * - Small and fast: a 100–200 character reply comes back in ~1–2 s,
 *   which matters for a visitor who just poured their heart out.
 * - Runs on Workers AI's free tier (10,000 neurons/day); no extra
 *   API key, no extra vendor, no data leaving Cloudflare.
 *
 * If the Cantonese quality is weaker than the Space inference was,
 * swap to @cf/meta/llama-3.3-70b-instruct-fp8-fast (better quality,
 * slower, more neurons) or to an external LLM key — the prompt,
 * fallback and crisis handling stay exactly the same.
 */
export const AI_MODEL = "@cf/meta/llama-3.1-8b-instruct-awq";

/** Generate the warm Cantonese reply. On ANY failure, return the
 *  fallback — never throw, never show the visitor an error. */
export async function generateReply(
  ai: Ai,
  category: string | undefined,
  text: string,
): Promise<string> {
  try {
    const result = await ai.run(AI_MODEL, {
      messages: [
        { role: "system", content: REPLY_SYSTEM },
        {
          role: "user",
          content: `分類：${category ?? "冇揀"}\n心事：${text}`,
        },
      ],
      max_tokens: 400,
      temperature: 0.7,
    });
    let raw = "";
    if (typeof result === "string") {
      raw = result;
    } else if (
      typeof result === "object" &&
      result !== null &&
      "response" in result &&
      typeof result.response === "string"
    ) {
      raw = result.response;
    }
    const trimmed = raw.trim();
    if (trimmed) return trimmed;
  } catch {
    // Fall through to the fallback reply below.
  }
  return FALLBACK_REPLY;
}
