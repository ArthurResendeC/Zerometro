import { chord, type OfficialSoundPack } from "../chords";

// Multimídia: os metais de placa de som dos anos 90. Zerar um jogo toca uma fanfarra de dois
// golpes (um curto, um longo); bater a meta, a versão comprida. Melodias originais.
const pack: OfficialSoundPack = {
  "session-start": {
    volume: 0.24,
    notes: [
      ...chord("brass", 0, 0.16, [60, 64]),
      ...chord("brass", 0.15, 0.6, [67, 72]),
      ...chord("bell", 0.15, 0.9, [84], { gain: 0.5 }),
    ],
  },
  "session-stop": {
    volume: 0.22,
    notes: [
      ...chord("brass", 0, 0.16, [67, 71]),
      ...chord("brass", 0.15, 0.6, [60, 64]),
      ...chord("bell", 0.15, 0.9, [76], { gain: 0.5 }),
    ],
  },
  "game-finished": {
    volume: 0.32,
    notes: [
      ...chord("brass", 0, 0.15, [55, 62, 65, 71]),
      ...chord("brass", 0.17, 1.35, [48, 60, 64, 67, 74, 76]),
      ...chord("strings", 0.15, 1.6, [60, 67, 76], { gain: 0.5 }),
      ...chord("bell", 0.19, 1.5, [88, 91], { gain: 0.35, strum: 0.05 }),
    ],
  },
  "streak-milestone": {
    volume: 0.27,
    notes: [
      ...chord("brass", 0, 0.14, [62, 65]),
      ...chord("brass", 0.13, 0.14, [65, 69]),
      ...chord("brass", 0.26, 0.8, [57, 69, 72, 77]),
    ],
  },
  "goal-reached": {
    volume: 0.34,
    notes: [
      ...chord("brass", 0, 0.15, [55, 62, 67]),
      ...chord("brass", 0.17, 0.15, [55, 62, 67]),
      ...chord("brass", 0.34, 0.4, [53, 65, 69, 72]),
      ...chord("brass", 0.76, 0.2, [55, 65, 71, 74]),
      ...chord("brass", 0.98, 1.7, [48, 60, 67, 72, 76, 79]),
      ...chord("strings", 0.9, 1.95, [60, 64, 72], { gain: 0.5 }),
      ...chord("bell", 1, 1.7, [84, 88, 91, 96], { gain: 0.35, strum: 0.07 }),
    ],
  },
  "roulette-tick": { volume: 0.16, notes: chord("click", 0, 0.035, [90]) },
  "roulette-win": {
    volume: 0.28,
    notes: [
      ...chord("brass", 0, 0.12, [64, 67]),
      ...chord("brass", 0.12, 0.7, [60, 69, 72]),
      ...chord("bell", 0.14, 1, [84, 88], { gain: 0.4, strum: 0.06 }),
    ],
  },
};
export default pack;
