CREATE TABLE `acknowledgements` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`version` text NOT NULL,
	`channel` text NOT NULL,
	`accepted` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `requests` ADD `consent_version` text;