import type { Messages } from "../../types";
import type { criteria as ptBR } from "../pt-BR/criteria";

// The guided rating criteria in English: label, question, what a 1 and a 7 mean, "why it matters"
// and an example. Same keys as `../pt-BR/criteria.ts`. The wording is the one already on the
// how-we-rate page; the author still has to review it.

export const criteria = {
  "controls.label": "Controls",
  "controls.question": "Did the controls respond the way you wanted?",
  "controls.low": "I fought the controls the whole game",
  "controls.high": "I didn't think about them, they were an extension of my hands",
  "controls.why":
    "Controls are the bridge between your intention and what happens on screen. When they fail, everything else (challenge, immersion) falls apart with them.",
  "controls.example":
    "Celeste gets it right: every death feels like your fault, not the jump's. A game with a stubborn camera and laggy input scores 2 or 3.",

  "goals.label": "Clear goals",
  "goals.question": "Did you know what to do and why?",
  "goals.low": "I was lost, without knowing the next step",
  "goals.high": "I always knew what to look for (even when exploring freely)",
  "goals.why":
    "A clear goal isn't a map marker: it's knowing what you want to reach. Even in an open world, the wish to go there has to be clear.",
  "goals.example":
    "Breath of the Wild shows the tower on the horizon and lets you choose the path. Wandering without knowing where to go scores 2.",

  "feedback.label": "Progress feedback",
  "feedback.question": "Did the game show you were getting better?",
  "feedback.low": "It seemed nothing changed",
  "feedback.high": "I felt every step forward (levels, items, map, skills)",
  "feedback.why":
    "Seeing your own progress (the map opening up, a new skill, a number going up) is what turns hours played into a sense of achievement.",
  "feedback.example":
    "Hollow Knight makes each new ability open up a map you already knew. Grinding without visible reward scores 2 or 3.",

  "challenge.label": "Challenge",
  "challenge.question": "Was the difficulty right for you?",
  "challenge.low": "Boringly easy or frustratingly hard",
  "challenge.high": "Always at the right limit between easy and hard",
  "challenge.why":
    "Flow happens when the challenge keeps up with your skill. Too easy becomes boredom; too hard, frustration. Rate it for you, not for the average.",
  "challenge.example":
    "Monster Hunter gets it right when every hunt means learning the monster; a game you beat without thinking scores 2 or 3.",

  "audiovisual.label": "Visuals and sound",
  "audiovisual.question": "Did the art, music and effects please you?",
  "audiovisual.low": "Ugly or annoying to hear",
  "audiovisual.high": "Beautiful to see and hear, memorable",
  "audiovisual.why":
    "It's not about cutting-edge graphics: it's the style, art direction and sound that give the game an identity and stay in memory.",
  "audiovisual.example":
    "Hades has art and music you recognize in a second. A generic look with music you turn off scores 3.",

  "technical.label": "Technical quality",
  "technical.question": "Did it run well, without bugs and freezes?",
  "technical.low": "Bugs, FPS drops or crashes got in the way",
  "technical.high": "Smooth from start to finish",
  "technical.why":
    "Performance and stability don't make a game good, but they can ruin a great one. Rate how it ran for you, on your platform.",
  "technical.example":
    "Doom Eternal runs smoothly even on a modest PC. A launch with a crash every hour and a corrupted save scores 1 or 2.",

  "mastery.label": "Mastery",
  "mastery.question": "Did you feel you got good at the game?",
  "mastery.low": "I never felt competent",
  "mastery.high": "I felt skilled, I really improved",
  "mastery.why":
    "Feeling competent is one of the core needs of motivation (self-determination theory). It's the difference between your character levelling up and you levelling up.",
  "mastery.example":
    "Sekiro: the boss that seemed impossible becomes a dance. A game you win without understanding how scores 2 or 3.",

  "curiosity.label": "Curiosity",
  "curiosity.question": "Did the game leave you wanting to see what came next?",
  "curiosity.low": "No desire to keep going",
  "curiosity.high": '"Just one more mission" at 3 a.m.',
  "curiosity.why":
    "The urge to see what comes next (the next area, the next card, the next chapter) is what makes you come back without needing a reason.",
  "curiosity.example":
    'Balatro and the "just one more run". A game you had to force yourself to open scores 1 or 2.',

  "immersion.label": "Immersion",
  "immersion.question": "Did you forget the real world while playing?",
  "immersion.low": "I kept checking the clock",
  "immersion.high": "I lost track of time",
  "immersion.why":
    "Immersion is being inside the game: the real world fades and time flies. It's one of the strongest signs the experience worked.",
  "immersion.example":
    "Red Dead Redemption 2 makes you forget you're holding a controller. Checking your phone every five minutes scores 2.",

  "autonomy.label": "Autonomy",
  "autonomy.question": "Did you have the freedom to play your way?",
  "autonomy.low": "On rails, no choices",
  "autonomy.high": "I did it my way, choices mattered",
  "autonomy.why":
    "Autonomy is feeling the decisions are yours: play style, path, build. A linear game can work here if the choices it offers matter.",
  "autonomy.example":
    "Baldur's Gate 3 lets you solve almost everything three ways. A corridor with one solution per room scores 2.",

  "meaning.label": "Meaning",
  "meaning.question": "Was the game important or memorable to you?",
  "meaning.low": "I forgot it right after",
  "meaning.high": "I'll remember it for years",
  "meaning.why":
    "Some games pass; others stay. Meaning is what the game left in you: a moment, an idea, a phase of your life.",
  "meaning.example":
    "Outer Wilds changes how you think about games. A pastime whose name you can't remember a week later scores 1 or 2.",

  "narrative.label": "Narrative",
  "narrative.question": "Did the story and characters hook you?",
  "narrative.low": "Weak or irrelevant story",
  "narrative.high": "Memorable story and characters",
  "narrative.why":
    'Story and characters give an emotional reason to keep going. If the game has almost no story (racing, abstract puzzle), use "Not applicable".',
  "narrative.example":
    "Clair Obscur: Expedition 33 makes you care about every member of the expedition. Dialogue you skip without guilt scores 2.",

  "social.label": "Social/coop",
  "social.question": "Was playing with or against other people good?",
  "social.low": "Bad or toxic multiplayer",
  "social.high": "The best matches were with other people",
  "social.why":
    "From GameFlow: playing with other people can be the core of the fun. Enable it only for multiplayer or co-op games you played that way.",
  "social.example":
    "It Takes Two only exists for two players. An online game full of toxic people and broken matchmaking scores 1 or 2.",
} satisfies Messages<typeof ptBR>;
