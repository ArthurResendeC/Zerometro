// O mata-mata do jogo do ano. Os candidatos chegam em ordem (o 1º é o cabeça de chave) e a chave
// segue o chaveamento clássico (1×8, 4×5, 2×7, 3×6): os favoritos só se cruzam no fim. Sem
// candidatos para fechar a potência de 2, o adversário que falta é um "bye" e o outro passa direto.
//
// O estado é só a lista de escolhas, na ordem dos duelos: tudo o mais sai dela. Desfazer um duelo
// é tirar a última escolha.

/** Posições dos cabeças de chave (base 0) em cada tamanho de chave. */
const SEEDING: Record<number, number[]> = {
  1: [0],
  2: [0, 1],
  4: [0, 3, 1, 2],
  8: [0, 7, 3, 4, 1, 6, 2, 5],
};

/** Rodadas, do fim para o começo: a última é a final. */
const bracketRounds = ["final", "semifinal", "quarterfinal"] as const;
type BracketRound = (typeof bracketRounds)[number];

export type BracketStep =
  | {
      kind: "match";
      /** Índices dos dois candidatos (na lista recebida). */
      a: number;
      b: number;
      round: BracketRound;
      /** Duelo da rodada (base 0) e quantos duelos de verdade (sem bye) ela tem. */
      match: number;
      matches: number;
    }
  | { kind: "champion"; winner: number };

function bracketSize(count: number): number {
  let size = 1;
  while (size < count) size *= 2;
  return size;
}

/** O próximo duelo depois das escolhas feitas, ou o campeão. Escolhas a mais são ignoradas. */
export function bracketStep(count: number, picks: readonly number[]): BracketStep {
  if (count < 1) throw new Error("Mata-mata sem candidatos");
  const size = bracketSize(count);
  const seeding = SEEDING[size];
  if (!seeding) throw new Error(`Chave de ${size} não suportada`);

  let slots: (number | null)[] = seeding.map((seed) => (seed < count ? seed : null));
  let used = 0;
  let roundsLeft = Math.log2(size);
  while (slots.length > 1) {
    const round = bracketRounds[roundsLeft - 1]!;
    const real = countRealMatches(slots);
    let match = 0;
    const winners: (number | null)[] = [];
    for (let i = 0; i < slots.length; i += 2) {
      const a = slots[i] ?? null;
      const b = slots[i + 1] ?? null;
      if (a === null || b === null) {
        winners.push(a ?? b);
        continue;
      }
      const pick = picks[used];
      if (pick === undefined || (pick !== a && pick !== b)) {
        return { kind: "match", a, b, round, match, matches: real };
      }
      used++;
      match++;
      winners.push(pick);
    }
    slots = winners;
    roundsLeft--;
  }
  return { kind: "champion", winner: slots[0]! };
}

function countRealMatches(slots: (number | null)[]): number {
  let real = 0;
  for (let i = 0; i < slots.length; i += 2) if (slots[i] !== null && slots[i + 1] !== null) real++;
  return real;
}

/** Quantos duelos o mata-mata tem ao todo (candidatos − 1). */
export function bracketMatches(count: number): number {
  return Math.max(0, count - 1);
}
