// ТАБЛИЦА НЕДЕЛИ (creator's pick #3): one row per player per week; kills and wins add up
export async function migrate(sql) {
  await sql`CREATE TABLE IF NOT EXISTS week (wk TEXT NOT NULL, user_id TEXT NOT NULL, name TEXT, kills INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0, test INTEGER DEFAULT 0, PRIMARY KEY (wk, user_id))`;
  await sql`CREATE INDEX IF NOT EXISTS week_kills ON week (wk, kills)`;
}
