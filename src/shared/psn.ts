import { z } from "zod";

/** O que o admin vê da credencial da PSN do servidor (nunca os tokens). */
export interface PsnCredentialStatus {
  configured: boolean;
  /** A conta do Zerômetro na PSN: quem quiser privacidade "Somente amigos" adiciona esta. */
  onlineId: string | null;
  configuredAt: string | null;
  /** Última vez que a Sony aceitou a credencial. */
  lastOkAt: string | null;
  /** Até quando vale o refresh token atual (renovado sozinho enquanto o NPSSO valer). */
  refreshExpiresAt: string | null;
  /** O que deu errado (o NPSSO venceu, a Sony recusou…); null = tudo certo. */
  problem: string | null;
}

/**
 * O NPSSO: 64 letras e números. Aceita colar a resposta inteira de
 * https://ca.account.sony.com/api/v1/ssocookie (`{"npsso":"…"}`).
 */
export const psnNpssoSchema = z.preprocess(
  (value) =>
    typeof value === "string"
      ? (/"npsso"\s*:\s*"([^"]*)"/.exec(value)?.[1] ?? value).trim()
      : value,
  z.string().regex(/^[A-Za-z0-9]{64}$/, "O NPSSO tem 64 letras e números"),
);

export const setPsnCredentialSchema = z.object({ npsso: psnNpssoSchema });
export type SetPsnCredentialInput = z.infer<typeof setPsnCredentialSchema>;

/** PSN ID (onlineId): 3 a 16 letras, números, - e _. */
export const psnOnlineIdSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z][A-Za-z0-9_-]{2,15}$/, "PSN ID inválido");
