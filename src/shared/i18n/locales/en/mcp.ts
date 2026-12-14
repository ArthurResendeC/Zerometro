import type { Messages } from "../../types";
import type { mcp as ptBR } from "../pt-BR/mcp";

// Texts the MCP returns to the model, in English. The keys come from `../pt-BR/mcp.ts`.

export const mcp = {
  "confirm.nothingDeleted":
    "Nothing was deleted. Confirm with the user, then call again with confirm: true.",
  "timer.replaceHint":
    " Ask the user whether to end that session and start the new one; if yes, call again with replaceActive: true.",

  "completion.stillPlayingHint":
    "The game stays in Playing (post-game). If the user stopped playing, use set_status with finished (this does not duplicate the completion).",
  "objectives.allDoneHint":
    "All objectives done: ask whether the user wants to mark the game as 100% (mark_completed with type full).",
  "achievements.noListHint": "The game doesn't follow any list: use link_achievement_set.",
  "achievements.allDoneHint":
    "All achievements unlocked: ask whether the user wants to mark the game as 100% (mark_completed with type full).",
  "achievements.nothingLinked":
    "Nothing was linked. Show the options to the user and call again with external_id ({{source}}).",
  "ratings.belowMinHint":
    "With fewer than {{min}} criteria rated there is no calculated score: the final one is the heart score.",

  "sync.noLibrarySince": "No full-library sync since startup.",
  "sync.noPsnSince": "No PlayStation sync since startup.",
  "sync.running":
    "Still running in the background. Call {{tool}} with progress: true to see progress and the result.",
  "sync.achievementsArriving":
    "Achievements are still arriving in the background. Call {{tool}} with progress: true to follow along.",

  "recap.slideNotFound":
    'The slide "{{slide}}" does not exist in this period\'s recap. Available slides: {{slides}}.',

  "status.playing": "Playing",
  "status.endless": "Endless",
  "status.finished": "Finished",
  "status.backlog": "Up next",
  "status.wishlist": "Wishlist",
  "status.paused": "Paused",
  "status.dropped": "Dropped",
  "status.archived": "Archived",
  "status.postgame": "Post-game",
  "completion.main": "Story",
  "completion.extras": "Story + extras",
  "completion.full": "100%",
  "goal.achievements": "Achievements",
  "goal.hours": "Hours",
  "goal.none": "No bar",
  "source.steam": "Steam",
  "source.retroachievements": "RetroAchievements",
  "source.psn": "PlayStation",

  "ratings.scale": "1 to 7 on each criterion (like miniPXI); null = not applicable",
  "ratings.enjoyment": "Overall, how much did you enjoy it? 0 to 10, in 0.5 steps",

  "weekday.0": "Mon",
  "weekday.1": "Tue",
  "weekday.2": "Wed",
  "weekday.3": "Thu",
  "weekday.4": "Fri",
  "weekday.5": "Sat",
  "weekday.6": "Sun",
  "plan.no_ritmo": "Fits your pace",
  "plan.acelerar": "Doable, speeding up a bit",
  "plan.puxado": "Tight: well above your pace",
  "plan.inviavel": "Not realistic",
  "group.functional": "How the game plays",
  "group.psychosocial": "How it made you feel",
  "preset.default.label": "Default",
  "preset.default.description": "The method's weights, no tweaks",
  "preset.rpg.label": "RPG / narrative adventure",
  "preset.rpg.description": "More weight on narrative, meaning and immersion",
  "preset.platformer.label": "Platformer / action",
  "preset.platformer.description": "More weight on controls and challenge; less on story",
  "preset.multiplayer.label": "Multiplayer / live service",
  "preset.multiplayer.description": "Active social play; more weight on mastery and autonomy",
  "preset.custom.label": "Custom",
  "preset.custom.description": "Weights set by hand",
} as const satisfies Messages<typeof ptBR>;
