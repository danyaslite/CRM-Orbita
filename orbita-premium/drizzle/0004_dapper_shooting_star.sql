CREATE TABLE `forms` (
	`owner` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `forms_code_unique` ON `forms` (`code`);--> statement-breakpoint
CREATE UNIQUE INDEX `email_login_email_unique` ON `email_login` (`email`);