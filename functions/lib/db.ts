/**
 * Typed D1 query helpers shared across all function files.
 * All user and chat data lives here; guest sessions stay in KV (TTL-based).
 */

export interface DbUser {
  id: string;
  username: string;
  email: string | null;
  display_name: string;
  role: string;
  permissions: string; // JSON array stored as text
  password_hash: string;
  avatar: string | null;
  is_guest: number;
  created_at: string;
  last_active_at: string;
}

export interface DbChatMessage {
  id: string;
  room_id: string;
  user_id: string;
  username: string;
  display_name: string | null;
  avatar: string | null;
  role: string | null;
  content: string;
  type: string;
  metadata: string; // JSON
  reply_to: string | null;
  mentions: string; // JSON array
  is_deleted: number;
  deleted_by: string | null;
  timestamp: string;
  created_at: string;
}

export interface DbMessageReport {
  id: string;
  message_id: string;
  message_content: string;
  message_author_id: string;
  reporter_id: string;
  reporter_username: string;
  reason: string;
  notes: string | null;
  status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

// ── Users ─────────────────────────────────────────────────────────────────────

export async function getUserById(db: D1Database, id: string): Promise<DbUser | null> {
  return db.prepare("SELECT * FROM users WHERE id = ?").bind(id).first<DbUser>();
}

export async function getUserByUsername(db: D1Database, username: string): Promise<DbUser | null> {
  return db.prepare("SELECT * FROM users WHERE username = ? COLLATE NOCASE").bind(username).first<DbUser>();
}

export async function getUserByEmail(db: D1Database, email: string): Promise<DbUser | null> {
  return db.prepare("SELECT * FROM users WHERE email = ? COLLATE NOCASE").bind(email).first<DbUser>();
}

export async function insertUser(db: D1Database, user: Omit<DbUser, never>): Promise<void> {
  await db.prepare(`
    INSERT INTO users (id, username, email, display_name, role, permissions, password_hash, avatar, is_guest, created_at, last_active_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    user.id, user.username, user.email, user.display_name,
    user.role, user.permissions, user.password_hash, user.avatar,
    user.is_guest, user.created_at, user.last_active_at
  ).run();
}

export async function updateUser(db: D1Database, id: string, fields: Partial<Omit<DbUser, "id" | "created_at">>): Promise<void> {
  const sets: string[] = [];
  const values: unknown[] = [];

  for (const [key, val] of Object.entries(fields)) {
    if (val !== undefined) {
      sets.push(`${key} = ?`);
      values.push(val);
    }
  }

  if (sets.length === 0) return;
  values.push(id);
  await db.prepare(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`).bind(...values).run();
}

export async function getAllUsers(db: D1Database): Promise<DbUser[]> {
  const result = await db.prepare(
    "SELECT * FROM users WHERE is_guest = 0 ORDER BY last_active_at DESC"
  ).all<DbUser>();
  return result.results;
}

export async function getUserCount(db: D1Database): Promise<number> {
  const row = await db.prepare("SELECT COUNT(*) as count FROM users WHERE is_guest = 0").first<{ count: number }>();
  return row?.count ?? 0;
}

// ── Chat messages ─────────────────────────────────────────────────────────────

export async function getRecentMessages(
  db: D1Database,
  roomId: string,
  limit: number,
  afterTimestamp?: string
): Promise<DbChatMessage[]> {
  if (afterTimestamp) {
    const result = await db.prepare(`
      SELECT * FROM chat_messages
      WHERE room_id = ? AND is_deleted = 0 AND timestamp > ?
      ORDER BY timestamp ASC
      LIMIT ?
    `).bind(roomId, afterTimestamp, limit).all<DbChatMessage>();
    return result.results;
  }

  const result = await db.prepare(`
    SELECT * FROM (
      SELECT * FROM chat_messages
      WHERE room_id = ? AND is_deleted = 0
      ORDER BY timestamp DESC
      LIMIT ?
    ) ORDER BY timestamp ASC
  `).bind(roomId, limit).all<DbChatMessage>();
  return result.results;
}

export async function insertMessage(db: D1Database, msg: DbChatMessage): Promise<void> {
  await db.prepare(`
    INSERT INTO chat_messages (id, room_id, user_id, username, display_name, avatar, role, content, type, metadata, reply_to, mentions, is_deleted, deleted_by, timestamp, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    msg.id, msg.room_id, msg.user_id, msg.username,
    msg.display_name, msg.avatar, msg.role, msg.content,
    msg.type, msg.metadata, msg.reply_to ?? null, msg.mentions ?? '[]',
    msg.is_deleted, msg.deleted_by,
    msg.timestamp, msg.created_at
  ).run();
}

export async function softDeleteMessage(db: D1Database, messageId: string, deletedBy: string): Promise<void> {
  await db.prepare(
    "UPDATE chat_messages SET is_deleted = 1, deleted_by = ? WHERE id = ?"
  ).bind(deletedBy, messageId).run();
}

export async function getRecentlyDeletedIds(db: D1Database, roomId: string, since: string): Promise<string[]> {
  const r = await db.prepare(`
    SELECT id FROM chat_messages
    WHERE room_id = ? AND is_deleted = 1 AND timestamp >= ?
    ORDER BY timestamp DESC
    LIMIT 100
  `).bind(roomId, since).all<{ id: string }>();
  return r.results.map(row => row.id);
}

// ── Moderation log ────────────────────────────────────────────────────────────

export async function insertModerationAction(db: D1Database, action: {
  id: string;
  type: string;
  target_type: string;
  target_id: string;
  target_username?: string;
  moderator_id: string;
  moderator_username: string;
  reason?: string;
  duration?: number;
  expires_at?: string;
  metadata?: object;
}): Promise<void> {
  await db.prepare(`
    INSERT INTO moderation_log (id, type, target_type, target_id, target_username, moderator_id, moderator_username, reason, duration, expires_at, metadata)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    action.id, action.type, action.target_type, action.target_id,
    action.target_username ?? null,
    action.moderator_id, action.moderator_username,
    action.reason ?? null, action.duration ?? null, action.expires_at ?? null,
    JSON.stringify(action.metadata ?? {})
  ).run();
}

export async function getModerationLog(db: D1Database, limit = 100, targetId?: string): Promise<unknown[]> {
  if (targetId) {
    const r = await db.prepare(
      "SELECT * FROM moderation_log WHERE target_id = ? ORDER BY created_at DESC LIMIT ?"
    ).bind(targetId, limit).all();
    return r.results;
  }
  const r = await db.prepare(
    "SELECT * FROM moderation_log ORDER BY created_at DESC LIMIT ?"
  ).bind(limit).all();
  return r.results;
}

// ── Chat filters ──────────────────────────────────────────────────────────────

export async function getAllFilters(db: D1Database): Promise<unknown[]> {
  const r = await db.prepare("SELECT * FROM chat_filters ORDER BY created_at ASC").all();
  return r.results;
}

export async function getFilterById(db: D1Database, id: string): Promise<unknown | null> {
  return db.prepare("SELECT * FROM chat_filters WHERE id = ?").bind(id).first();
}

export async function insertFilter(db: D1Database, f: {
  id: string; type: string; pattern: string; action: string; severity: string;
  is_active: number; duration?: number; reason?: string; created_by: string;
}): Promise<void> {
  await db.prepare(`
    INSERT INTO chat_filters (id, type, pattern, action, severity, is_active, duration, reason, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(f.id, f.type, f.pattern, f.action, f.severity, f.is_active, f.duration ?? null, f.reason ?? null, f.created_by).run();
}

export async function updateFilter(db: D1Database, id: string, fields: Record<string, unknown>): Promise<void> {
  const sets: string[] = ["updated_at = datetime('now')"];
  const values: unknown[] = [];
  for (const [key, val] of Object.entries(fields)) {
    if (val !== undefined) { sets.push(`${key} = ?`); values.push(val); }
  }
  values.push(id);
  await db.prepare(`UPDATE chat_filters SET ${sets.join(", ")} WHERE id = ?`).bind(...values).run();
}

export async function deleteFilter(db: D1Database, id: string): Promise<void> {
  await db.prepare("DELETE FROM chat_filters WHERE id = ?").bind(id).run();
}

// ── Moderation appeals ────────────────────────────────────────────────────────

export async function getAllAppeals(db: D1Database, status?: string, userId?: string): Promise<unknown[]> {
  if (userId) {
    const r = await db.prepare("SELECT * FROM moderation_appeals WHERE user_id = ? ORDER BY submitted_at DESC").bind(userId).all();
    return r.results;
  }
  if (status) {
    const r = await db.prepare("SELECT * FROM moderation_appeals WHERE status = ? ORDER BY submitted_at DESC").bind(status).all();
    return r.results;
  }
  const r = await db.prepare("SELECT * FROM moderation_appeals ORDER BY submitted_at DESC").all();
  return r.results;
}

export async function getAppealById(db: D1Database, id: string): Promise<unknown | null> {
  return db.prepare("SELECT * FROM moderation_appeals WHERE id = ?").bind(id).first();
}

export async function insertAppeal(db: D1Database, appeal: {
  id: string; user_id: string; username: string; ban_id: string; reason: string; message: string;
}): Promise<void> {
  await db.prepare(`
    INSERT INTO moderation_appeals (id, user_id, username, ban_id, reason, message)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(appeal.id, appeal.user_id, appeal.username, appeal.ban_id, appeal.reason, appeal.message).run();
}

export async function updateAppeal(db: D1Database, id: string, fields: Record<string, unknown>): Promise<void> {
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const [key, val] of Object.entries(fields)) {
    if (val !== undefined) { sets.push(`${key} = ?`); values.push(val); }
  }
  values.push(id);
  await db.prepare(`UPDATE moderation_appeals SET ${sets.join(", ")} WHERE id = ?`).bind(...values).run();
}

// ── Moderation profiles ───────────────────────────────────────────────────────

export async function getModerationProfile(db: D1Database, userId: string): Promise<unknown | null> {
  return db.prepare("SELECT * FROM moderation_profiles WHERE user_id = ?").bind(userId).first();
}

export async function upsertModerationProfile(db: D1Database, userId: string, updates: Record<string, unknown>): Promise<void> {
  const existing = await getModerationProfile(db, userId);
  if (!existing) {
    const fields = { user_id: userId, ...updates };
    const cols = Object.keys(fields).join(", ");
    const placeholders = Object.keys(fields).map(() => "?").join(", ");
    await db.prepare(`INSERT INTO moderation_profiles (${cols}) VALUES (${placeholders})`).bind(...Object.values(fields)).run();
  } else {
    const sets: string[] = [];
    const values: unknown[] = [];
    for (const [key, val] of Object.entries(updates)) {
      if (val !== undefined) { sets.push(`${key} = ?`); values.push(val); }
    }
    if (sets.length > 0) {
      values.push(userId);
      await db.prepare(`UPDATE moderation_profiles SET ${sets.join(", ")} WHERE user_id = ?`).bind(...values).run();
    }
  }
}

// ── Moderation stats (D1 aggregate queries) ───────────────────────────────────

export interface DbModerationStats {
  totalActions: number;
  actionsToday: number;
  activeTimeouts: number;
  activeBans: number;
  pendingAppeals: number;
  pendingReports: number;
  actionsByType: Record<string, number>;
  topModerators: { moderator_id: string; moderator_username: string; action_count: number }[];
}

export async function getModerationStats(db: D1Database): Promise<DbModerationStats> {
  const now = new Date().toISOString();
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);

