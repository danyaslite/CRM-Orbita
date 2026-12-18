CREATE TABLE `quotas` (
	`bucket` text PRIMARY KEY NOT NULL,
	`hits` integer NOT NULL,
	`until` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `quota_expiry` ON `quotas` (`until`);