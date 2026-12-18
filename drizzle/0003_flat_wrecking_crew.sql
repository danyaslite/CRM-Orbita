CREATE TABLE `email_login` (
	`owner` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`salt` text NOT NULL,
	`verifier` text NOT NULL,
	`session` text,
	`expires` integer,
	`attempts` integer DEFAULT 0 NOT NULL,
	`deadline` integer DEFAULT 0 NOT NULL
);
