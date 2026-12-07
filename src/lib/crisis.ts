// Crisis screen — copied VERBATIM from archive/muse-space/server/src/actions.ts.
// Do not edit the term list or the crisis block without the owners' say-so.
//
// Terms that suggest self-harm or suicidal intent. Deliberately plain
// substring matching: a false positive only adds a caring resources
// block; a false negative is the expensive miss.
export const CRISIS_TERMS = [
  "自殺",
  "想死",
  "唔想生存",
  "唔想活",
  "不想活",
  "結束生命",
  "結束自己",
  "了結自己",
  "輕生",
  "自殘",
  "自傷",
  "𠝹手",
  "割手",
  "割腕",
  "跳樓",
  "燒炭",
  "上吊",
  "食藥死",
  "死咗算",
  "死左算",
  "冇意思活",
  "無意思活",
  "suicide",
  "kill myself",
  "end my life",
  "self-harm",
  "self harm",
];

export const CRISIS_BLOCK =
  "如果你而家有傷害自己嘅念頭，請你唔好一個人頂住，打俾真人傾下：撒瑪利亞防止自殺會 2896 0000（24 小時）、生命熱線 2382 0000；情況緊急就打 999。你嘅安全，比任何嘢都重要。";

export function screenCrisis(text: string): boolean {
  const lower = text.toLowerCase();
  return CRISIS_TERMS.some((term) => lower.includes(term.toLowerCase()));
}
