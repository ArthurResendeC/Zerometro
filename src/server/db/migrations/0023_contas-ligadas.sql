CREATE TABLE `account_playtimes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`game_id` integer NOT NULL,
	`source` text NOT NULL,
	`minutes` integer,
	`synced_at` text,
	`counted_minutes` integer,
	`counted_at` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `account_playtimes_user_game_source_idx` ON `account_playtimes` (`user_id`,`game_id`,`source`);--> statement-breakpoint
-- O tempo da Steam sai da entrada da biblioteca para a tabela das contas.
INSERT INTO `account_playtimes` (`user_id`, `game_id`, `source`, `minutes`, `synced_at`, `counted_minutes`, `counted_at`)
SELECT `user_id`, `game_id`, 'steam', `steam_minutes`, `steam_synced_at`, `steam_counted_minutes`, `steam_counted_at`
FROM `library_entries`
WHERE `steam_minutes` IS NOT NULL OR `steam_synced_at` IS NOT NULL OR `steam_counted_minutes` IS NOT NULL;--> statement-breakpoint
-- "Steam como fonte" vira "contas ligadas".
UPDATE `library_entries` SET `playtime_source` = 'accounts' WHERE `playtime_source` = 'steam';--> statement-breakpoint
ALTER TABLE `library_entries` DROP COLUMN `steam_minutes`;--> statement-breakpoint
ALTER TABLE `library_entries` DROP COLUMN `steam_synced_at`;--> statement-breakpoint
ALTER TABLE `library_entries` DROP COLUMN `steam_counted_minutes`;--> statement-breakpoint
ALTER TABLE `library_entries` DROP COLUMN `steam_counted_at`;