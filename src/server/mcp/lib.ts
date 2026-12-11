// Helpers compartilhados das tools do MCP: formatação de resposta, erros e resumos.

import { z } from "zod";
import { type AchievementSetItem, achievementSourceLabels } from "../../shared/achievements";
import {
  type CompletionItem,
  displayStateLabels,
  progressGoalLabels,
} from "../../shared/completions";
import { completionTypeLabels, gameStatusLabels, platformNameSchema } from "../../shared/domain";
import { type LibraryItem, type Purchase } from "../../shared/library";
import { type ObjectiveItem } from "../../shared/objectives";
import { presetDefs, ratingCriteria } from "../../shared/rating-criteria";
import { DIVERGENCE_MESSAGE, type RatingItem, ratingModeLabels } from "../../shared/ratings";
import { formatBrl } from "../../shared/money";
import { type LogSessionResult } from "../../shared/sessions";
import type { AppDeps } from "../app";
import { AppError, TimerActiveError } from "../errors";
import { createContext, type ServiceContext } from "../services/infra/context";
import { getPsnProfile, getPsnSyncState } from "../services/psn/account";

export type McpDeps = Pick<
  AppDeps,
  "db" | "igdb" | "feeds" | "achievements" | "steamUser" | "psn" | "recapImages" | "clock"
>;

export const gameRefSchema = z
  .union([z.number().int().positive(), z.string().trim().min(1)])
  .describe('Id do jogo na biblioteca ou parte do nome (ex.: 12 ou "persona 5")');

export const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  openWorldHint: false,
} as const;

/** Escrita que só acrescenta ou altera (nada é apagado). */
export const write = { readOnlyHint: false, destructiveHint: false, openWorldHint: false } as const;

/** Apaga algo: só executa com `confirm: true`; sem isso, devolve o que seria apagado. */
export const destructive = {
  readOnlyHint: false,
  destructiveHint: true,
  openWorldHint: false,
} as const;

export const platformArg = platformNameSchema
  .optional()
  .describe(
    "Onde está jogando (PC, PS5, Switch…), se o usuário disser; padrão: a da última sessão do jogo ou a do jogo. Decide qual conta ligada (Steam, PlayStation) desconta a sessão",
  );

export const confirmSchema = z
  .boolean()
  .optional()
  .describe("true só depois de o usuário confirmar; sem isso, a tool só mostra o que apagaria");

export function confirmationNeeded(wouldDelete: unknown) {
  return {
    confirmationNeeded: true,
    wouldDelete,
    message: "Nada foi apagado. Confirme com o usuário e chame de novo com confirm: true.",
  };
}

