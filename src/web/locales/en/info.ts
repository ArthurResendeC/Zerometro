import type { Messages } from "@shared/i18n/types";
import type { info as ptBR } from "../pt-BR/info";

// "How we rate" and the criteria, in English. Keys match `../pt-BR/info.ts`.

export const info = {
  "how.title": "How we rate",
  "how.intro":
    'The Zerômetro score measures <strong>your experience</strong> with the game, not its "objective quality". Each criterion is a 1-to-7 question about how the game works and how you felt; at the end, the heart score says how much you liked it overall.',
  "how.base": "The basis",
  "how.pxi":
    "<strong>PXI / miniPXI</strong> (Vanden Abeele et al.): measures the player experience on two levels, the <em>functional</em> (how the game works) and the <em>psychosocial</em> (how you felt). miniPXI asks one question per construct, which becomes one step per criterion here. It's the main basis.",
  "how.gameflow":
    "<strong>GameFlow</strong> (Sweetser & Wyeth, 2005): eight elements of fun (concentration, challenge, skills, control, clear goals, feedback, immersion and social interaction). The optional Social/coop criterion comes from here.",
  "how.pens":
    "<strong>PENS</strong> (Rigby & Ryan): competence, autonomy, relatedness, presence and intuitive controls. Inspiration only.",
  "how.extras":
    "<strong>Zerômetro extras</strong>: Narrative and Technical, which PXI doesn't cover.",
  "how.math": "The math",
  "how.scale": "Each score from 1 to 7 becomes 0 to 10: (score − 1) ÷ 6 × 10.",
  "how.calc":
    'The calculated score is the weighted average. "Not applicable" removes the criterion from the math, and the other weights are redistributed.',
  "how.minCriteria":
    "With fewer than {{min}} criteria rated, there's no calculated score: the heart score is used instead.",
  "how.blend":
    "By default, the final score mixes both: {{blend}}% calculated and {{rest}}% heart. You can use just one of them in <link>Settings</link>.",
  "how.review":
    "If the calculated and heart scores end up 2 points or more apart, the summary suggests a review: sometimes a criterion is out of place, sometimes the heart is right.",
  "how.weights":
    "The weights used are saved with the rating: changing the weights later doesn't alter old scores.",
  "how.types": "Game types",
  "how.typesIntro":
    "The type is suggested from the IGDB genres and adjusts the weights (you can change it when rating).",
  "how.weight": "weight {{weight}}",
  "how.optional": "(optional)",
  "how.scalePair": "1 = {{low}} · 7 = {{high}}",
  "how.example": "Example:",
  "groups.functional": "How the game works",
  "groups.psychosocial": "How you felt",
  "preset.default.label": "Default",
  "preset.default.description": "The method's weights, without adjustments",
  "preset.rpg.label": "RPG / narrative adventure",
  "preset.rpg.description": "More weight on narrative, meaning and immersion",
  "preset.platformer.label": "Platformer / action",
  "preset.platformer.description": "More weight on controls and challenge; less on story",
  "preset.racing_sports.label": "Racing / sports",
  "preset.racing_sports.description":
    "More weight on controls and feedback; narrative starts out of scope",
  "preset.multiplayer.label": "Multiplayer / live service",
  "preset.multiplayer.description": "Active social; more weight on mastery and autonomy",
  "preset.custom.label": "Custom",
  "preset.custom.description": "Weights adjusted by hand",
  "criteria.controls.label": "Controls",
  "criteria.controls.question": "Did the controls respond the way you wanted?",
  "criteria.controls.low": "I fought the controls the whole game",
  "criteria.controls.high": "I didn't think about them, they were an extension of my hands",
  "criteria.controls.why":
    "Controls are the bridge between your intention and what happens on screen. When they fail, everything else (challenge, immersion) falls apart with them.",
  "criteria.controls.example":
    "Celeste gets it right: every death feels like your fault, not the jump's. A game with a stubborn camera and laggy input scores 2 or 3.",
  "criteria.goals.label": "Clear goals",
  "criteria.goals.question": "Did you know what to do and why?",
  "criteria.goals.low": "I was lost, without knowing the next step",
  "criteria.goals.high": "I always knew what to look for (even when exploring freely)",
  "criteria.goals.why":
    "A clear goal isn't a map marker: it's knowing what you want to reach. Even in an open world, the wish to go there has to be clear.",
  "criteria.goals.example":
    "Breath of the Wild shows the tower on the horizon and lets you choose the path. Wandering without knowing where to go scores 2.",
  "criteria.feedback.label": "Progress feedback",
  "criteria.feedback.question": "Did the game show you were getting better?",
  "criteria.feedback.low": "It seemed nothing changed",
  "criteria.feedback.high": "I felt every step forward (levels, items, map, skills)",
  "criteria.feedback.why":
    "Seeing your own progress (the map opening up, a new skill, a number going up) is what turns hours played into a sense of achievement.",
  "criteria.feedback.example":
    "Hollow Knight makes each new ability open up a map you already knew. Grinding without visible reward scores 2 or 3.",
  "criteria.challenge.label": "Challenge",
  "criteria.challenge.question": "Was the difficulty right for you?",
  "criteria.challenge.low": "Boringly easy or frustratingly hard",
  "criteria.challenge.high": "Always at the right limit between easy and hard",
  "criteria.challenge.why":
    "Flow happens when the challenge keeps up with your skill. Too easy becomes boredom; too hard, frustration. Rate it for you, not for the average.",
  "criteria.challenge.example":
    "Monster Hunter gets it right when every hunt means learning the monster; a game you beat without thinking scores 2 or 3.",
  "criteria.audiovisual.label": "Visuals and sound",
  "criteria.audiovisual.question": "Did the art, music and effects please you?",
  "criteria.audiovisual.low": "Ugly or annoying to hear",
  "criteria.audiovisual.high": "Beautiful to see and hear, memorable",
  "criteria.audiovisual.why":
    "It's not about cutting-edge graphics: it's the style, art direction and sound that give the game an identity and stay in memory.",
  "criteria.audiovisual.example":
    "Hades has art and music you recognize in a second. A generic look with music you turn off scores 3.",
  "criteria.technical.label": "Technical quality",
  "criteria.technical.question": "Did it run well, without bugs and freezes?",
  "criteria.technical.low": "Bugs, FPS drops or crashes got in the way",
  "criteria.technical.high": "Smooth from start to finish",
  "criteria.technical.why":
    "Performance and stability don't make a game good, but they can ruin a great one. Rate how it ran for you, on your platform.",
  "criteria.technical.example":
    "Doom Eternal runs smoothly even on a modest PC. A launch with a crash every hour and a corrupted save scores 1 or 2.",
  "criteria.mastery.label": "Mastery",
  "criteria.mastery.question": "Did you feel you got good at the game?",
  "criteria.mastery.low": "I never felt competent",
  "criteria.mastery.high": "I felt skilled, I really improved",
  "criteria.mastery.why":
    "Feeling competent is one of the core needs of motivation (self-determination theory). It's the difference between your character levelling up and you levelling up.",
  "criteria.mastery.example":
    "Sekiro: the boss that seemed impossible becomes a dance. A game you win without understanding how scores 2 or 3.",
  "criteria.curiosity.label": "Curiosity",
  "criteria.curiosity.question": "Did the game leave you wanting to see what came next?",
  "criteria.curiosity.low": "No desire to keep going",
  "criteria.curiosity.high": '"Just one more mission" at 3 a.m.',
  "criteria.curiosity.why":
    "The urge to see what comes next (the next area, the next card, the next chapter) is what makes you come back without needing a reason.",
  "criteria.curiosity.example":
    'Balatro and the "just one more run". A game you had to force yourself to open scores 1 or 2.',
  "criteria.immersion.label": "Immersion",
  "criteria.immersion.question": "Did you forget the real world while playing?",
  "criteria.immersion.low": "I kept checking the clock",
  "criteria.immersion.high": "I lost track of time",
  "criteria.immersion.why":
    "Immersion is being inside the game: the real world fades and time flies. It's one of the strongest signs the experience worked.",
  "criteria.immersion.example":
    "Red Dead Redemption 2 makes you forget you're holding a controller. Checking your phone every five minutes scores 2.",
  "criteria.autonomy.label": "Autonomy",
  "criteria.autonomy.question": "Did you have the freedom to play your way?",
  "criteria.autonomy.low": "On rails, no choices",
  "criteria.autonomy.high": "I did it my way, choices mattered",
  "criteria.autonomy.why":
    "Autonomy is feeling the decisions are yours: play style, path, build. A linear game can work here if the choices it offers matter.",
  "criteria.autonomy.example":
    "Baldur's Gate 3 lets you solve almost everything three ways. A corridor with one solution per room scores 2.",
  "criteria.meaning.label": "Meaning",
  "criteria.meaning.question": "Was the game important or memorable to you?",
  "criteria.meaning.low": "I forgot it right after",
  "criteria.meaning.high": "I'll remember it for years",
  "criteria.meaning.why":
    "Some games pass; others stay. Meaning is what the game left in you: a moment, an idea, a phase of your life.",
  "criteria.meaning.example":
    "Outer Wilds changes how you think about games. A pastime whose name you can't remember a week later scores 1 or 2.",
  "criteria.narrative.label": "Narrative",
  "criteria.narrative.question": "Did the story and characters hook you?",
  "criteria.narrative.low": "Weak or irrelevant story",
  "criteria.narrative.high": "Memorable story and characters",
  "criteria.narrative.why":
    'Story and characters give an emotional reason to keep going. If the game has almost no story (racing, abstract puzzle), use "Not applicable".',
  "criteria.narrative.example":
    "Clair Obscur: Expedition 33 makes you care about every member of the expedition. Dialogue you skip without guilt scores 2.",
  "criteria.social.label": "Social/coop",
  "criteria.social.question": "Was playing with or against other people good?",
  "criteria.social.low": "Bad or toxic multiplayer",
  "criteria.social.high": "The best matches were with other people",
  "criteria.social.why":
    "From GameFlow: playing with other people can be the core of the fun. Enable it only for multiplayer or co-op games you played that way.",
  "criteria.social.example":
    "It Takes Two only exists for two players. An online game full of toxic people and broken matchmaking scores 1 or 2.",
} satisfies Messages<typeof ptBR>;
