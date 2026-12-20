CREATE TABLE `members` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`uid` text,
	`school` text NOT NULL,
	`role` text NOT NULL,
	`mask` integer NOT NULL,
	`label` text NOT NULL,
	`stamp` text NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`school`) REFERENCES `schools`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE UNIQUE INDEX `members_email_unique` ON `members` (`email`);
CREATE UNIQUE INDEX `members_uid_unique` ON `members` (`uid`);
CREATE INDEX `members_school_idx` ON `members` (`school`);
CREATE TABLE `schools` (
	`id` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`rev` integer DEFAULT 0 NOT NULL,
	`book` text NOT NULL,
	`updated` integer NOT NULL
);

CREATE TABLE `logins` (
	`member` text PRIMARY KEY NOT NULL,
	`handle` text NOT NULL,
	`digest` text NOT NULL,
	`seen` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`member`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);

CREATE UNIQUE INDEX `logins_handle_unique` ON `logins` (`handle`);
CREATE TABLE `sessions` (
	`digest` text PRIMARY KEY NOT NULL,
	`member` text NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`member`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);

ALTER TABLE `logins` ADD `attempts` integer DEFAULT 0 NOT NULL;
ALTER TABLE `logins` ADD `attempt_until` integer DEFAULT 0 NOT NULL;
ALTER TABLE `schools` ADD `retained_from` text DEFAULT '' NOT NULL;
CREATE INDEX `schools_retention_idx` ON `schools` (`retained_from`,`id`);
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

CREATE TABLE onda_install(
 marker TEXT PRIMARY KEY,
 owner TEXT NOT NULL UNIQUE REFERENCES members(id),
 recovery TEXT NOT NULL,
 tries INTEGER DEFAULT 0 NOT NULL,
 until_ms INTEGER DEFAULT 0 NOT NULL
);

CREATE TABLE IF NOT EXISTS `schedule_reviews` (
	`school` text NOT NULL,
	`topic` text NOT NULL,
	`version` integer NOT NULL,
	`updated` integer NOT NULL,
	`state` text NOT NULL,
	PRIMARY KEY(`school`, `topic`),
	FOREIGN KEY (`school`) REFERENCES `schools`(`id`) ON UPDATE no action ON DELETE cascade
);

CREATE INDEX IF NOT EXISTS `review_updated_idx` ON `schedule_reviews` (`school`,`updated`);
CREATE TABLE IF NOT EXISTS `teacher_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`school` text NOT NULL,
	`sender` text NOT NULL,
	`recipient` text NOT NULL,
	`body` text NOT NULL,
	`sent` integer NOT NULL,
	`confirmed` integer,
	FOREIGN KEY (`school`) REFERENCES `schools`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sender`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipient`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);

CREATE INDEX IF NOT EXISTS `message_inbox_idx` ON `teacher_messages` (`school`,`recipient`,`confirmed`,`sent`);
CREATE INDEX IF NOT EXISTS `message_outbox_idx` ON `teacher_messages` (`school`,`sender`,`confirmed`,`sent`);
CREATE TABLE IF NOT EXISTS onda_book_written (school TEXT PRIMARY KEY);
