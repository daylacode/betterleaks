CREATE TABLE `ideas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`sha` text NOT NULL,
	`topic` text NOT NULL,
	`proposal` text NOT NULL,
	`review` text,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `once_per_commit` ON `ideas` (`sha`,`topic`);