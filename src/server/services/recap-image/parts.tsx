import type { CSSProperties, ReactNode } from "react";
import type { Recap } from "../../../shared/recap";
import { comparison } from "../../../shared/recap-text";
import type { RecapLook } from "./look";

// Peças das imagens do recap (a geral e a de cada slide), no visual do tema do usuário (`look`,
// passado de peça em peça: o Satori não tem contexto do React). Lembrete do Satori: só flexbox, e
// toda div com mais de um filho precisa de display: flex.

export type Covers = Map<string, string | null>;
export interface LayoutProps {
  recap: Recap;
  covers: Covers;
  look: RecapLook;
}

/** px da imagem por px da web (a moldura de 450px da web vira 1080). */
export const IMAGE_SCALE = 1080 / 450;

export const flex = (style: CSSProperties = {}): CSSProperties => ({ display: "flex", ...style });

/** Fonte de display (títulos, números, rótulos); `size` medido no Cartucho. */
export const pixel = (look: RecapLook, size: number, color: string = look.c.fg): CSSProperties => ({
  fontFamily: look.display.family,
  fontWeight: look.display.weight,
  fontSize: size * look.displayScale,
  lineHeight: 1.25,
  color,
});
/** Fonte do corpo; `size` medido no Cartucho. */
export const text = (look: RecapLook, size: number, color: string = look.c.fg): CSSProperties => ({
  fontFamily: look.body.family,
  fontWeight: look.body.weight,
  fontSize: size * look.textScale,
  lineHeight: 1.05,
  color,
});
export const ellipsis: CSSProperties = {
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
};

/** Cantos do tema, em px da imagem (até `max`, para não virar pílula em peça pequena). */
export const radius = (look: RecapLook, max = Infinity) =>
  Math.min(Math.round(look.radius * IMAGE_SCALE), max);
/** Linha das bordas de cards e capas: 4px no degrau do Cartucho, mais fina nos temas de anel. */
export const line = (look: RecapLook) => Math.max(2, Math.min(4, look.frame * 2));

export function Root({
  look,
  children,
  style,
}: {
  look: RecapLook;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div
      style={flex({
        width: "100%",
        height: "100%",
        // Sem isso, borda e padding somam à largura e o conteúdo sai da imagem.
        boxSizing: "border-box",
        flexDirection: "column",
        backgroundColor: look.c.bg,
        // A moldura do tema: grossa no degrau do Cartucho, mais fina nos de anel.
        border: `${look.frame * 3}px solid ${look.c.border}`,
        ...style,
      })}
    >
      {children}
    </div>
  );
}

export function Logo({ look, size }: { look: RecapLook; size: number }) {
  return (
    <div style={flex({ alignItems: "center", justifyContent: "space-between", width: "100%" })}>
      <div style={flex(pixel(look, size))}>
        Zer<span style={{ color: look.c.primary }}>ô</span>metro
      </div>
      <div
        style={flex({
          ...pixel(look, size * 0.6, look.c.primary),
          border: `${line(look)}px solid ${look.c.primary}`,
          borderRadius: radius(look, size * 0.5),
          padding: `${size * 0.3}px ${size * 0.45}px`,
        })}
      >
        RECAP
      </div>
    </div>
  );
}

export function Label({
  look,
  children,
  size,
  style,
}: {
  look: RecapLook;
  children: ReactNode;
  size: number;
  style?: CSSProperties;
}) {
  return (
    <div
      style={flex({
        ...pixel(look, size, look.c.muted),
        textTransform: "uppercase",
        letterSpacing: 1,
        ...style,
      })}
    >
      {children}
    </div>
  );
}

/** "46h 5min": horas grandes, minutos menores. */
export function BigTime({
  look,
  minutes,
  size,
}: {
  look: RecapLook;
  minutes: number;
  size: number;
}) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return (
    <div style={flex({ alignItems: "baseline" })}>
      {h > 0 && <span style={pixel(look, size, look.c.primary)}>{h}h</span>}
      {(m > 0 || h === 0) && (
        <span
          style={{
            ...pixel(look, h > 0 ? size * 0.45 : size, look.c.primary),
            marginLeft: h > 0 ? size * 0.2 : 0,
          }}
        >
          {m}min
        </span>
      )}
    </div>
  );
}

export function Trend({ look, recap, size }: { look: RecapLook; recap: Recap; size: number }) {
  const { trend, text: label } = comparison(
    recap.period,
    recap.totalMinutes,
    recap.previousMinutes,
    look.locale,
  );
  const { c } = look;
  const color = trend === "up" ? c.up : trend === "down" ? c.down : c.muted;
  const s = size * 0.5;
  return (
    <div style={flex({ alignItems: "center", ...text(look, size) })}>
      <svg width={s} height={s} viewBox="0 0 24 24" style={{ marginRight: size * 0.3 }}>
        {trend === "up" && <polygon points="0,22 12,2 24,22" fill={color} />}
        {trend === "down" && <polygon points="0,2 24,2 12,22" fill={color} />}
        {trend === "same" && <rect x="2" y="8" width="20" height="8" fill={color} />}
      </svg>
      {label}
      {recap.inProgress && (
        <span style={{ color: c.muted, marginLeft: size * 0.3 }}>(parcial)</span>
      )}
    </div>
  );
}

export function DailyBars({
  look,
  recap,
  height,
  gap,
}: {
  look: RecapLook;
  recap: Recap;
  height: number;
  gap: number;
}) {
  const max = Math.max(...recap.daily.map((d) => d.minutes), 1);
  const { c } = look;
  return (
    <div style={flex({ alignItems: "flex-end", height, width: "100%" })}>
      {recap.daily.map((day, i) => (
        <div
          key={day.date}
          style={{
            flexGrow: 1,
            flexBasis: 0,
            marginLeft: i === 0 ? 0 : gap,
            height: day.minutes > 0 ? Math.max(6, (day.minutes / max) * height) : 6,
            backgroundColor:
              day.minutes > 0 ? c.primary : day.date > recap.today ? c.card : c.track,
          }}
        />
      ))}
    </div>
  );
}

export function Cover({
  look,
  covers,
  imageId,
  name,
  width,
}: {
  look: RecapLook;
  covers: Covers;
  imageId: string | null;
  name: string;
  width: number;
}) {
  const height = Math.round((width * 4) / 3);
  const src = imageId ? covers.get(imageId) : null;
  const frame: CSSProperties = {
    width,
    height,
    border: `${line(look)}px solid ${look.c.fg}`,
    borderRadius: radius(look, width / 8),
    flexShrink: 0,
  };
  if (src)
    return (
      <img
        alt={name}
        src={src}
        width={width}
        height={height}
        style={{ ...frame, objectFit: "cover" }}
      />
    );
  return (
    <div
      style={flex({
        ...frame,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: look.c.track,
      })}
    >
      <span style={pixel(look, Math.max(12, width / 5), look.c.muted)}>{initials(name)}</span>
    </div>
  );
}

function initials(name: string): string {
  const [first = "?", second] = name.match(/[\p{L}\p{N}]+/gu) ?? [];
  return (second ? first.charAt(0) + second.charAt(0) : first.slice(0, 2)).toUpperCase();
}
