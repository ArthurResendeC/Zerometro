import { chord, type OfficialSoundPack } from "../chords";

// Vidro: sinos claros sobre uma camada suave de cordas. Melodias originais.
const pack: OfficialSoundPack = {
  "session-start": {
    volume: 0.24,
    notes: [
      ...chord("bell", 0, 1.3, [74, 81, 78, 86], { strum: 0.11 }),
      ...chord("strings", 0.05, 1.5, [62, 69], { gain: 0.25 }),
    ],
  },
  "session-stop": {
    volume: 0.22,
    notes: [
      ...chord("bell", 0, 1.1, [81, 76, 69], { strum: 0.13 }),
      ...chord("strings", 0.05, 1.3, [57, 64], { gain: 0.25 }),
    ],
  },
  "game-finished": {
    volume: 0.28,
    notes: [
      ...chord("bell", 0, 0.9, [71, 74, 79], { gain: 0.8 }),
      ...chord("bell", 0.22, 1.9, [74, 78, 81, 85, 90], { strum: 0.05 }),
      ...chord("strings", 0.18, 2.1, [50, 62, 66, 69], { gain: 0.35 }),
    ],
  },
  "streak-milestone": {
    volume: 0.25,
    notes: [
      ...chord("bell", 0, 1.2, [78, 81, 85, 88], { strum: 0.08 }),
      ...chord("strings", 0.1, 1.2, [54, 61], { gain: 0.25 }),
    ],
  },
  "goal-reached": {
    volume: 0.3,
    notes: [
      ...chord("bell", 0, 1, [67, 74, 79], { strum: 0.07 }),
      ...chord("bell", 0.3, 1, [69, 76, 81], { strum: 0.07 }),
      ...chord("bell", 0.62, 2.1, [74, 78, 81, 86, 90], { strum: 0.06 }),
      ...chord("strings", 0, 0.9, [55, 62], { gain: 0.3 }),
      ...chord("strings", 0.6, 2.2, [50, 57, 62, 66], { gain: 0.4 }),
    ],
  },
  "roulette-tick": { volume: 0.14, notes: chord("click", 0, 0.04, [96]) },
  "roulette-win": {
    volume: 0.26,
    notes: chord("bell", 0, 1.2, [74, 81, 88, 86], { strum: 0.07 }),
  },
};
export default pack;
