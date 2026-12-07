// Drizzle schema for the Cloudflare D1 database.
//
// 「1分鐘心靈樹窿」: the only persisted data is tree-hole submissions
// (confessions) — a visitor's venting text plus the AI reply they received.
// The 7 chicken-soup episodes are fixed build-time content in the client,
// not database rows.

import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const confessions = sqliteTable("confessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  // What the visitor poured into the tree hole.
  text: text("text").notNull(),
  // Optional category chip the visitor picked (返工壓力 / 同事關係 / 感情 /
  // 家庭 / 瞓唔好 / 其他); null when they didn't pick one.
  category: text("category"),
  // Optional anonymous nickname; never a real name / contact.
  nickname: text("nickname"),
  // Visitor consented to anonymous sharing of their story later.
  shareConsent: integer("share_consent", { mode: "boolean" })
    .notNull()
    .default(false),
  // The warm Cantonese AI reply shown to the visitor.
  reply: text("reply").notNull(),
  // True when the submission screened positive for self-harm / suicide
  // terms and the crisis-resources block was appended to the reply.
  crisisFlag: integer("crisis_flag", { mode: "boolean" })
    .notNull()
    .default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
