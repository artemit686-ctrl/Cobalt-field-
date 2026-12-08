// ТАБЛИЦА НЕДЕЛИ (creator's pick #3): one row per player per week; kills and wins add up
export async function migrate(sql) {
  await sql`CREATE TABLE IF NOT EXISTS week (wk TEXT NOT NULL, user_id TEXT NOT NULL, name TEXT, kills INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0, test INTEGER DEFAULT 0, PRIMARY KEY (wk, user_id))`;
  await sql`CREATE INDEX IF NOT EXISTS week_kills ON week (wk, kills)`;
  // CONFLICT ZONE ЛИДЕРБОРД (creator 2026-12-01): one row per finished raid: what an exit carried out (вынос) and the frags
  await sql`CREATE TABLE IF NOT EXISTS cz_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, name TEXT, value INTEGER NOT NULL DEFAULT 0, kills INTEGER NOT NULL DEFAULT 0, zone TEXT, day TEXT, wk TEXT, region TEXT, test INTEGER DEFAULT 0)`;
  await sql`CREATE INDEX IF NOT EXISTS cz_runs_day ON cz_runs (day)`;
  await sql`CREATE INDEX IF NOT EXISTS cz_runs_wk ON cz_runs (wk)`;
  await sql`CREATE INDEX IF NOT EXISTS cz_runs_user ON cz_runs (user_id)`;
  // АДМИН-ПАНЕЛЬ (creator 2026-12-01 «админ панель через которую я смогу выдавать баны игрокам»): one row per banned player, kept across rooms
  await sql`CREATE TABLE IF NOT EXISTS bans (user_id TEXT PRIMARY KEY, name TEXT, at TEXT)`;
  // ВЫДАЧА АДМИНКИ (creator 2026-12-02): one row per player the creator made an admin
  // ЖУРНАЛ АДМИНОВ (creator 2026-12-02): who did what
  await sql`CREATE TABLE IF NOT EXISTS admin_log (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, by_name TEXT, act TEXT, target TEXT)`;
  // ЖУРНАЛ УБИЙСТВ (admin panel): who killed whom, read for the last hour
  await sql`CREATE TABLE IF NOT EXISTS kills (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, killer TEXT, victim TEXT, w TEXT, place TEXT)`;
  await sql`CREATE TABLE IF NOT EXISTS admins (user_id TEXT PRIMARY KEY, name TEXT, at TEXT)`;
  // ВРЕМЕННЫЙ БАН и ЗАМЕТКИ (admin panel, creator 2026-12-02)
  await sql`CREATE TABLE IF NOT EXISTS tbans (user_id TEXT PRIMARY KEY, name TEXT, until TEXT)`;
  // ЖУРНАЛ ЗАХОДОВ (creator 2026-12-03 «чтобы показывало устройство»): one row per visit, seen by the creator alone
  await sql`CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, user_id TEXT, name TEXT, device TEXT)`;
  // ЛИДЕРЫ ЧЕСТИ (creator 2026-12-08): one row per player per season; очки без потолка, после Легенды тоже
  await sql`CREATE TABLE IF NOT EXISTS hon_pts (user_id TEXT NOT NULL, season INTEGER NOT NULL, name TEXT, pts INTEGER NOT NULL DEFAULT 0, test INTEGER DEFAULT 0, PRIMARY KEY (user_id, season))`;
  await sql`CREATE INDEX IF NOT EXISTS hon_pts_s ON hon_pts (season, pts)`;
  await sql`CREATE TABLE IF NOT EXISTS admin_notes (user_id TEXT PRIMARY KEY, text TEXT, by TEXT, at TEXT)`;
}
