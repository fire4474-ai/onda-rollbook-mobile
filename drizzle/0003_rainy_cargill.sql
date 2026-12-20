ALTER TABLE `schools` ADD `retained_from` text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX `schools_retention_idx` ON `schools` (`retained_from`,`id`);