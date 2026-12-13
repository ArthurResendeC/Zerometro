import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  MAX_ACTIVE_THEMES,
  THEME_CREATE_FEE,
  THEME_CREATOR_SHARE,
  THEME_PRICE,
} from "@shared/economy";
import { contrastProblems, MIN_TEXT_CONTRAST } from "@shared/theme-contrast";
import type { SoundPack } from "@shared/sounds";
import { renderThemeCss } from "@shared/theme-css";
import type { ThemeEditor as ThemeEditorData } from "@shared/theme-data";
import { deriveColors, type SeedName, seedLabels, seedNames, seedsOf } from "@shared/theme-derive";
import { OFFICIAL_PRICE_MAX, THEME_DESCRIPTION_MAX, THEME_NAME_MAX } from "@shared/theme-schema";
import { colorGroupLabels, colorGroups, colorTokenInfo } from "@shared/theme-tokens";
import { CoinIcon } from "@/components/icons";
import { SegmentedToggle } from "@/components/segmented-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatCount } from "@/lib/format";
import { settingsQuery, useUpdateSettings } from "@/features/settings/queries";
import { shopQuery } from "@/features/shop/queries";
import { themesQuery } from "@/features/theme/queries";
import { useTheme } from "@/lib/theme";
import { ColorInput } from "./color-input";
import { ConfirmButton } from "./confirm-button";
import { SoundsEditor } from "./sounds-editor";
import { useCreateTheme, useDeleteDraft, useSaveTheme, useThemeAction } from "./queries";
import { themeStatusLabels } from "./status";

// Editor de temas, o mesmo para três casos: um tema novo (a partir das cores de um oficial), um
// derivado (do criador, ou de qualquer perfil para o admin) e um oficial (só o admin). As cores
// mudam a tela inteira ao vivo (uma prévia com o CSS do rascunho) até sair do editor.

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/** Id do tema novo na prévia (ainda não existe no servidor). */
const DRAFT_ID = "rascunho";

type Tab = "seeds" | "advanced";

export interface ThemeEditorProps {
  editor: ThemeEditorData;
  /** "new": `editor` é o modelo da base; nada existe ainda. */
  mode: "new" | "edit";
  admin: boolean;
  /** Tema novo da casa (o admin, sem taxa). */
  house?: boolean;
}

/**
 * O formulário recomeça do que o servidor devolveu sempre que o tema salvo muda (salvar,
 * restaurar, publicar): a chave inclui a versão das cores e os textos.
 */
export function ThemeEditor(props: ThemeEditorProps) {
  const { theme, status } = props.editor;
  const key = [
    theme.id,
    theme.version,
    theme.soundsVersion,
    theme.name,
    theme.description,
    theme.listPrice,
    status,
  ]
    .concat(theme.season ?? [])
    .join("|");
  return <ThemeEditorForm key={key} {...props} />;
}

