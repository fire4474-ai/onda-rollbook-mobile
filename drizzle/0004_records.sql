-- Only installed in a fresh, single-academy database. No production data is imported.
ALTER TABLE schools ADD COLUMN change_token TEXT NOT NULL DEFAULT '';
ALTER TABLE schools ADD COLUMN last_edit TEXT;
ALTER TABLE schools ADD COLUMN packed_bytes INTEGER NOT NULL DEFAULT 0;
CREATE TABLE roll_parts (
  school TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  lane INTEGER NOT NULL, period TEXT NOT NULL,
  body TEXT NOT NULL CHECK (json_valid(body)),
  PRIMARY KEY(school,lane,period)
) WITHOUT ROWID;
CREATE INDEX sessions_by_expiry ON sessions(expires);
CREATE INDEX sessions_by_member ON sessions(member);
CREATE TABLE IF NOT EXISTS parent_calendar_shares (digest TEXT PRIMARY KEY, id TEXT NOT NULL UNIQUE, school TEXT NOT NULL, subject_key TEXT NOT NULL, year INTEGER NOT NULL, label TEXT NOT NULL, snapshot TEXT NOT NULL, expires INTEGER NOT NULL, UNIQUE(school,subject_key,year));
CREATE TABLE IF NOT EXISTS official_holiday_cache (year INTEGER PRIMARY KEY, payload TEXT NOT NULL DEFAULT '[]', updated INTEGER NOT NULL DEFAULT 0, next_check INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL DEFAULT 'waiting');
