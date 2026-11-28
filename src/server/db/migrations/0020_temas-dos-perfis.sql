CREATE TABLE `theme_sales` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`theme_id` text NOT NULL,
	`buyer_id` text NOT NULL,
	`creator_id` text,
	`price` integer NOT NULL,
	`creator_share` integer NOT NULL,
	`purchase_entry_id` integer NOT NULL,
	`sale_entry_id` integer,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`notified_at` text,
	`refunded_at` text,
	FOREIGN KEY (`theme_id`) REFERENCES `themes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`buyer_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`creator_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `theme_sales_theme_buyer_idx` ON `theme_sales` (`theme_id`,`buyer_id`);--> statement-breakpoint
CREATE INDEX `theme_sales_creator_idx` ON `theme_sales` (`creator_id`,`notified_at`);--> statement-breakpoint
ALTER TABLE `themes` ADD `name_key` text;--> statement-breakpoint
CREATE UNIQUE INDEX `themes_name_key_idx` ON `themes` (`name_key`);