// Plain fetch() client for the Cloudflare Worker API.
// Replaces the Muse Space action client (api.ts in archive/muse-space/).
// No SDK, no codegen — the two endpoints are:
//
//   POST /api/confess     { text, category?, nickname?, shareConsent }
//                        -> { id, reply, crisis }
//   GET  /api/confessions (header X-Owner-PIN required)
//                        -> { confessions: [...] }

export type Category =
  | "返工壓力"
  | "同事關係"
  | "感情"
  | "家庭"
  | "瞓唔好"
  | "其他";

export interface Confession {
  id: number;
  text: string;
  category: string | null;
  nickname: string | null;
  shareConsent: boolean;
  reply: string;
  crisis: boolean;
  created_at: string;
}

export interface SubmitResult {
  id: number;
  reply: string;
  crisis: boolean;
}

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: string };
    if (body.error) return body.error;
  } catch {
    // Not JSON — fall through to the generic message.
  }
  return "樹窿啱啱收唔到你嘅心事，請你再試一次。";
}

export async function submitConfession(args: {
  text: string;
  category?: Category;
  nickname?: string;
  shareConsent: boolean;
}): Promise<SubmitResult> {
  const res = await fetch("/api/confess", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(await readError(res));
  return (await res.json()) as SubmitResult;
}

export async function listConfessions(pin: string): Promise<Confession[]> {
  const res = await fetch("/api/confessions?limit=100", {
    headers: { "X-Owner-PIN": pin },
  });
  if (res.status === 401) throw new Error("PIN 唔啱，請再試過。");
  if (!res.ok) throw new Error("載入唔到，請你再試一次。");
  const body = (await res.json()) as { confessions: Confession[] };
  return body.confessions;
}
