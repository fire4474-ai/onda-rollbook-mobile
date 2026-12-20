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
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `message_inbox_idx` ON `teacher_messages` (`school`,`recipient`,`confirmed`,`sent`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `message_outbox_idx` ON `teacher_messages` (`school`,`sender`,`confirmed`,`sent`);