  const [total, today, timeouts, bans, appeals, reports, byType, topMods] = await Promise.all([
    db.prepare("SELECT COUNT(*) as c FROM moderation_log").first<{ c: number }>(),
    db.prepare("SELECT COUNT(*) as c FROM moderation_log WHERE created_at >= ?").bind(todayStart.toISOString()).first<{ c: number }>(),
    db.prepare("SELECT COUNT(*) as c FROM moderation_log WHERE type = 'user.timeout' AND expires_at > ?").bind(now).first<{ c: number }>(),
    db.prepare("SELECT COUNT(*) as c FROM moderation_profiles WHERE is_banned = 1").first<{ c: number }>(),
    db.prepare("SELECT COUNT(*) as c FROM moderation_appeals WHERE status = 'pending'").first<{ c: number }>(),
    db.prepare("SELECT COUNT(*) as c FROM message_reports WHERE status = 'pending'").first<{ c: number }>(),
    db.prepare("SELECT type, COUNT(*) as c FROM moderation_log GROUP BY type").all<{ type: string; c: number }>(),
    db.prepare("SELECT moderator_id, moderator_username, COUNT(*) as action_count FROM moderation_log GROUP BY moderator_id ORDER BY action_count DESC LIMIT 5").all<{ moderator_id: string; moderator_username: string; action_count: number }>(),
  ]);

