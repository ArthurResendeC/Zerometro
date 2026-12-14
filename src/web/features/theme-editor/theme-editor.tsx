import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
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
import { deriveColors, type SeedName, seedLabel, seedNames, seedsOf } from "@shared/theme-derive";
import { OFFICIAL_PRICE_MAX, THEME_DESCRIPTION_MAX, THEME_NAME_MAX } from "@shared/theme-schema";
import {
  colorGroupLabel,
  colorGroups,
  colorTokenInfo,
  colorTokenLabel,
} from "@shared/theme-tokens";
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
import { currentLocale } from "@/lib/i18n";

// Editor de temas, o mesmo para três casos: um tema novo (a partir das cores de um oficial), um
// derivado (do criador, ou de qualquer perfil para o admin) e um oficial (só o admin). As cores
// mudam a tela inteira ao vivo (uma prévia com o CSS do rascunho) até sair do editor.

/** Os meses da temporada, de janeiro a dezembro (chaves fixas, para o tipo de `t`). */
const MONTH_KEYS = [
  "te.m.jan",
  "te.m.feb",
  "te.m.mar",
  "te.m.apr",
  "te.m.may",
  "te.m.jun",
  "te.m.jul",
  "te.m.aug",
  "te.m.sep",
  "te.m.oct",
  "te.m.nov",
  "te.m.dec",
] as const;
type ThemeT = TFunction<"library">;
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
  const { t } = useTranslation("library");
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
  const baseName = catalog?.find((c) => c.id === theme.baseId)?.name ?? theme.baseId;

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
  const priceProblem = priceError(priceNumber, userTheme, t);
  const nameProblem = name.trim().length < 2 ? t("te.nameMissing") : null;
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
          <Label className="mr-auto">{t("te.nameShop")}</Label>
          {!isNew && (
            <span className="text-sm text-muted-foreground">
              {official ? t("te.official") : t(`te.status.${editor.status}`)}
            </span>
          )}
        </div>
        <Field label={t("te.name")} hint={t("te.nameHint", { max: THEME_NAME_MAX })}>
          <Input
            value={name}
            maxLength={THEME_NAME_MAX}
            disabled={!editable}
            aria-invalid={nameProblem !== null && name !== ""}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("te.namePlaceholder")}
          />
        </Field>
        <Field label={t("te.description")} hint={`${description.length}/${THEME_DESCRIPTION_MAX}`}>
          <Textarea
            value={description}
            maxLength={THEME_DESCRIPTION_MAX}
            disabled={!editable}
            rows={2}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("te.descriptionPlaceholder")}
          />
        </Field>
        <Field
          label={t("te.price")}
          hint={
            userTheme
              ? t("te.priceUser", {
                  min: THEME_PRICE.min,
                  max: THEME_PRICE.max,
                  share: Math.round(THEME_CREATOR_SHARE * 100),
                })
              : t("te.priceOff")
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
        {official && <SeasonField value={season} onChange={setSeason} disabled={!editable} t={t} />}
      </Card>

      <Card className="gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Label className="mr-auto">{t("te.colors")}</Label>
          <div className="flex items-center gap-2 text-sm">
            <Switch id="theme-live-preview" checked={live} onCheckedChange={setLive} />
            <label htmlFor="theme-live-preview">{t("te.livePreview")}</label>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          {t("te.baseNote", { base: baseName })}
          {editable && t("te.liveNote")}
        </p>
        {editable && (
          <SegmentedToggle
            legend={t("te.editMode")}
            options={[
              { value: "seeds", label: t("te.easy") },
              { value: "advanced", label: t("te.allColors") },
            ]}
            value={tab}
            onChange={setTab}
            className="self-start"
          />
        )}
        {tab === "seeds" && editable ? (
          <div className="grid gap-3">
            <p className="text-sm text-muted-foreground">{t("te.seedsNote")}</p>
            {seedNames.map((seed) => (
              <ColorInput
                key={seed}
                label={seedLabel(seed, currentLocale())}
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
            t={t}
          />
        )}
        {problems.length > 0 && (
          <div className="space-y-1 text-sm" role="alert">
            <p className="text-destructive">{t("te.contrast", { min: MIN_TEXT_CONTRAST })}</p>
            <ul className="list-inside list-disc text-muted-foreground">
              {problems.slice(0, 6).map((p) => (
                <li key={p.pair}>
                  {t("te.contrastItem", { pair: pairLabel(p.pair, t), ratio: p.ratio })}
                </li>
              ))}
              {problems.length > 6 && <li>{t("te.contrastMore", { n: problems.length - 6 })}</li>}
            </ul>
          </div>
        )}
      </Card>

      {!official && (
        <Card className="gap-4">
          <Label>{t("te.sounds")}</Label>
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

function priceError(price: number | null, userTheme: boolean, t: ThemeT): string | null {
  if (price === null) return null;
  if (!Number.isInteger(price) || price < 0) return t("te.priceInt");
  if (userTheme && (price < THEME_PRICE.min || price > THEME_PRICE.max)) {
    return t("te.priceRange", { min: THEME_PRICE.min, max: THEME_PRICE.max });
  }
  if (price > OFFICIAL_PRICE_MAX) return t("te.priceMax", { max: formatCount(OFFICIAL_PRICE_MAX) });
  return null;
}

/** "texto apagado / fundo" a partir de "muted-foreground / background". */
function pairLabel(pair: string, t: ThemeT): string {
  return pair
    .split(" / ")
    .map((token) =>
      colorTokenInfo[`--${token}`]
        ? colorTokenLabel(`--${token}`, currentLocale()).toLowerCase()
        : token,
    )
    .join(` ${t("te.on")} `);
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
  t,
}: {
  value: number[] | null;
  onChange: (months: number[] | null) => void;
  disabled: boolean;
  t: ThemeT;
}) {
  const toggle = (month: number) => {
    const current = value ?? [];
    const next = current.includes(month)
      ? current.filter((m) => m !== month)
      : [...current, month].toSorted((a, b) => a - b);
    onChange(next.length === 0 ? null : next);
  };
  return (
    <Field label={t("te.season")} hint={t("te.seasonHint")}>
      <div className="flex flex-wrap gap-1">
        {MONTH_KEYS.map((key, i) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={value?.includes(i + 1) ? "default" : "outline"}
            aria-pressed={value?.includes(i + 1) ?? false}
            disabled={disabled}
            onClick={() => toggle(i + 1)}
          >
            {t(key)}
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
  t,
}: {
  editor: ThemeEditorData;
  colors: Record<string, string>;
  base: Record<string, string>;
  editable: boolean;
  onChange: (token: string, value: string) => void;
  t: ThemeT;
}) {
  return (
    <div className="flex flex-col gap-5">
      {colorGroups.map((group) => {
        const fields = editor.colors.filter((c) => c.group === group);
        if (fields.length === 0) return null;
        return (
          <fieldset key={group} className="grid gap-3">
            <legend className="mb-2 display-xs text-muted-foreground">
              {colorGroupLabel(group, currentLocale())}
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
                          {t("te.revert", { value: original })}
                        </button>
                      )}
                      {field.defaultChanged && (
                        <span className="ml-2 text-destructive">
                          {t("te.repoChanged", { value: field.defaultValue })}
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
  const { t } = useTranslation("library");
  const { t: tc } = useTranslation("common");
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
            ? t("te.houseNote")
            : t("te.createNote", {
                fee: THEME_CREATE_FEE,
                balance: formatCount(balance),
                max: MAX_ACTIVE_THEMES,
              })}
        </p>
        <div className="flex flex-wrap gap-2">
          {missing > 0 ? (
            <Button variant="secondary" disabled>
              {t("te.missing", { n: formatCount(missing) })} <CoinIcon />
            </Button>
          ) : house ? (
            <Button disabled={busy || blocked} onClick={submit}>
              {t("te.createHouse")}
            </Button>
          ) : (
            <ConfirmButton
              disabled={busy || blocked}
              title={t("te.createTitle", { name: payload.name || t("te.theTheme") })}
              description={t("te.createDesc", {
                fee: THEME_CREATE_FEE,
                left: formatCount(balance - THEME_CREATE_FEE),
              })}
              confirm={t("te.create")}
              onConfirm={submit}
            >
              {t("te.createBtn", { fee: THEME_CREATE_FEE })} <CoinIcon />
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
      {save.isPending ? tc("saving") : tc("save")}
    </Button>
  );

  const mine = theme.mine;
  const canUse = theme.owned && settings?.themeId !== theme.id;
  const variantMissing = THEME_CREATE_FEE - balance;

  return (
    <Card className="gap-3">
      {!official && status === "published" && !admin && (
        <p className="text-sm text-muted-foreground">{t("te.noteSale")}</p>
      )}
      {!official && status !== "draft" && admin && (
        <p className="text-sm text-muted-foreground">
          {t("te.noteChange", {
            status: status === "published" ? t("te.statusSale") : t("te.statusPublished"),
          })}
        </p>
      )}
      {status === "hidden" && !admin && (
        <p className="text-sm text-muted-foreground">{t("te.noteHidden")}</p>
      )}
      <div className="flex flex-wrap gap-2">
        {saveButton}
        {official && admin && (
          <ConfirmButton
            variant="outline"
            disabled={busy}
            title={t("te.restoreTitle")}
            description={t("te.restoreDesc")}
            confirm={t("te.restore")}
            onConfirm={() => action.mutate("reset")}
          >
            {t("te.restoreBtn")}
          </ConfirmButton>
        )}
        {!official && (status === "draft" || status === "unpublished") && (mine || admin) && (
          <ConfirmButton
            variant={dirty ? "outline" : "default"}
            disabled={busy || dirty || payload.price === null}
            title={t("te.publishTitle", { name: theme.name })}
            description={theme.kind === "user" ? t("te.publishUser") : t("te.publishOther")}
            confirm={t("te.publish")}
            onConfirm={() => action.mutate("publish")}
          >
            {dirty ? t("te.saveFirst") : t("te.sell")}
          </ConfirmButton>
        )}
        {!official && status === "published" && (mine || admin) && (
          <Button variant="outline" disabled={busy} onClick={() => action.mutate("unpublish")}>
            {t("te.unpublish")}
          </Button>
        )}
        {mine && !admin && status !== "draft" && status !== "hidden" && (
          <ConfirmButton
            variant="outline"
            disabled={busy || variantMissing > 0}
            title={t("te.variantTitle")}
            description={t("te.variantDesc", {
              fee: THEME_CREATE_FEE,
              left: formatCount(balance - THEME_CREATE_FEE),
            })}
            confirm={t("te.variant")}
            onConfirm={() =>
              action.mutate("variant", {
                onSuccess: (created) =>
                  void navigate({ to: "/themes/$id", params: { id: created.theme.id } }),
              })
            }
          >
            {variantMissing > 0
              ? t("te.variantMissing", { n: formatCount(variantMissing) })
              : t("te.variantBtn", { fee: THEME_CREATE_FEE })}{" "}
            <CoinIcon />
          </ConfirmButton>
        )}
        {!official && admin && status !== "draft" && (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => action.mutate(status === "hidden" ? "unhide" : "hide")}
          >
            {status === "hidden" ? t("te.showAgain") : t("te.hide")}
          </Button>
        )}
        {canUse && (
          <Button
            variant="outline"
            disabled={busy || use.isPending}
            onClick={() => use.mutate({ themeId: theme.id })}
          >
            {t("te.useThis")}
          </Button>
        )}
        {!official && status === "draft" && (mine || admin) && (
          <ConfirmButton
            variant="ghost"
            disabled={busy}
            title={t("te.deleteTitle", { name: theme.name })}
            description={t("te.deleteDesc")}
            confirm={t("te.delete")}
            onConfirm={() =>
              remove.mutate(undefined, {
                onSuccess: () => void navigate({ to: "/shop" }),
              })
            }
          >
            {t("te.deleteBtn")}
          </ConfirmButton>
        )}
      </div>
    </Card>
  );
}
