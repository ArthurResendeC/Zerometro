// Tipos mínimos do jsfxr (o pacote não traz os seus), só para o que o Zerômetro usa.
declare module "jsfxr" {
  /** Definição de som no formato JSON do jsfxr (`p_*`, `wave_type`, `sound_vol`, ...). */
  export type SfxrDefinition = Record<string, number | boolean>;

  /** Os geradores de som prontos do jsfxr (cada chamada sorteia um som do tipo). */
  export type SfxrPreset =
    | "pickupCoin"
    | "laserShoot"
    | "explosion"
    | "powerUp"
    | "hitHurt"
    | "jump"
    | "blipSelect"
    | "synth"
    | "tone"
    | "click"
    | "random";

  export const sfxr: {
    /** Sintetiza o som e devolve uma fonte pronta para tocar (o `buffer` dela é reaproveitável). */
    toWebAudio(definition: SfxrDefinition, context: BaseAudioContext): AudioBufferSourceNode;
    /** Sintetiza e devolve as amostras cruas (usado nos testes, sem Web Audio). */
    toBuffer(definition: SfxrDefinition): ArrayLike<number>;
    /** Sorteia um som do tipo pedido. */
    generate(preset: SfxrPreset, options?: { sound_vol?: number }): SfxrDefinition;
  };

  interface Params extends Record<string, unknown> {
    fromJSON(definition: SfxrDefinition): Params;
    /** Muda um pouco, ao acaso, vários parâmetros (pode sair da faixa e inventar chaves). */
    mutate(): Params;
  }

  export const jsfxr: {
    Params: new () => Params;
  };
}
