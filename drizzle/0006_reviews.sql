CREATE TABLE IF NOT EXISTS `schedule_reviews` (
	`school` text NOT NULL,
	`topic` text NOT NULL,
	`version` integer NOT NULL,
	`updated` integer NOT NULL,
	`state` text NOT NULL,
	PRIMARY KEY(`school`, `topic`),
	FOREIGN KEY (`school`) REFERENCES `schools`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `review_updated_idx` ON `schedule_reviews` (`school`,`updated`);