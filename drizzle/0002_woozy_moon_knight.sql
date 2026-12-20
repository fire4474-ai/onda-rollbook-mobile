ALTER TABLE `logins` ADD `attempts` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `logins` ADD `attempt_until` integer DEFAULT 0 NOT NULL;