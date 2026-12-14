import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { formatBrl } from "@shared/money";
import {
  type CostPerHourGame,
  MIN_MINUTES_FOR_COST,
  type PurchaseMonth,
  type PurchaseStats,
} from "@shared/purchases";
import { GameCover } from "@/components/game-cover";
import { type SegmentedOption, SegmentedToggle } from "@/components/segmented-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { currentLocale } from "@/lib/i18n";
import { formatDate, formatMinutes } from "@/lib/format";
import { BarGrid } from "./bar-grid";
import { BarList } from "./bar-list";
import { StatTile } from "./stat-tile";

// Comprei × zerei: quantos jogos entraram e quantos saíram da pilha por mês, quanto custou e
// quanto cada compra rendeu por hora. O preço é pessoal: esta seção não vai para o recap.

/** No card; o resto fica no modal "Ver todos". */
const COST_ROWS = 8;
/** Por página, no modal. */
const COST_PAGE = 10;

const SERIES = [
  { key: "bought", color: "var(--chart-2)" },
  { key: "finished", color: "var(--primary)" },
] as const;

/** Mês abreviado e por extenso, no idioma do site (criados a cada uso). */
const intlLocale = () => (currentLocale() === "en" ? "en-US" : "pt-BR");
const monthShortText = (month: string) =>
  new Intl.DateTimeFormat(intlLocale(), { month: "short", timeZone: "UTC" })
    .format(new Date(`${month}-01T00:00:00Z`))
    .replace(".", "");
