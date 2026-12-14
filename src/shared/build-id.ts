/**
 * Id do bundle em execução. O `scripts/build.ts` grava o valor no build de produção; em dev ele
 * fica "dev" e o aviso de nova versão fica desligado. Cliente e servidor leem o mesmo valor.
 */
export const BUILD_ID: string = process.env.ZEROMETRO_BUILD_ID ?? "dev";