/** Resposta de tool em JSON (o cliente mostra ao modelo como texto). */
export function json(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

/** Erros de domínio viram resultado com `isError`, para o modelo ler e corrigir a chamada. */
export async function run<T>(fn: () => T | Promise<T>) {
  try {
    return json(await fn());
  } catch (error) {
    if (!(error instanceof AppError)) throw error;
    const hint =
      error instanceof TimerActiveError
        ? " Pergunte ao usuário se quer encerrar essa sessão e começar a nova; se sim, chame de novo com replaceActive: true."
        : "";
    return { isError: true, content: [{ type: "text" as const, text: error.message + hint }] };
  }
}

/** Sessão registrada, com os totais e a ofensiva (para o modelo comentar o progresso). */
export function sessionLogged(result: LogSessionResult) {
  return {
    session: result.session,
    dayTotalMinutes: result.dayTotalMinutes,
    gameTotalMinutes: result.gameTotalMinutes,
    statusChangedTo: result.statusChangedTo,
    streak: result.streak,
  };
}

/** Resumo de um jogo da biblioteca, sem os campos que só servem à interface. */
export function gameSummary(item: LibraryItem) {
  return {
    gameId: item.gameId,
    name: item.name,
    status: item.status,
    statusLabel: gameStatusLabels[item.status],
    platformPlayed: item.platformPlayed,
    /** Onde roda a emulação (null = nativo). */
    emulatedOn: item.emulatedOn,
    releaseYear: item.releaseYear,
    /** Total que vale para o progresso (pelas sessões + tempo anterior, ou pelas contas). */
    minutesPlayed: item.minutesPlayed,
    sessionMinutes: item.sessionMinutes,
    priorMinutes: item.priorMinutes,
    /** sessions = controle manual; accounts = o total vem das contas ligadas (Steam, PlayStation). */
    playtimeSource: item.playtimeSource,
    /** O jogo em cada conta: total na última sincronização e quanto dele é "antes do Zerômetro". */
    accounts: item.accounts,
    /** false: não está na Steam (sync_steam e o tempo da Steam não valem); null: não conferido. */
    onSteam: item.onSteam,
    displayState: item.displayState,
    displayStateLabel:
      item.displayState === "postgame"
        ? displayStateLabels.postgame
        : gameStatusLabels[item.displayState],
    /** Até onde chegou (null se nunca zerou). Independe do status: pós-jogo = jogando + zerado. */
    completion: item.completion && {
      ...item.completion,
      bestLabel: completionTypeLabels[item.completion.best],
    },
    /** Progresso rumo à meta (null = sem barra). Sem a conclusão marcada, não passa de 99%. */
    progressPercent: item.progress === null ? null : Math.round(item.progress * 100),
    /** Meta da barra: achievements (conquistas), main/extras/full (tempo do IGDB), hours ou none. */
    progressGoal: item.progressGoal,
    progressGoalLabel: progressGoalLabels[item.progressGoal],
    /** false = a meta padrão (conquistas, se segue uma lista; senão história, e sem fim = none). */
    progressGoalCustom: item.progressGoalCustom,
    progressTargetMinutes: item.progressTargetMinutes,
    progressDone: item.progressDone,
    objectives: item.objectives,
    /** Conquistas das listas da Steam/RA que o jogo segue (null se não segue nenhuma). */
    achievements: item.achievements,
    /** Nota final da avaliação atual (0–10, 1 casa); detalhes em get_rating. */
    rating: item.rating === null ? null : round1(item.rating),
    startedAt: item.startedAt,
    finishedAt: item.finishedAt,
    lastPlayedOn: item.lastPlayedOn,
    firstPlayedOn: item.firstPlayedOn,
    /** "Onde parei": a nota da última sessão que tem nota, com o dia (null se nenhuma tem). */
    lastNote: item.lastNote && { note: item.lastNote.note, playedOn: item.lastNote.playedOn },
    /** Compra (null se nada foi informado); o preço vai em reais e formatado. */
    purchase: item.purchase && purchaseSummary(item.purchase),
  };
}

function purchaseSummary({ acquiredOn, pricePaidCents, store, viaSubscription }: Purchase) {
  return {
    acquiredOn,
    price: pricePaidCents === null ? null : reais(pricePaidCents),
    priceLabel: pricePaidCents === null ? null : formatBrl(pricePaidCents),
    store,
    viaSubscription,
  };
}

export const reais = (cents: number) => cents / 100;

export const round1 = (n: number) => Math.round(n * 10) / 10;

/** Avaliação para o modelo: notas por critério com o nome, e as três notas em 1 casa. */
export function ratingSummary(rating: RatingItem | null) {
  if (!rating) return null;
  return {
    id: rating.id,
    final: round1(rating.final),
    weighted: rating.weighted === null ? null : round1(rating.weighted),
    enjoyment: rating.enjoyment,
    mode: rating.mode,
    modeLabel: ratingModeLabels[rating.mode],
    preset: rating.preset,
    presetLabel: presetDefs[rating.preset].label,
    applicableCount: rating.applicableCount,
    scores: Object.fromEntries(
      ratingCriteria.map((c) => [c.id, { label: c.label, score: rating.scores[c.id] ?? null }]),
    ),
    weights: rating.weights,
    criterionNotes: rating.criterionNotes,
    review: rating.review,
    completionId: rating.completionId,
    createdAt: rating.createdAt,
    ...(rating.divergent && { warning: DIVERGENCE_MESSAGE }),
  };
}

/** Quanto a sync_steam (todos) espera a rodada em segundo plano antes de responder. */
export const SYNC_WAIT_MS = 20_000;

/** Minutos em horas, com uma casa. */
export const minutesToHours = (minutes: number) => Math.round((minutes / 60) * 10) / 10;

export function hours(seconds: number | null): number | null {
  return seconds === null ? null : Math.round((seconds / 3600) * 10) / 10;
}

export function completionSummary({ id, type, completedOn, note }: CompletionItem) {
  return { id, type, typeLabel: completionTypeLabels[type], completedOn, note };
}

export function objectiveSummary(o: ObjectiveItem) {
  return {
    id: o.id,
    title: o.title,
    description: o.description,
    progress: o.progress,
    target: o.target,
    done: o.progress >= o.target,
    source: o.source,
  };
}

export function setSummary(set: AchievementSetItem) {
  return {
    setId: set.id,
    source: set.source,
    sourceLabel: achievementSourceLabels[set.source],
    title: set.title,
    platform: set.platform,
    url: set.url,
    total: set.total,
    unlocked: set.unlocked,
    ...(set.points > 0 && { points: set.points, pointsUnlocked: set.pointsUnlocked }),
  };
}

/** Tudo que as tools precisam: as dependências e os helpers que montam o escopo do usuário. */
export type ToolContext = ReturnType<typeof createToolContext>;

export function createToolContext(deps: McpDeps, userId: string) {
  const ctx = (): ServiceContext => createContext(deps.db, deps.clock, "mcp", userId);
  const steamDeps = () => ({
    catalog: deps.achievements,
    igdb: deps.igdb,
    steamUser: deps.steamUser,
  });
  const psnDeps = () => ({ catalog: deps.achievements, igdb: deps.igdb, psn: deps.psn });
  /** O PSN ID ligado, a conta do servidor (para "Somente amigos") e a última sincronização. */
  const psnStatus = (scope: ServiceContext) => {
    const profile = getPsnProfile(scope);
    const state = getPsnSyncState(scope);
    return {
      enabled: deps.psn.enabled,
      serverOnlineId: deps.psn.enabled ? deps.psn.credential.status().onlineId : null,
      onlineId: profile?.onlineId ?? null,
      lastSyncAt: state?.lastRunAt ?? null,
      lastError: state?.lastError?.message ?? null,
    };
  };
  return { deps, ctx, steamDeps, psnDeps, psnStatus };
}
