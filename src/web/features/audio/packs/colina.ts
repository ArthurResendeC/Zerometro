import { chord, type OfficialSoundPack } from "../chords";

// Colina: piano com cordas por baixo, num clima de tarde. Melodias originais.
const pack: OfficialSoundPack = {
  "session-start": {
    volume: 0.26,
    notes: [
      ...chord("piano", 0, 1.3, [65, 72, 76, 79], { strum: 0.12 }),
      ...chord("strings", 0, 1.6, [53, 60], { gain: 0.35 }),
    ],
  },
  "session-stop": {
    volume: 0.24,
    notes: [
      ...chord("piano", 0, 1.2, [77, 72, 67, 65], { strum: 0.14 }),
      ...chord("strings", 0.1, 1.5, [53, 57], { gain: 0.35 }),
    ],
  },
  "game-finished": {
    volume: 0.3,
    notes: [
      ...chord("piano", 0, 0.5, [58, 65, 74]),
      ...chord("piano", 0.24, 0.5, [60, 67, 76]),
      ...chord("piano", 0.5, 1.9, [53, 65, 69, 72, 79], { strum: 0.03 }),
      ...chord("strings", 0.4, 2.1, [53, 60, 69, 76], { gain: 0.5 }),
    ],
  },
  "streak-milestone": {
    volume: 0.27,
    notes: [
      ...chord("piano", 0, 0.9, [69, 72, 77, 81], { strum: 0.1 }),
      ...chord("strings", 0.1, 1.3, [57, 65], { gain: 0.35 }),
    ],
  },
  "goal-reached": {
    volume: 0.32,
    notes: [
      ...chord("piano", 0, 0.8, [58, 65, 70, 74], { strum: 0.05 }),
      ...chord("piano", 0.42, 0.8, [60, 67, 72, 76], { strum: 0.05 }),
      ...chord("piano", 0.86, 1.8, [53, 65, 72, 77, 81, 84], { strum: 0.05 }),
      ...chord("strings", 0, 0.95, [46, 58], { gain: 0.45 }),
      ...chord("strings", 0.75, 2.1, [53, 60, 65, 69], { gain: 0.55 }),
    ],
  },
  "roulette-tick": { volume: 0.16, notes: chord("click", 0, 0.04, [84]) },
  "roulette-win": {
    volume: 0.28,
    notes: [
      ...chord("piano", 0, 1, [72, 77, 81], { strum: 0.09 }),
      ...chord("strings", 0.1, 1.1, [60, 65], { gain: 0.3 }),
    ],
  },
};
export default pack;
