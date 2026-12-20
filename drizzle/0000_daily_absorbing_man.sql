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
--> statement-breakpoint
CREATE UNIQUE INDEX `members_email_unique` ON `members` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `members_uid_unique` ON `members` (`uid`);--> statement-breakpoint
CREATE INDEX `members_school_idx` ON `members` (`school`);--> statement-breakpoint
CREATE TABLE `schools` (
	`id` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`rev` integer DEFAULT 0 NOT NULL,
	`book` text NOT NULL,
	`updated` integer NOT NULL
);
