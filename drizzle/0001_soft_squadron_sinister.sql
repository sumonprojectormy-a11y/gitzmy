CREATE TABLE `dealer_price_books` (
	`id` text PRIMARY KEY NOT NULL,
	`amounts` text NOT NULL,
	`revision` integer NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dealer_applications` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`email` text NOT NULL,
	`company` text NOT NULL,
	`registration` text NOT NULL,
	`contact` text NOT NULL,
	`phone` text NOT NULL,
	`status` text NOT NULL,
	`created` integer NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dealer_applications_owner_unique` ON `dealer_applications` (`owner`);