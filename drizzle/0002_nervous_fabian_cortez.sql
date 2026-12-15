CREATE TABLE `requests` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`created` integer NOT NULL,
	`name` text NOT NULL,
	`contact` text NOT NULL,
	`topic` text NOT NULL,
	`message` text NOT NULL,
	`source` text NOT NULL,
	`state` text DEFAULT 'new' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `requests_by_owner_state` ON `requests` (`owner`,`state`,`created`,`id`);