function ThemeEditorForm({ editor, mode, admin, house = false }: ThemeEditorProps) {
  const { theme } = editor;
  const isNew = mode === "new";
  const official = !isNew && theme.kind === "official";
  const userTheme = isNew ? !house : theme.kind === "user";
  const editable = isNew || (official ? admin : admin || (theme.mine && editor.status === "draft"));

  const base = useMemo(
    () => Object.fromEntries(editor.colors.map((c) => [c.token, c.defaultValue ?? c.value])),
    [editor],
  );
  const initialColors = useMemo(
    () => Object.fromEntries(editor.colors.map((c) => [c.token, c.value])),
    [editor],
  );
  const [colors, setColors] = useState(initialColors);
  const [seeds, setSeeds] = useState(() => seedsOf(initialColors));
  const [tab, setTab] = useState<Tab>("seeds");
  const [name, setName] = useState(isNew ? "" : theme.name);
  const [description, setDescription] = useState(isNew ? "" : theme.description);
  const initialPrice = isNew ? (house ? "" : "100") : String(theme.listPrice ?? "");
  const [price, setPrice] = useState(initialPrice);
  const [season, setSeason] = useState<number[] | null>(theme.season ? [...theme.season] : null);
  const [live, setLive] = useState(true);
  const [sounds, setSounds] = useState<SoundPack | null>(editor.sounds);
  const { data: catalog } = useQuery(themesQuery());
  const baseName = catalog?.find((t) => t.id === theme.baseId)?.name ?? theme.baseId;

  // Prévia ao vivo: o app inteiro com as cores do rascunho, até sair do editor.
  const { startPreview, endPreview } = useTheme();
  const previewId = isNew ? DRAFT_ID : theme.id;
  useEffect(() => {
    if (!live) {
      endPreview();
      return;
    }
    let css: string;
    try {
      css = renderThemeCss(previewId, theme.mode, colors);
    } catch {
      return;
    }
    startPreview(
      {
        id: previewId,
        baseId: theme.baseId,
        name: name || theme.name,
        mode: theme.mode,
        fontsHref: theme.fontsHref,
        themeColor: colors["--background"] ?? theme.themeColor,
        version: "rascunho",
        soundPack: theme.soundPack,
        soundsVersion: theme.soundsVersion,
      },
      css,
    );
  }, [live, colors, previewId, theme, name, startPreview, endPreview]);
  useEffect(() => () => endPreview(), [endPreview]);

  const problems = useMemo(
    () => contrastProblems(colors, editor.contrastExempt),
    [colors, editor.contrastExempt],
  );

  const priceNumber = price.trim() === "" ? null : Number(price);
  const priceProblem = priceError(priceNumber, userTheme);
  const nameProblem = name.trim().length < 2 ? "Dê um nome ao tema" : null;
  const dirty =
    isNew ||
    name !== theme.name ||
    description !== theme.description ||
    price !== initialPrice ||
    JSON.stringify(season) !== JSON.stringify(theme.season) ||
    Object.entries(colors).some(([token, value]) => initialColors[token] !== value) ||
    JSON.stringify(sounds) !== JSON.stringify(editor.sounds);
  const blocked = problems.length > 0 || priceProblem !== null || nameProblem !== null;

  const setSeed = (seed: SeedName, value: string) => {
    const next = { ...seeds, [seed]: value };
    setSeeds(next);
    setColors(deriveColors(base, changedSeeds(next, seedsOf(base))));
  };
  const setColor = (token: string, value: string) => {
    setColors((current) => ({ ...current, [token]: value }));
  };

  return (
    <div className="flex flex-col gap-6">
      <Card className="gap-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <Label className="mr-auto">Nome e loja</Label>
          {!isNew && (
            <span className="text-sm text-muted-foreground">
              {official ? "Tema oficial" : themeStatusLabels[editor.status]}
            </span>
          )}
        </div>
        <Field label="Nome" hint={`Até ${THEME_NAME_MAX} letras, único no grupo.`}>
          <Input
            value={name}
            maxLength={THEME_NAME_MAX}
            disabled={!editable}
            aria-invalid={nameProblem !== null && name !== ""}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Caderno de Outono"
          />
        </Field>
        <Field label="Descrição" hint={`${description.length}/${THEME_DESCRIPTION_MAX}`}>
          <Textarea
            value={description}
            maxLength={THEME_DESCRIPTION_MAX}
            disabled={!editable}
            rows={2}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Uma frase sobre o clima do tema"
          />
        </Field>
        <Field
          label="Preço"
          hint={
            userTheme
              ? `De ${THEME_PRICE.min} a ${THEME_PRICE.max} moedas. Cada venda rende ${Math.round(THEME_CREATOR_SHARE * 100)}% para você.`
              : "Em branco: não está à venda."
          }
        >
          <div className="flex items-center gap-2">
            <Input
              type="number"
              inputMode="numeric"
              min={userTheme ? THEME_PRICE.min : 0}
              max={userTheme ? THEME_PRICE.max : OFFICIAL_PRICE_MAX}
              value={price}
              disabled={!editable}
              aria-invalid={priceProblem !== null}
              onChange={(e) => setPrice(e.target.value)}
              className="w-32"
            />
            <CoinIcon className="size-5 text-coin" />
          </div>
          {priceProblem && <p className="text-sm text-destructive">{priceProblem}</p>}
        </Field>
        {official && <SeasonField value={season} onChange={setSeason} disabled={!editable} />}
      </Card>

      <Card className="gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Label className="mr-auto">Cores</Label>
          <div className="flex items-center gap-2 text-sm">
            <Switch id="theme-live-preview" checked={live} onCheckedChange={setLive} />
            <label htmlFor="theme-live-preview">Ver no app enquanto edito</label>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          A forma, as fontes e os efeitos são os de {baseName}; aqui mudam as cores.
          {editable && " As mudanças valem na tela na hora; para guardar, salve."}
        </p>
        {editable && (
          <SegmentedToggle
            legend="Modo de edição"
            options={[
              { value: "seeds", label: "Fácil: 5 cores" },
              { value: "advanced", label: "Todas as cores" },
            ]}
            value={tab}
            onChange={setTab}
            className="self-start"
          />
        )}
        {tab === "seeds" && editable ? (
          <div className="grid gap-3">
            <p className="text-sm text-muted-foreground">
              O resto das cores acompanha estas, mantendo as relações da base. Mexer aqui refaz as
              cores avulsas que você mudou em "Todas as cores".
            </p>
            {seedNames.map((seed) => (
              <ColorInput
                key={seed}
                label={seedLabels[seed]}
                value={seeds[seed]}
                onChange={(value) => setSeed(seed, value)}
              />
            ))}
          </div>
        ) : (
          <AdvancedColors
            editor={editor}
            colors={colors}
            base={base}
            editable={editable}
            onChange={setColor}
          />
        )}
        {problems.length > 0 && (
          <div className="space-y-1 text-sm" role="alert">
            <p className="text-destructive">
              Texto difícil de ler (mínimo {MIN_TEXT_CONTRAST}:1). Ajuste antes de salvar:
            </p>
            <ul className="list-inside list-disc text-muted-foreground">
              {problems.slice(0, 6).map((p) => (
                <li key={p.pair}>
                  {pairLabel(p.pair)}: {p.ratio}:1
                </li>
              ))}
              {problems.length > 6 && <li>e mais {problems.length - 6}</li>}
            </ul>
          </div>
        )}
      </Card>

      {!official && (
        <Card className="gap-4">
          <Label>Sons</Label>
          <SoundsEditor
            sounds={sounds}
            basePack={theme.soundPack}
            editable={editable}
            onChange={setSounds}
          />
        </Card>
      )}

      <Actions
        editor={editor}
        isNew={isNew}
        house={house}
        admin={admin}
        editable={editable}
        dirty={dirty}
        blocked={blocked}
        payload={{
          name: name.trim(),
          description: description.trim(),
          price: priceNumber,
          season,
          colors,
          sounds,
        }}
      />
    </div>
  );
}

