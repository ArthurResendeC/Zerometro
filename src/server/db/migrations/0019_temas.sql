CREATE TABLE `themes` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`owner_id` text,
	`base_theme_id` text NOT NULL,
	`variant_of` text,
	`status` text NOT NULL,
	`seed` text,
	`data` text DEFAULT '{}' NOT NULL,
	`published_at` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "themes_seed_only_official" CHECK(("themes"."kind" = 'official') = ("themes"."seed" is not null))
);
--> statement-breakpoint
CREATE INDEX `themes_owner_idx` ON `themes` (`owner_id`);