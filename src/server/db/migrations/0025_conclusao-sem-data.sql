-- O migrator roda numa transação, onde o PRAGMA foreign_keys=OFF não vale: o DROP TABLE dispararia
-- o "on delete set null" de ratings.completion_id. Guarda os vínculos e restaura depois.
CREATE TABLE `__ratings_completion` AS SELECT `id`, `completion_id` FROM `ratings` WHERE `completion_id` IS NOT NULL;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_completions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`game_id` integer NOT NULL,
	`type` text NOT NULL,
	`completed_on` text,
	`note` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_completions`("id", "user_id", "game_id", "type", "completed_on", "note", "created_at") SELECT "id", "user_id", "game_id", "type", "completed_on", "note", "created_at" FROM `completions`;--> statement-breakpoint
DROP TABLE `completions`;--> statement-breakpoint
ALTER TABLE `__new_completions` RENAME TO `completions`;--> statement-breakpoint
UPDATE `ratings` SET `completion_id` = (SELECT `completion_id` FROM `__ratings_completion` r WHERE r.`id` = `ratings`.`id`) WHERE `id` IN (SELECT `id` FROM `__ratings_completion`);--> statement-breakpoint
DROP TABLE `__ratings_completion`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `completions_user_game_completed_on_idx` ON `completions` (`user_id`,`game_id`,`completed_on`);--> statement-breakpoint
CREATE INDEX `completions_user_completed_on_idx` ON `completions` (`user_id`,`completed_on`);