const monthLongText = (month: string) =>
  new Intl.DateTimeFormat(intlLocale(), { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );

/** `person`: o nome de quem está sendo visto (sem ele, o vazio ensina a registrar compras). */
export function PurchasesSection({
  purchases,
  person,
}: {
  purchases: PurchaseStats;
  person?: string;
}) {
  const { t } = useTranslation("library");
  return (
    <section className="space-y-4" aria-labelledby="comprei-zerei">
      <h2 id="comprei-zerei" className="display-md">
        {t("pc.title")}
      </h2>
      {purchases.hasPurchases ? (
        <Purchases purchases={purchases} />
      ) : person ? (
        <Card>
          <p className="text-sm text-muted-foreground">{t("pc.personNone", { who: person })}</p>
        </Card>
      ) : (
        <NoPurchases />
      )}
    </section>
  );
}

function NoPurchases() {
  const { t } = useTranslation("library");
  return (
    <Card className="gap-2">
      <p>{t("pc.none")}</p>
      <p className="text-sm text-muted-foreground">{t("pc.noneHelp")}</p>
    </Card>
  );
}

function Purchases({ purchases }: { purchases: PurchaseStats }) {
  const { t } = useTranslation("library");
  const { bought, finished, spentCents, viaSubscription } = purchases;
  const balance = finished - bought;
  const { costPerHour } = purchases;
  const [showAll, setShowAll] = useState(false);

  return (
    <>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 lg:grid-cols-4">
        <StatTile
          label={t("pc.bought")}
          value={bought}
          hint={
            viaSubscription > 0 ? t("pc.subscriptionCount", { n: viaSubscription }) : t("pc.byDate")
          }
        />
        <StatTile label={t("pc.finished")} value={finished} hint={t("pc.firstTime")} />
        <StatTile
          label={t("pc.spent")}
          value={formatBrl(spentCents, currentLocale())}
          hint={
            bought > 0
              ? t("pc.gamesIn", { count: bought - viaSubscription, n: bought - viaSubscription })
              : t("pc.noPurchase")
          }
        />
        <StatTile
          label={t("pc.balance")}
          value={balance > 0 ? `+${balance}` : balance < 0 ? `−${-balance}` : "0"}
          hint={
            balance > 0
              ? t("pc.balancePos")
              : balance < 0
                ? t("pc.balanceNeg")
                : t("pc.balanceEven")
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-x-4 gap-y-6 lg:grid-cols-2">
        <Card className="gap-3">
          <div>
            <h3 className="display-xs text-muted-foreground">{t("pc.byMonth")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{t("pc.byMonthHelp")}</p>
          </div>
          <MonthsChart months={purchases.byMonth} />
          {purchases.unplayed.length > 0 && <Unplayed purchases={purchases} />}
        </Card>

        <Card className="gap-4">
          <div>
            <h3 className="display-xs text-muted-foreground">{t("pc.costTitle")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {purchases.averageCentsPerHour === null
                ? t("pc.costNone", { time: formatMinutes(MIN_MINUTES_FOR_COST) })
                : t("pc.costAvg", {
                    avg: formatBrl(purchases.averageCentsPerHour, currentLocale()),
                    time: formatMinutes(MIN_MINUTES_FOR_COST),
                  })}
            </p>
          </div>
          {costPerHour.length > 0 && <CostList games={costPerHour.slice(0, COST_ROWS)} />}
          {costPerHour.length > COST_ROWS && (
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => setShowAll(true)}
            >
              {t("pc.seeAll", { n: costPerHour.length })}
            </Button>
          )}
          <Dialog open={showAll} onOpenChange={setShowAll}>
            {/* Desmonta ao fechar: abre sempre na primeira página, dos mais baratos. */}
            {showAll && <CostDialogContent purchases={purchases} />}
          </Dialog>
        </Card>
      </div>
    </>
  );
}

const maxCost = (list: CostPerHourGame[]) => Math.max(1, ...list.map((g) => g.centsPerHour));

/** Ranking de custo por hora; `start` é a posição do primeiro (para numerar as páginas). */
function CostList({
  games: list,
  max,
  start,
}: {
  games: CostPerHourGame[];
  /** Valor da barra cheia (padrão: o maior da lista). */
  max?: number;
  start?: number;
}) {
  return (
    <BarList
      max={max}
      items={list.map((game, i) => ({
        key: game.gameId,
        igdbId: game.igdbId,
        label: game.name,
        minutes: game.minutesPlayed,
        value: game.centsPerHour,
        display: `${formatBrl(game.centsPerHour, currentLocale())}/h`,
        hint: `${formatBrl(game.pricePaidCents, currentLocale())} · ${formatMinutes(game.minutesPlayed)}`,
        leading: (
          <>
            {start !== undefined && (
              <span className="w-6 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                {start + i}
              </span>
            )}
            <GameCover
              name={game.name}
              imageId={game.coverImageId}
              size="thumb"
              className="w-8 shrink-0"
            />
          </>
        ),
      }))}
    />
  );
}

type CostOrder = "cheap" | "expensive";

/** Todas as compras do custo por hora, de 10 em 10, nas duas ordens. */
function CostDialogContent({ purchases }: { purchases: PurchaseStats }) {
  const { t } = useTranslation("library");
  const [order, setOrder] = useState<CostOrder>("cheap");
  const [page, setPage] = useState(0);
  const costOrders = [
    { value: "cheap", label: t("pc.cheap"), short: t("pc.cheapShort") },
    { value: "expensive", label: t("pc.expensive"), short: t("pc.expensiveShort") },
  ] as const satisfies readonly SegmentedOption<CostOrder>[];
  const all = order === "cheap" ? purchases.costPerHour : purchases.costPerHour.toReversed();
  const pages = Math.ceil(all.length / COST_PAGE);
  const first = page * COST_PAGE;
  const shown = all.slice(first, first + COST_PAGE);

  return (
    <DialogContent className="sm:max-w-[640px]">
      <DialogHeader>
        <DialogTitle>{t("pc.costDialogTitle")}</DialogTitle>
        <DialogDescription>
          {t("pc.costDialogDesc", {
            games: t("pc.gamesWithPrice", { count: all.length, n: all.length }),
            time: formatMinutes(MIN_MINUTES_FOR_COST),
            avgPart:
              purchases.averageCentsPerHour !== null
                ? t("pc.avgPart", {
                    avg: formatBrl(purchases.averageCentsPerHour, currentLocale()),
                  })
                : "",
          })}
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <SegmentedToggle
          legend={t("pc.order")}
          options={costOrders}
          value={order}
          onChange={(value) => {
            setOrder(value);
            setPage(0);
          }}
          className="mb-1"
        />
        {/* Em cima da lista, para não precisar rolar até o fim para trocar de página. */}
        {pages > 1 && (
          <nav aria-label={t("pc.pages")} className="flex items-center">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
            >
              {t("pc.prev")}
            </Button>
            <span className="px-1 text-xs text-muted-foreground tabular-nums" aria-live="polite">
              {t("pc.range", { from: first + 1, to: first + shown.length, total: all.length })}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page === pages - 1}
              onClick={() => setPage((p) => p + 1)}
            >
              {t("pc.next")}
            </Button>
          </nav>
        )}
      </div>

      {/* A mesma escala em todas as páginas: a barra cheia é o mais caro por hora. */}
      <CostList games={shown} max={maxCost(all)} start={first + 1} />
    </DialogContent>
  );
}

/** Comprados e ainda nunca jogados: a pilha da vergonha. */
function Unplayed({ purchases }: { purchases: PurchaseStats }) {
  const { t } = useTranslation("library");
  return (
    <div className="space-y-2 border-t-(length:--rule) border-muted pt-3">
      <p className="text-xs text-muted-foreground">
        {t("pc.unplayed", {
          count: purchases.unplayed.length,
          n: purchases.unplayed.length,
          price:
            purchases.unplayedCents > 0
              ? t("pc.unplayedPrice", {
                  price: formatBrl(purchases.unplayedCents, currentLocale()),
                })
              : "",
        })}
      </p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {purchases.unplayed.map((game) => (
          <li key={game.gameId}>
            <Link
              to="/game/$igdbId"
              params={{ igdbId: game.igdbId }}
              className="underline decoration-dotted underline-offset-4 hover:text-primary"
            >
              {game.name}
            </Link>
            {game.acquiredOn && (
              <span className="text-xs text-muted-foreground">
                {t("pc.since", { date: formatDate(game.acquiredOn) })}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

type MonthRow = PurchaseMonth & { label: string; title: string };

function MonthsTooltip({ row }: { row: MonthRow }) {
  const { t } = useTranslation("library");
  return (
    <div className="m-0.5 space-y-1 bg-card px-2 py-1.5 pixel-frame-thin">
      <p className="text-xs text-muted-foreground">{row.title}</p>
      {SERIES.map((series) => (
        <p key={series.key} className="flex items-center gap-1.5 text-sm tabular-nums">
          <span aria-hidden className="size-2.5" style={{ background: series.color }} />
          {t("pc.seriesValue", { label: t(`pc.${series.key}`), n: row[series.key] })}
        </p>
      ))}
      {row.spentCents > 0 && (
        <p className="text-xs text-muted-foreground tabular-nums">
          {formatBrl(row.spentCents, currentLocale())}
        </p>
      )}
    </div>
  );
}

function MonthsChart({ months }: { months: PurchaseMonth[] }) {
  const { t } = useTranslation("library");
  const rows: MonthRow[] = months.map((m) => ({
    ...m,
    label: monthShortText(m.month),
    title: monthLongText(m.month),
  }));
  const max = Math.max(1, ...months.flatMap((m) => [m.bought, m.finished]));
  const step = max <= 4 ? 1 : max <= 8 ? 2 : 5;
  const ticks = Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);

  return (
    <>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {SERIES.map((series) => (
          <li key={series.key} className="flex items-center gap-1.5">
            <span aria-hidden className="size-3" style={{ background: series.color }} />
            {t(`pc.${series.key}`)}
          </li>
        ))}
      </ul>
      <BarGrid
        className="h-44"
        groups={rows.map((row) => ({
          key: row.month,
          label: row.label,
          item: row,
          bars: SERIES.map((series) => ({ value: row[series.key], color: series.color })),
        }))}
        ticks={ticks}
        formatTick={String}
        maxBarWidth={12}
        renderTooltip={(row) => <MonthsTooltip row={row} />}
      />
      {/* sr-only numa div: em <table> a altura de 1px e o overflow não valem. */}
      <div className="sr-only">
        <table>
          <caption>{t("pc.caption")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("pc.month")}</th>
              <th scope="col">{t("pc.bought")}</th>
              <th scope="col">{t("pc.finished")}</th>
              <th scope="col">{t("pc.spent")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.month}>
                <th scope="row">{row.title}</th>
                <td>{row.bought}</td>
                <td>{row.finished}</td>
                <td>{formatBrl(row.spentCents, currentLocale())}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
