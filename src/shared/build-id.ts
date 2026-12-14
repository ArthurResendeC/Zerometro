/**
 * Id do bundle em execução. O `scripts/build.ts` substitui `ZEROMETRO_BUILD_ID` pelo valor no
 * build de produção; em dev a variável não existe e o id fica "dev" (aviso de nova versão
 * desligado). Não usa `process.env` porque o navegador não tem `process` no dev.
 */
declare const ZEROMETRO_BUILD_ID: string | undefined;

export const BUILD_ID: string =
  typeof ZEROMETRO_BUILD_ID !== "undefined" ? ZEROMETRO_BUILD_ID : "dev";
