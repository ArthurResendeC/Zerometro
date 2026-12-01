ALTER TABLE `play_sessions` ADD `platform` text;--> statement-breakpoint
-- As da Steam foram no PC; as outras ficam com a plataforma que o jogo tem hoje.
UPDATE `play_sessions` SET `platform` = 'PC' WHERE `source` = 'steam';--> statement-breakpoint
UPDATE `play_sessions` SET `platform` = (
  SELECT `platform_played` FROM `library_entries`
  WHERE `library_entries`.`user_id` = `play_sessions`.`user_id`
    AND `library_entries`.`game_id` = `play_sessions`.`game_id`
) WHERE `platform` IS NULL;
