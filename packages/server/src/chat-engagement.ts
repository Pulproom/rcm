import type { RcmDatabase } from "./db.js";

export function markChatEngaged(db: RcmDatabase, chatId: string): void {
  const at = Date.now();
  if (!db.prepare("UPDATE chats SET engaged_at=COALESCE(engaged_at,?) WHERE id=?").run(at, chatId).changes) {
    // Dashboard settings can arrive before the first source sync creates the row.
    db.prepare("INSERT OR IGNORE INTO server_meta(key,value) VALUES(?,?)").run(`chat_engaged_pending:${chatId}`, String(at));
  }
}

/** Keep each plugin's last explicitly reported open chat until its next report. */
export function recordOpenChat(db: RcmDatabase, workerId: string, chatId?: string): void {
  const key = `chat_open:${workerId}`;
  if (chatId) {
    db.prepare("INSERT INTO server_meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(key, chatId);
    db.prepare("UPDATE chats SET last_seen_at=? WHERE id=?").run(Date.now(), chatId);
  } else db.prepare("DELETE FROM server_meta WHERE key=?").run(key);
}
