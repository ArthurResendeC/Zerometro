PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_play_sessions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`game_id` integer NOT NULL,
	`played_on` text NOT NULL,
	`minutes` integer,
	`next_day_minutes` integer DEFAULT 0 NOT NULL,
	`started_at` text,
	`ended_at` text,
	`note` text,
	`source` text DEFAULT 'manual' NOT NULL,
	`client_id` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "play_sessions_minutes_positive" CHECK("__new_play_sessions"."minutes" is null or "__new_play_sessions"."minutes" > 0),
	CONSTRAINT "play_sessions_next_day_minutes_range" CHECK("__new_play_sessions"."next_day_minutes" >= 0 and "__new_play_sessions"."next_day_minutes" <= coalesce("__new_play_sessions"."minutes", 0)),
	CONSTRAINT "play_sessions_active_shape" CHECK(("__new_play_sessions"."minutes" is null) = ("__new_play_sessions"."started_at" is not null and "__new_play_sessions"."ended_at" is null))
);
--> statement-breakpoint
INSERT INTO `__new_play_sessions`("id", "user_id", "game_id", "played_on", "minutes", "next_day_minutes", "started_at", "ended_at", "note", "source", "client_id", "created_at", "updated_at") SELECT "id", "user_id", "game_id", "played_on", "minutes", 0, "started_at", "ended_at", "note", "source", "client_id", "created_at", "updated_at" FROM `play_sessions`;--> statement-breakpoint
DROP TABLE `play_sessions`;--> statement-breakpoint
ALTER TABLE `__new_play_sessions` RENAME TO `play_sessions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `play_sessions_user_played_on_idx` ON `play_sessions` (`user_id`,`played_on`);--> statement-breakpoint
CREATE UNIQUE INDEX `play_sessions_user_client_id_idx` ON `play_sessions` (`user_id`,`client_id`) WHERE "play_sessions"."client_id" is not null;--> statement-breakpoint
CREATE INDEX `play_sessions_user_game_played_on_idx` ON `play_sessions` (`user_id`,`game_id`,`played_on`);--> statement-breakpoint
CREATE UNIQUE INDEX `play_sessions_one_active_idx` ON `play_sessions` (`user_id`) WHERE "play_sessions"."started_at" is not null and "play_sessions"."ended_at" is null;--> statement-breakpoint
CREATE VIEW `play_session_days` AS 
  select id as session_id, user_id, game_id, played_on as day, minutes - next_day_minutes as minutes
  from play_sessions
  where minutes is not null and minutes > next_day_minutes
  union all
  select id, user_id, game_id, date(played_on, '+1 day'), next_day_minutes
  from play_sessions
  where minutes is not null and next_day_minutes > 0
;