  const actionsByType: Record<string, number> = {};
  for (const row of byType.results) actionsByType[row.type] = row.c;

  return {
    totalActions: total?.c ?? 0,
    actionsToday: today?.c ?? 0,
    activeTimeouts: timeouts?.c ?? 0,
    activeBans: bans?.c ?? 0,
    pendingAppeals: appeals?.c ?? 0,
    pendingReports: reports?.c ?? 0,
    actionsByType,
    topModerators: topMods.results,
  };
}

export interface DbModerationLogEntry {
  id: string;
  type: string;
  target_type: string;
  target_id: string;
  target_username: string | null;
  moderator_id: string;
  moderator_username: string;
  reason: string | null;
  duration: number | null;
  expires_at: string | null;
  metadata: string;
  created_at: string;
}

export async function getModerationLogFiltered(db: D1Database, opts: {
  type?: string;
  since?: string;
  limit?: number;
  offset?: number;
  search?: string;
}): Promise<{ entries: DbModerationLogEntry[]; total: number }> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (opts.type && opts.type !== "all") { conditions.push("type = ?"); params.push(opts.type); }
  if (opts.since) { conditions.push("created_at >= ?"); params.push(opts.since); }
  if (opts.search) {
    conditions.push("(moderator_username LIKE ? OR target_username LIKE ? OR reason LIKE ?)");
    const q = `%${opts.search}%`;
    params.push(q, q, q);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const limit = opts.limit ?? 50;
  const offset = opts.offset ?? 0;

  const [rows, countRow] = await Promise.all([
    db.prepare(`SELECT * FROM moderation_log ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...params, limit, offset).all<DbModerationLogEntry>(),
    db.prepare(`SELECT COUNT(*) as c FROM moderation_log ${where}`).bind(...params).first<{ c: number }>(),
  ]);

  return { entries: rows.results, total: countRow?.c ?? 0 };
}

// ── Active chat users (derived from recent messages) ─────────────────────────

export interface DbActiveUser {
  user_id: string;
  username: string;
  display_name: string | null;
  avatar: string | null;
  role: string | null;
  last_message_at: string;
}

export async function getActiveChatUsers(db: D1Database, roomId: string, windowMinutes = 60): Promise<DbActiveUser[]> {
  const since = new Date(Date.now() - windowMinutes * 60 * 1000).toISOString();
  const r = await db.prepare(`
    SELECT user_id, username, display_name, avatar, role, MAX(timestamp) as last_message_at
    FROM chat_messages
    WHERE room_id = ? AND is_deleted = 0 AND timestamp >= ?
    GROUP BY user_id
    ORDER BY last_message_at DESC
    LIMIT 100
  `).bind(roomId, since).all<DbActiveUser>();
  return r.results;
}

// ── Message reports ───────────────────────────────────────────────────────────

export async function insertMessageReport(db: D1Database, report: Omit<DbMessageReport, 'created_at'>): Promise<void> {
  await db.prepare(`
    INSERT INTO message_reports (id, message_id, message_content, message_author_id, reporter_id, reporter_username, reason, notes, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `).bind(
    report.id, report.message_id, report.message_content,
    report.message_author_id, report.reporter_id, report.reporter_username,
    report.reason, report.notes ?? null
  ).run();
}

export async function hasUserReportedMessage(db: D1Database, messageId: string, reporterId: string): Promise<boolean> {
  const row = await db.prepare(
    "SELECT id FROM message_reports WHERE message_id = ? AND reporter_id = ? LIMIT 1"
  ).bind(messageId, reporterId).first();
  return !!row;
}

export async function getPendingReports(db: D1Database, limit = 50): Promise<DbMessageReport[]> {
  const r = await db.prepare(
    "SELECT * FROM message_reports WHERE status = 'pending' ORDER BY created_at DESC LIMIT ?"
  ).bind(limit).all<DbMessageReport>();
  return r.results;
}

export async function updateReportStatus(db: D1Database, reportId: string, status: string, reviewedBy: string): Promise<void> {
  await db.prepare(
    "UPDATE message_reports SET status = ?, reviewed_by = ?, reviewed_at = datetime('now') WHERE id = ?"
  ).bind(status, reviewedBy, reportId).run();
}

// ── Video Mode Config ─────────────────────────────────────────────────────────

export async function getVideoModeConfig(db: D1Database): Promise<string | null> {
  const row = await db.prepare("SELECT value FROM video_mode_config WHERE key = 'current'").first<{ value: string }>();
  return row?.value ?? null;
}

export async function setVideoModeConfig(db: D1Database, value: string, updatedBy?: string): Promise<void> {
  await db.prepare(`
    INSERT INTO video_mode_config (key, value, updated_at, updated_by)
    VALUES ('current', ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      updated_at = excluded.updated_at,
      updated_by = excluded.updated_by
  `).bind(value, new Date().toISOString(), updatedBy ?? null).run();
}
