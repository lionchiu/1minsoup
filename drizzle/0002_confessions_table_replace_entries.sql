DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE confessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  category TEXT,
  nickname TEXT,
  share_consent INTEGER NOT NULL DEFAULT 0,
  reply TEXT NOT NULL,
  crisis_flag INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
