CREATE TABLE `dealer_limits` (
	`bucket` text PRIMARY KEY NOT NULL,
	`attempts` integer NOT NULL,
	`until` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `dealer_rate_expiry` ON `dealer_limits` (`until`);--> statement-breakpoint
CREATE TABLE `dealer_sessions` (
	`digest` text PRIMARY KEY NOT NULL,
	`dealer_id` text NOT NULL,
	`version` integer NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`dealer_id`) REFERENCES `dealer_applications`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `dealer_sessions_expiry` ON `dealer_sessions` (`expires`);--> statement-breakpoint
ALTER TABLE `dealer_applications` ADD `login_email` text;--> statement-breakpoint
ALTER TABLE `dealer_applications` ADD `password_hash` text;--> statement-breakpoint
ALTER TABLE `dealer_applications` ADD `session_version` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `dealer_applications_login_email_unique` ON `dealer_applications` (`login_email`);