/** Só as sementes que mudaram em relação à base (as outras seguem a base). */
function changedSeeds(
  seeds: Record<SeedName, string>,
  base: Record<SeedName, string>,
): Partial<Record<SeedName, string>> {
  return Object.fromEntries(
    seedNames.filter((s) => seeds[s] !== base[s]).map((s) => [s, seeds[s]]),
  );
}

function priceError(price: number | null, userTheme: boolean): string | null {
  if (price === null) return null;
  if (!Number.isInteger(price) || price < 0) return "Use um número inteiro de moedas";
  if (userTheme && (price < THEME_PRICE.min || price > THEME_PRICE.max)) {
    return `O preço vai de ${THEME_PRICE.min} a ${THEME_PRICE.max} moedas`;
  }
  if (price > OFFICIAL_PRICE_MAX) return `Até ${formatCount(OFFICIAL_PRICE_MAX)} moedas`;
  return null;
}

/** "texto apagado / fundo" a partir de "muted-foreground / background". */
function pairLabel(pair: string): string {
  return pair
    .split(" / ")
    .map((token) => colorTokenInfo[`--${token}`]?.label.toLowerCase() ?? token)
    .join(" sobre ");
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline gap-2">
        <span className="text-sm">{label}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function SeasonField({
  value,
  onChange,
  disabled,
}: {
  value: number[] | null;
  onChange: (months: number[] | null) => void;
  disabled: boolean;
}) {
  const toggle = (month: number) => {
    const current = value ?? [];
    const next = current.includes(month)
      ? current.filter((m) => m !== month)
      : [...current, month].toSorted((a, b) => a - b);
    onChange(next.length === 0 ? null : next);
  };
  return (
    <Field label="Temporada" hint="Meses em que fica à venda; nenhum marcado = o ano todo.">
      <div className="flex flex-wrap gap-1">
        {MONTHS.map((label, i) => (
          <Button
            key={label}
            type="button"
            size="sm"
            variant={value?.includes(i + 1) ? "default" : "outline"}
            aria-pressed={value?.includes(i + 1) ?? false}
            disabled={disabled}
            onClick={() => toggle(i + 1)}
          >
            {label}
          </Button>
        ))}
      </div>
    </Field>
  );
}

function AdvancedColors({
  editor,
  colors,
  base,
  editable,
  onChange,
}: {
  editor: ThemeEditorData;
  colors: Record<string, string>;
  base: Record<string, string>;
  editable: boolean;
  onChange: (token: string, value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      {colorGroups.map((group) => {
        const fields = editor.colors.filter((c) => c.group === group);
        if (fields.length === 0) return null;
        return (
          <fieldset key={group} className="grid gap-3">
            <legend className="mb-2 display-xs text-muted-foreground">
              {colorGroupLabels[group]}
            </legend>
            {fields.map((field) => {
              const value = colors[field.token] ?? field.value;
              const original = base[field.token];
              const changed = original !== undefined && value !== original;
              return (
                <ColorInput
                  key={field.token}
                  label={field.label}
                  value={value}
                  disabled={!editable}
                  onChange={(hex) => onChange(field.token, hex)}
                  hint={
                    <>
                      {changed && editable && (
                        <button
                          type="button"
                          className="underline"
                          onClick={() => onChange(field.token, original)}
                        >
                          voltar a {original}
                        </button>
                      )}
                      {field.defaultChanged && (
                        <span className="ml-2 text-destructive">
                          o padrão do repo mudou para {field.defaultValue}
                        </span>
                      )}
                    </>
                  }
                />
              );
            })}
          </fieldset>
        );
      })}
    </div>
  );
}

interface Payload {
  name: string;
  description: string;
  price: number | null;
  season: number[] | null;
  colors: Record<string, string>;
  sounds: SoundPack | null;
}

function Actions({
  editor,
  isNew,
  house,
  admin,
  editable,
  dirty,
  blocked,
  payload,
}: {
  editor: ThemeEditorData;
  isNew: boolean;
  house: boolean;
  admin: boolean;
  editable: boolean;
  dirty: boolean;
  blocked: boolean;
  payload: Payload;
}) {
  const { theme, status } = editor;
  const navigate = useNavigate();
  const { data: shop } = useQuery(shopQuery());
  const { data: settings } = useQuery(settingsQuery());
  const balance = shop?.balance ?? 0;
  const create = useCreateTheme();
  const save = useSaveTheme(theme.id, admin);
  const action = useThemeAction(theme.id, admin);
  const remove = useDeleteDraft(theme.id, admin);
  const use = useUpdateSettings();
  const busy = create.isPending || save.isPending || action.isPending || remove.isPending;
  const official = theme.kind === "official";

  if (isNew) {
    const missing = house ? 0 : THEME_CREATE_FEE - balance;
    const submit = () =>
      create.mutate(
        {
          house,
          baseId: theme.id,
          name: payload.name,
          description: payload.description,
          price: payload.price,
          colors: payload.colors,
          sounds: payload.sounds,
        },
        {
          onSuccess: (created) =>
            void navigate({ to: "/themes/$id", params: { id: created.theme.id } }),
        },
      );
    return (
      <Card className="gap-3">
        <p className="text-sm text-muted-foreground">
          {house
            ? "Tema da casa: sem taxa e sem criador; as vendas não repassam moedas."
            : `Criar custa ${THEME_CREATE_FEE} moedas (você tem ${formatCount(balance)}). O tema nasce em rascunho: já dá para usar, e você ainda pode mudar até pôr à venda. Cada perfil tem até ${MAX_ACTIVE_THEMES} temas em rascunho ou à venda.`}
        </p>
        <div className="flex flex-wrap gap-2">
          {missing > 0 ? (
            <Button variant="secondary" disabled>
              Faltam {formatCount(missing)} <CoinIcon />
            </Button>
          ) : house ? (
            <Button disabled={busy || blocked} onClick={submit}>
              Criar tema da casa
            </Button>
          ) : (
            <ConfirmButton
              disabled={busy || blocked}
              title={`Criar ${payload.name || "o tema"}?`}
              description={`Custa ${THEME_CREATE_FEE} moedas, que não voltam. Você fica com ${formatCount(balance - THEME_CREATE_FEE)}.`}
              confirm="Criar"
              onConfirm={submit}
            >
              Criar tema · {THEME_CREATE_FEE} <CoinIcon />
            </ConfirmButton>
          )}
        </div>
      </Card>
    );
  }

  const saveButton = editable && (
    <Button
      disabled={busy || blocked || !dirty}
      onClick={() =>
        save.mutate(
          official
            ? {
                official: true,
                patch: {
                  name: payload.name,
                  description: payload.description,
                  price: payload.price,
                  season: payload.season,
                  colors: payload.colors,
                },
              }
            : {
                official: false,
                patch: {
                  name: payload.name,
                  description: payload.description,
                  price: payload.price,
                  colors: payload.colors,
                  sounds: payload.sounds,
                },
              },
        )
      }
    >
      {save.isPending ? "Salvando…" : "Salvar"}
    </Button>
  );

  const mine = theme.mine;
  const canUse = theme.owned && settings?.themeId !== theme.id;
  const variantMissing = THEME_CREATE_FEE - balance;

  return (
    <Card className="gap-3">
      {!official && status === "published" && !admin && (
        <p className="text-sm text-muted-foreground">
          À venda: o tema não muda mais. Para mudar, crie uma variante (um tema novo, vendido à
          parte; quem comprou este fica com ele).
        </p>
      )}
      {!official && status !== "draft" && admin && (
        <p className="text-sm text-muted-foreground">
          Mudar um tema {status === "published" ? "à venda" : "publicado"} vale para todo mundo que
          já tem.
        </p>
      )}
      {status === "hidden" && !admin && (
        <p className="text-sm text-muted-foreground">
          O admin tirou este tema da loja. Quem comprou continua com ele.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {saveButton}
        {official && admin && (
          <ConfirmButton
            variant="outline"
            disabled={busy}
            title="Voltar ao padrão do repo?"
            description="Desfaz todas as edições deste tema (nome, preço, temporada e cores)."
            confirm="Restaurar"
            onConfirm={() => action.mutate("reset")}
          >
            Restaurar padrão
          </ConfirmButton>
        )}
        {!official && (status === "draft" || status === "unpublished") && (mine || admin) && (
          <ConfirmButton
            variant={dirty ? "outline" : "default"}
            disabled={busy || dirty || payload.price === null}
            title={`Pôr ${theme.name} à venda?`}
            description={
              theme.kind === "user"
                ? "Depois de publicado, o tema não muda mais: para mudar, só criando uma variante (com nova taxa)."
                : "O tema entra na loja do grupo."
            }
            confirm="Publicar"
            onConfirm={() => action.mutate("publish")}
          >
            {dirty ? "Salve antes de publicar" : "Pôr à venda"}
          </ConfirmButton>
        )}
        {!official && status === "published" && (mine || admin) && (
          <Button variant="outline" disabled={busy} onClick={() => action.mutate("unpublish")}>
            Tirar da loja
          </Button>
        )}
        {mine && !admin && status !== "draft" && status !== "hidden" && (
          <ConfirmButton
            variant="outline"
            disabled={busy || variantMissing > 0}
            title="Criar uma variante?"
            description={`Copia este tema num rascunho novo para você mudar. Custa ${THEME_CREATE_FEE} moedas; você fica com ${formatCount(balance - THEME_CREATE_FEE)}.`}
            confirm="Criar variante"
            onConfirm={() =>
              action.mutate("variant", {
                onSuccess: (created) =>
                  void navigate({ to: "/themes/$id", params: { id: created.theme.id } }),
              })
            }
          >
            {variantMissing > 0
              ? `Variante: faltam ${formatCount(variantMissing)}`
              : `Criar variante · ${THEME_CREATE_FEE}`}{" "}
            <CoinIcon />
          </ConfirmButton>
        )}
        {!official && admin && status !== "draft" && (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => action.mutate(status === "hidden" ? "unhide" : "hide")}
          >
            {status === "hidden" ? "Mostrar de novo" : "Ocultar da loja"}
          </Button>
        )}
        {canUse && (
          <Button
            variant="outline"
            disabled={busy || use.isPending}
            onClick={() => use.mutate({ themeId: theme.id })}
          >
            Usar este tema
          </Button>
        )}
        {!official && status === "draft" && (mine || admin) && (
          <ConfirmButton
            variant="ghost"
            disabled={busy}
            title={`Excluir ${theme.name}?`}
            description="O rascunho some e a taxa de criação não volta."
            confirm="Excluir"
            onConfirm={() =>
              remove.mutate(undefined, {
                onSuccess: () => void navigate({ to: "/shop" }),
              })
            }
          >
            Excluir rascunho
          </ConfirmButton>
        )}
      </div>
    </Card>
  );
}
