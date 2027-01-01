# Contrato de temas

Plano para o Zerômetro aceitar temas comprados na loja: retrô, modernos e inspirados em jogos icônicos.
O ponto de partida é o `src/web/styles.css` atual, na "Direção A · Cartucho NES".

## Decisões já tomadas (economia)

- Moedas contam **a partir do cadastro** de cada usuário. Os registros começaram agora, então o histórico
  desde o cadastro vale, e ninguém sai muito na frente.
- O que é anterior ao cadastro não rende moeda. Vira **insígnias** (por exemplo, Platinador Veterano para
  quem tem muitos jogos com 100%) e um **bônus simbólico único** para quem organizou a biblioteca antiga
  (conclusões com data, Steam sincronizada).
- O avatar fica para depois. O foco agora são os temas.

## 1. O que é um tema

Um tema é uma **skin** com até 8 camadas. Só a primeira é obrigatória.

| #   | Camada                                   | Onde vive                                               | Obrigatória |
| --- | ---------------------------------------- | ------------------------------------------------------- | ----------- |
| 1   | Cores                                    | CSS: `[data-theme="x"]`                                 | sim         |
| 2   | Tipografia                               | CSS (tokens) e `@fontsource` sob demanda                | não (herda) |
| 3   | Forma (moldura, raio, sombra, bisel)     | CSS (tokens)                                            | não (herda) |
| 4   | Textura (fundo, overlay, cursor de menu) | CSS (tokens)                                            | não         |
| 5   | Movimento (curva, duração, "press")      | CSS (tokens)                                            | não (herda) |
| 6   | Sons                                     | JSON jsfxr com as mesmas chaves de `zerometro-sfx.json` | não (herda) |
| 7   | Microtexto                               | `ThemeCopy` em TS (≈ 15 chaves)                         | não         |
| 8   | Celebração                               | componente React registrado por evento                  | não         |

"Herda" significa que a camada usa o valor do tema base, o Cartucho atual. Um tema de nível **Paleta**
define só a camada 1. Um **Completo** define de 1 a 6. Um **Lendário** define todas.

## 2. O que existe hoje

| Item                                                                                     | Situação                                                                                                                          | Impacto                                                                                                      |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Tokens de cor (`--primary`, `--status-*`, `--heat-*`, `--chart-*`, `--flame*`)           | Bem feitos e usados de forma consistente                                                                                          | Cores já funcionam por tema                                                                                  |
| `<html class="dark">` fixo em `index.html`                                               | O app só roda em modo escuro; o modo claro em `:root` não é usado                                                                 | Precisa virar `data-theme` + `data-mode`                                                                     |
| `sonner.tsx` com `theme="dark"` e `<meta theme-color="#0f0e17">`                         | Fixos                                                                                                                             | Precisam seguir o tema                                                                                       |
| `--radius: 0px`, mas 12 componentes de `ui/` usam `rounded-none`                         | Ignoram o token                                                                                                                   | Trocar por `rounded-md` (que já aponta para `var(--radius)`)                                                 |
| `pixel-frame`, `-thin`, `-ink`, `pixel-drop`, `-bevel`, `-sunken`, `-press`, `-disabled` | Usados em 36, 18, 7, 15, 2, 2, 2 e 2 arquivos                                                                                     | Ótimo: só mudar a implementação, sem tocar nos componentes                                                   |
| Margens de reserva da moldura (`mt-1 ml-1 mr-3 mb-3` no Button, `m-1` no Card)           | Presas a 4px de moldura e 8px de sombra                                                                                           | Virar token (veja 3.3)                                                                                       |
| Escala de texto recalibrada para a VT323 (`text-sm` = 20px)                              | Global no `@theme`                                                                                                                | Uma fonte normal a 20px fica enorme: a escala tem que ser do tema                                            |
| `display-*` com tamanhos fixos para Press Start 2P                                       | 5 utilitários, mais de 140 usos                                                                                                   | Mudar só os utilitários                                                                                      |
| `text-[Npx]` soltos                                                                      | `recap-slides.tsx` (9), `__root.tsx` (2), `button.tsx` (2), `share-recap-dialog.tsx`, `game-hero.tsx`                             | Trocar por tokens                                                                                            |
| `shadow-[...]` fixos                                                                     | `game-cover`, `activity-heatmap`, `avatars`, `my-sessions`, `biblioteca`, `share-recap-dialog`, `recap-slides`, `__root`, `grupo` | Virar `frame-ring` e `tab-frame` (veja 3.3)                                                                  |
| `steps()` em animações                                                                   | 9 arquivos (`progress`, `dialog`, `alert-dialog`, `switch`, `game-row`, `game-card`, `game-hero`…)                                | Token de curva                                                                                               |
| Hex fixos                                                                                | `game-details.tsx` (cores da classificação indicativa) e `avatars.tsx` (paleta dos avatares)                                      | **Ficam como estão**: as cores da classificação são oficiais e o avatar é identidade, igual em qualquer tema |
| Gráficos (`recharts`)                                                                    | Já usam `var(--chart-*)`                                                                                                          | Funcionam                                                                                                    |
| Imagem do recap (satori, no servidor)                                                    | Cores da marca                                                                                                                    | Fica com a marca por enquanto; por tema numa fase futura                                                     |

## 3. Tokens novos

As convenções são as mesmas de hoje: variáveis cruas em `[data-theme]` e mapeamento no `@theme inline`.

### 3.1 Cores (existentes, mais estas)

```css
--surface-2:        /* segundo nível de card (hoje alguns lugares usam --secondary para isso) */ --overlay:          /* fundo do dialog; hoje é fixo no componente */
--selection:        /* ::selection */
--coin: --coin-foreground:   /* moeda da economia: chip de saldo e preço na loja */
--freeze:; /* dia protegido por congelamento no heatmap */
```

O contrato exige o conjunto completo. Um tema que deixe um token de fora quebra o teste do §6.

### 3.2 Tipografia

```css
--font-body:            /* hoje VT323 */ --font-display:         /* hoje Press Start 2P (substitui --font-pixel; manter um alias) */
--font-numeric:         /* números de estatística e timer (pode ser igual a --font-display) */

/* Escala de corpo: o @theme passa a ler daqui */
--fs-xs  --lh-xs        /* 18/20 no Cartucho; ~12/16 numa fonte comum */
--fs-sm  --lh-sm
--fs-base --lh-base
--fs-lg  --lh-lg
--fs-xl  --lh-xl
--fs-2xl --lh-2xl

/* Escala de display, usada pelos utilitários display-* */
--display-xl --display-xl-lh
--display-lg --display-lg-lh
--display-md --display-md-lh
--display-sm --display-sm-lh
--display-xs --display-xs-lh
--display-tracking:     /* 0.04em hoje */
--display-case:         /* uppercase | none, para display-xs e títulos */
--display-weight:       /* 400 na pixel; 800 num tema tipo Grove */
--display-style:; /* normal | italic (o Ladrão Fantasma quer itálico) */
```

No `@theme` atual, `--text-sm: 20px` vira `--text-sm: var(--fs-sm)`, e assim por diante. Tailwind v4 aceita
isso com `@theme inline`.

### 3.3 Forma

O ponto central: hoje **toda moldura é box-shadow**, e isso é bom, porque um box-shadow com `border-radius`
acompanha a curva. Basta o tema trocar a receita das sombras.

```css
--radius:               /* já existe; 0 no Cartucho, 12px no Moderno */ --radius-control:       /* botão e input (pode diferir do card) */

--frame-w:              /* espessura da moldura: 4px */
--frame-thin-w:         /* 2px */
--frame-shape:          /* stepped | ring: stepped = os 4 shadows com canto em degrau; ring = 0 0 0 Npx */
--drop:                 /* sombra elevada completa: "4px 8px 0 0 var(--pixel-shadow), 8px 4px 0 0 ..." */
--drop-soft:            /* para temas modernos: 0 8px 24px -8px color-mix(...) */
--bevel:                /* inset do bisel */
--sunken:               /* inset do afundado */
--press-translate:      /* 4px 4px no Cartucho; 0 1px no Moderno */

/* Espaço que a moldura e a sombra ocupam fora da caixa (substitui o mt-1 ml-1 mr-3 mb-3) */
--frame-gap:            /* = --frame-w */
--drop-gap:             /* = frame + deslocamento da sombra (12px hoje) */

/* Recorte da superfície (temas com painéis inclinados) */
--panel-clip:           /* none | polygon(...) */
--panel-skew:; /* 0deg | -4deg */
```

**Como os utilitários passam a funcionar.** Os nomes continuam os mesmos, então nenhum componente muda.

```css
@utility pixel-frame {
  --px-c: var(--px-frame-color, var(--border));
  box-shadow: var(--frame-recipe), var(--px-inset, 0 0 #0000), var(--px-drop, 0 0 #0000);
}
/* cada tema (ou o base) define --frame-recipe usando --px-c e --frame-w */
[data-frame-shape="stepped"] {
  --frame-recipe: 0 calc(-1*var(--frame-w)) 0 0 var(--px-c), ...;
}
[data-frame-shape="ring"] {
  --frame-recipe: 0 0 0 var(--frame-w) var(--px-c);
}
```

Um ponto em aberto: com `@property … inherits: false` nas variáveis `--px-*` (decisão correta, que deve
continuar), `--frame-recipe` precisa ser resolvido no próprio elemento. Por isso as receitas ficam em seletores
que casam com o elemento, como `:where([data-theme] *)`, ou repetidas por utilitário. Isso deve ser validado
no protótipo.

**Painéis recortados (estilo Ladrão Fantasma).** `clip-path` corta o box-shadow. Para recortar sem perder a
moldura, Card e Dialog passam a desenhar a superfície num `::before` (fundo, clip e skew), enquanto o conteúdo
fica reto por cima. É a única mudança estrutural, e ela fica restrita a `card.tsx`, `dialog.tsx` e
`alert-dialog.tsx`.

**Utilitários novos, para substituir os `shadow-[...]` fixos:**

| Novo                                                   | Substitui                                                                                                                                          |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `frame-ring` / `frame-ring-primary` / `frame-ring-ink` | `shadow-[0_0_0_2px_var(--pixel-shadow \| --primary \| --foreground \| --border)]` em game-cover, avatars, share-recap, recap-slides, __root, grupo |
| `frame-ring-inset`                                     | `shadow-[inset_0_0_0_2px_var(--foreground)]` no heatmap                                                                                            |
| `tab-frame`                                            | a aba "aberta embaixo" duplicada em `my-sessions.tsx:165` e `biblioteca.tsx:161`                                                                   |
| `frame-space` / `frame-space-drop`                     | `m-1` e `mt-1 ml-1 mr-3 mb-3`, que passam a usar `--frame-gap` e `--drop-gap`                                                                      |

### 3.4 Textura

```css
--bg-texture:           /* background-image do body: none | scanlines | pergaminho (SVG inline) | grade */ --bg-texture-size:
--overlay-texture:      /* o que bg-scanlines desenha hoje: vira token, e o utilitário só o aplica */
--menu-cursor-clip:     /* o ▶ pixelado do .menu-cursor; outro tema troca por ★, ◆, › */
--menu-cursor-size:
--cursor:; /* cursor do mouse: auto | url(data:...) */
```

### 3.5 Movimento

```css
--ease:                 /* steps(2) no Cartucho; cubic-bezier(.2,.8,.2,1) no Moderno */ --ease-enter:
--dur-fast:  --dur-base:  --dur-slow:
--blink:; /* animação do cursor; none em temas sóbrios */
```

Os 9 arquivos com `steps(...)` passam a usar `var(--ease)`. A regra de `prefers-reduced-motion` continua
valendo para todos.

**Troca de tela e modais.** `--page-transition: none | morph` diz como a navegação muda de tela:
`none` (o padrão, no `:root` do Cartucho) troca de uma vez; `morph` usa View Transitions, com fade da
página e, ao abrir um jogo, a capa do card clicado voando até o hero dele (ao sair, só o fade). `--dialog-scale` é a escala de onde os
modais surgem (1 = só fade; 0.96 nos fluidos). Os temas com curvas declaram `morph` e 0.96; os
clássicos ficam em `none`. O ajuste da conta "Animações fluidas" (`fluidMotion`) põe
`data-motion="fluid"` no `<html>`, que dá curvas, `morph` e o zoom aos clássicos (um tema com
degraus próprios repete a regra no CSS dele, como o Fazendinha). Quem liga o router é
`src/web/lib/motion.ts`, só quando o caminho muda e o sistema não pede movimento reduzido.

**Efeitos interativos.** Um tema pode ter, além do CSS, uma camada React por cima da página
(`src/web/features/theme-effects/`), baixada só quando a base dele está ativa (os derivados herdam).
O Noite Feliz usa isso para:

- **A neve:** um canvas fixo que não pega clique, onde os flocos se acumulam no pé da tela (até ~16%
  da altura; ~10% no celular), devagar e cada vez mais devagar. O cursor ou o dedo varre o monte.
  Com a neve na tela, o `<html>` ganha
  `data-theme-fx="snow"` (o CSS esconde a neve dele) e `--fx-pile` (a altura máxima do monte, que
  vira respiro no fim do `<main>`).
- **Os adornos:** um fio de pisca-pisca em cada canto de cima, pendurado na borda do cabeçalho
  (`--fx-header`, medido com `ResizeObserver`), e uma mini-árvore no canto de baixo à direita. As
  cores vêm do tema (`--primary`, `--fx-gold`, `--chart-3`, `--info`).
- **O que fica em pé na neve:** um elemento com `data-snow-anchor`, como a árvore, recebe da neve
  `--fx-ground`, a altura do monte embaixo dele.

As bases com efeito ficam em `THEME_EFFECT_BASES`. O ajuste da conta "Efeitos do tema"
(`themeEffects`, ligado por padrão) tira a camada toda, e o tema volta a ser só o CSS. Com
"reduzir movimento" no sistema, o efeito recebe `reducedMotion` e tira o que se mexe: a neve volta a
ser a do CSS, parada, e os adornos ficam, com as luzes acesas.

### 3.6 Atributos no `<html>`

```html
<html data-theme="cartucho" data-mode="dark" data-frame-shape="stepped">
```

- `data-mode` substitui a classe `.dark`. `@custom-variant dark` passa a ser `(&:is([data-mode="dark"] *))`.
- Cada tema declara `modes: ["dark"] | ["light"] | ["dark","light"]`. Tijolinho Verde, por exemplo, só tem um.

## 4. Camadas em TS

### 4.1 Registro (`src/shared/themes.ts`)

Fica em `shared` porque o servidor valida a posse e o preço.

```ts
export const themeTiers = ["palette", "complete", "legendary"] as const;
export const themeCategories = ["retro", "modern", "iconic", "exclusive"] as const;

export interface ThemeDef {
  id: string; // "cartucho", "tijolinho-verde", "ladrao-fantasma"
  name: string;
  category: (typeof themeCategories)[number];
  tier: (typeof themeTiers)[number];
  price: number | null; // null = não se compra (Fundador, insígnias)
  unlockedBy?: string; // id da insígnia
  modes: readonly ("dark" | "light")[];
  frameShape: "stepped" | "ring";
  swatch: [string, string, string]; // prévia na loja, sem carregar o CSS
  themeColor: Record<"dark" | "light", string>; // <meta theme-color>
  fonts?: readonly string[]; // pacotes @fontsource para importar sob demanda
  soundPack?: string;
  copy?: string;
  celebrations?: string;
}
```

### 4.2 Microtexto (`ThemeCopy`)

Não é i18n do app inteiro. São só os **momentos** em que o tema aparece.

```ts
export interface ThemeCopy {
  gameFinished: string; // "Zerado!" → "Missão cumprida" / "Golpe concluído"
  sessionStart: string; // "Bora jogar"
  sessionStop: string; // "Sessão salva" → "Jogo salvo na máquina de escrever"
  streakAlive: string;
  streakAtRisk: string;
  streakMilestone: (days: number) => string;
  goalReached: string;
  coinsEarned: (n: number) => string;
  emptyLibrary: string;
  rouletteWin: string;
  loading: string; // "Carregando..." → "Now loading"
}
```

Uso: `const copy = useThemeCopy()`. Os textos-padrão saem dos componentes atuais.

### 4.3 Sons

O `sounds.ts` hoje faz `import definitions from "./zerometro-sfx.json"` e o `SoundName` sai das chaves do JSON.
A mudança:

- O JSON atual vira o pacote `cartucho`.
- O tipo é `SoundPack = Record<SoundName, SfxrParams>`, e o `SoundName` passa a vir de uma lista explícita,
  não do JSON.
- Os pacotes são carregados com `import()` dinâmico. Ao trocar de pacote, o cache `buffers` é esvaziado.
- Um teste garante que todo pacote tem todas as chaves de `soundNames`.
- `sound-events.ts` (prioridades e marcos) não muda.

### 4.4 Celebrações

```ts
type CelebrationEvent = "game-finished" | "streak-milestone" | "goal-reached" | "coins-earned";
type Celebration = React.LazyExoticComponent<React.FC<{ onDone(): void }>>;
```

Um `<CelebrationHost/>` no `__root.tsx` escuta os mesmos eventos que já disparam os sons e renderiza a
celebração do tema, ou nada. Ela é sempre curta (até 2s), pode ser pulada, e com `reduced-motion` vira só
um toast.

## 5. Aplicação e persistência

1. **Sem piscar na abertura.** Um script inline no `index.html`, antes do bundle, lê `localStorage["zm:theme"]`
   e seta `data-theme`, `data-mode` e `data-frame-shape`. O CSS do tema base vai no bundle; os outros entram
   por `<link>` sob demanda (`/themes/<id>.css`). Enquanto o CSS carrega, o base cobre.
2. **Fonte da verdade.** `settings.themeId` (e `soundPackId`) no `kv`, validados no servidor contra
   `user_items`. O `localStorage` é só cache para a primeira pintura.
3. **`ThemeProvider`** (zustand, como os stores atuais) aplica os atributos, troca o `<meta theme-color>`, passa
   o `theme` do sonner, carrega fontes e o pacote de som.
4. **Pré-visualização na loja.** Aplica o tema só em memória, sem salvar, com uma faixa fixa
   "Pré-visualizando Ladrão Fantasma · Comprar 800 🪙 · Voltar". Sair da loja reverte.
5. **Posse.** Tabela `user_items (userId, itemId, kind, acquiredAt, source)`, com `source` em
   `purchase | badge | gift | founder`. A compra lança um débito no `coin_ledger` dentro da mesma transação.

## 6. Garantias (testes)

- **Completude:** para cada tema e cada modo, um teste (bun) faz o parse do CSS e verifica se todos os tokens
  obrigatórios estão definidos.
- **Contraste:** pares `X` e `X-foreground` (primary, status, score, card…) têm contraste de pelo menos 4.5:1,
  calculado no mesmo teste. Tema que não passa não entra.
- **Pacote de som completo** (§4.3).
- **Regressão visual:** o Playwright tira screenshots de 3 telas (início, biblioteca, jogo) em cada tema. Roda
  sob demanda, não no CI comum.
- **Lint simples:** um script que falha ao achar `rounded-none`, `shadow-[` ou `text-[\d+px]` em `src/web`,
  com uma lista de exceções (classificação indicativa, avatares).

## 7. Ordem de execução

**Fase 1: refatorar sem mudar nada visualmente.** O app deve sair idêntico, pixel a pixel.

1. Criar os tokens de tipografia, forma, textura e movimento com os valores atuais.
2. Fazer `@theme` e os utilitários (`pixel-*`, `display-*`, `bg-scanlines`, `.menu-cursor`) lerem os tokens.
3. Trocar `rounded-none` por `rounded-md` nos 12 componentes de `ui/`.
4. Criar `frame-ring*`, `tab-frame`, `frame-space*` e substituir os `shadow-[...]` e as margens de reserva.
5. Trocar os `text-[Npx]` por tokens e os `steps()` por `var(--ease)`.
6. Trocar `.dark` por `data-mode`, e fazer sonner e `theme-color` seguirem o tema.
7. Screenshots antes e depois para provar que nada mudou.

> **Fase 1: feita.** O que mudou em relação ao plano acima (o código manda; os comentários de
> `styles.css` são a referência):
>
> - **Tokens com nomes finais**, no bloco "Tema base" de `styles.css`: `--body-font`, `--display-font`,
>   `--display-{xl..xs}` (e `-lh`), `--display-xs-case`, `--display-xs-tracking`, `--btn-{sm,lg}-{size,lh}`,
>   `--control-radius`, `--frame-offset`/`--frame-spread` (e `-thin-`), `--drop`, `--bevel-size`,
>   `--sunken-size`, `--press-translate`, `--frame-gap`, `--drop-gap`, `--overlay-texture`,
>   `--menu-cursor-{width,height,shape}`, `--ease-{ui,reveal,progress}`.
> - **Escala de texto:** sem `--fs-*`. O `@theme` do Tailwind já publica `--text-*` e `--animate-*` como
>   variáveis, então um tema sobrescreve `--text-sm` direto.
> - **Moldura sem `data-frame-shape`:** em degrau é `--frame-offset: 4px; --frame-spread: 0`, e em anel é
>   `--frame-offset: 0; --frame-spread: 1px`. A mesma fórmula cobre os dois casos.
> - **`--display-weight` e `--display-style` ficam sem valor no tema base**, e com isso `display-*` herda
>   peso e estilo, como antes. Um tema que defina os dois muda todos os títulos.
> - **`data-mode`** substituiu `.dark`, e `data-theme="cartucho"` já está no `<html>`. O sonner lê o modo
>   em `lib/theme.ts`. O `<meta theme-color>` fica para a fase 3, junto do `ThemeProvider`.
> - **Utilitários novos:**
>   - `frame-ring` / `frame-ring-<cor>` / `frame-inset`: anéis de 2px.
>   - `tab-frame`.
>   - `frame-space` / `frame-space-drop`: margens que reservam o espaço da moldura. O `cn()`
>     (tailwind-merge) sabe que elas conflitam com `m-*`.
> - **Exceções mantidas:** `recap-slides.tsx` continua em px fixos, porque espelha a imagem do recap
>   (veja §8). A classificação indicativa e os avatares também ficam como estão.
> - **Bug corrigido:** em `/group`, o card do próprio usuário tinha um anel `--primary` que nunca aparecia,
>   porque o `pixel-frame` do Card sobrescrevia o `box-shadow`. Agora a moldura dele é laranja
>   (`[--px-frame-color:var(--primary)]`). É a única mudança visual da fase.
> - **Verificação:** capturas de 26 telas e estados, comparando os pixels e os estilos computados de cada
>   elemento antes e depois. Saiu idêntico, tirando ruído de tempo (timer e carregamento de capas). Um
>   tema de teste injetado (fonte serifada, anel de 1px, botão em pílula, sombra suave, display em
>   itálico) mudou a interface inteira só por tokens.
> - **Para a fase 2** (ainda fixo, visto no tema de teste): `border-b-4` no header e outras larguras de
>   borda do Tailwind; o bisel e o afundado já são tokens, mas precisam de valores próprios por tema.

**Fase 2: provar o contrato com dois temas opostos.**

- **Minimal (moderno):** raio de 12px, moldura `ring` de 1px, sombra suave, fonte sem pixel, escala de texto
  normal, `--ease` com curva suave. Se ele ficar bonito sem gambiarra, o contrato está certo.
- **Ladrão Fantasma (icônico):** painel recortado via `::before`, display em itálico e pesado, alto contraste.
  Ele valida o caso extremo.

Os dois ficam escondidos atrás de uma flag de desenvolvimento até a loja existir.

> **Fase 2: feita.** Os dois temas estão em `src/web/themes/`, e o registro em `src/shared/themes.ts`.
>
> - **Como um tema é escrito:**
>   - um CSS com `:root[data-theme="<id>"]` para os tokens de forma, tipografia e movimento;
>   - `:root[data-theme="<id>"][data-mode="<modo>"]` para as cores;
>   - importado no `styles.css`.
>
>   O seletor com `:root` vence o tema base pela especificidade, então a ordem dos arquivos não importa.
>   As escalas do Tailwind (`--text-*`, `--animate-*`) são sobrescritas direto.
>
> - **Ganchos para redesenhar componentes:** `data-slot` (`card`, `dialog-content`, `alert-dialog-content`,
>   `button`, `xp-bar`…) e `data-variant` no botão. Um tema pode estilizar esses atributos além dos tokens.
>   O Ladrão Fantasma usa isso para os painéis e para os botões inclinados.
> - **Painéis recortados sem mudar a estrutura:** saiu melhor que o `::before` planejado. O tema troca
>   fundo e moldura do card por um `border-image` 9-slice: um SVG com polígono preto, contorno branco e
>   camada vermelha deslocada. Os cantos de 40px ficam fixos e as bordas esticam, então funciona em
>   qualquer tamanho. Esticar o SVG inteiro (a primeira tentativa) deixava a sombra vermelha
>   desproporcional nos cards largos.
> - **Tokens novos desta fase:**
>   - `--rule` e `--rule-thick`: bordas e divisores;
>   - `--inner-line`: a linha de dentro dos dialogs;
>   - `--focus-width` e `--focus-offset`;
>   - `--page-texture` e `--page-texture-size`;
>   - `--card-ridge`: as ranhuras do cartucho;
>   - `--xp-gap`: o espaço entre as células da barra de XP.
>
>   O `tab-frame` passou a usar `--rule-thick` e funciona com moldura em anel.
>
> - **Prévia:** em `/settings`, fora de produção, um card troca o tema neste aparelho. O cuidado é este:
>   - `lib/theme.ts` aplica o tema e guarda no `localStorage` já resolvido (id, modo, fontes, cor da barra);
>   - um script inline no `index.html` aplica esse valor antes da primeira pintura, sem piscar o tema base;
>   - as fontes do tema (Google Fonts) só carregam quando ele está ativo.
> - **Testes** (`tests/web/themes/themes.test.ts`): todo tema do registro tem CSS importado, define todas as
>   cores em cada modo e passa no contraste de 4.5:1 nos pares texto/fundo. Conferi que o teste falha
>   quando falta um token ou o contraste cai.
> - **O tema base continua igual pixel a pixel:** a comparação de capturas antes e depois só acusou o card
>   de prévia novo em `/settings`.
> - **O que ficou para a fase 3:**
>   - o tema salvo na conta (hoje só no aparelho);
>   - a posse (`user_items`);
>   - os pacotes de som por tema;
>   - incluir `recap-slides` e a imagem do recap nos temas;
>   - uma revisão visual tela a tela (estatísticas, perfil, recap) em cada tema.

**Fase 3: infraestrutura.** `themes.ts`, `ThemeProvider`, script contra piscada, `user_items`, pacotes de som e
os testes de completude e contraste.

> **Fase 3: feita.** O registro, o script contra piscada e os testes de contraste já tinham saído na
> fase 2. Esta fase ligou o tema à conta e à posse.
>
> - **Posse:**
>   - tabela `user_items (user_id, kind, item_id, source, acquired_at)`, migration `0017_itens`;
>   - `kind` vale `theme` ou `sound_pack`; `source` vale `purchase`, `badge`, `gift`, `founder` ou `grant`;
>   - o tema base e o pacote dele são grátis e não têm linha;
>   - ganhar um tema traz o pacote de som dele, e ganhar de novo não duplica;
>   - serviço em `services/items.ts`, catálogo compartilhado em `shared/items.ts`.
> - **API:**
>   - `GET /api/me/items`: os itens do perfil, incluindo os grátis;
>   - `POST /api/admin/users/:id/items` `{ kind, itemId }`: o admin concede, com `source: "grant"`.
>     Até a loja abrir, é o único jeito de ganhar um tema. A loja e as insígnias vão chamar o mesmo
>     `grantItem` com outra `source`.
> - **Na conta:**
>   - `settings.themeId` e `settings.soundPackId` (null = o pacote do tema);
>   - o servidor recusa o que o perfil não tem, com 403 `item_not_owned`;
>   - ao ler, um item que o perfil perdeu volta ao padrão.
> - **No cliente:**
>   - o `ThemeSync` (em `features/theme/`, montado no layout logado) aplica o tema e os sons da conta
>     quando os ajustes chegam, inclusive vindo de outro aparelho;
>   - `lib/theme.ts` separa o tema da conta de uma **prévia** (`startPreview`/`endPreview`). A prévia
>     fica por cima até ser encerrada, sobrevive ao recarregar e não mexe na conta. A loja vai usar
>     o mesmo mecanismo;
>   - no tema base, nada fica guardado no aparelho.
> - **Ajustes:**
>   - o card **Aparência** lista os temas e pacotes que o perfil tem e salva na conta. Ele some
>     enquanto o perfil só tem o tema base;
>   - o card de prévia (só fora de produção) usa a prévia.
> - **Sons:**
>   - pacotes em `features/audio/packs/<id>.json`: `cartucho` (o de antes), `minimal` (senoides suaves)
>     e `ladrao-fantasma` (dente de serra seco, ruído na roleta);
>   - `SoundName` é uma lista explícita;
>   - `setSoundPack` troca o pacote e limpa o cache de buffers;
>   - um teste confere que todo pacote tem todos os sons e que cada um sintetiza algo curto.
>
>   Como o build não divide o código, os três pacotes vão no bundle (~15 KB). O carregamento já é
>   assíncrono para quando houver divisão.
>
> - **Verificação:**
>   - fluxo de ponta a ponta no navegador com 15 checagens, todas passando: concessão, card,
>     tema salvo, aplicado antes da primeira pintura, outro aparelho, prévia e volta ao base;
>   - o tema base segue igual pixel a pixel.
> - **Ainda fica para depois:**
>   - modo claro, já que só o Cartucho define, e ainda sem escolha na interface;
>   - recap por tema;
>   - revisão tela a tela de cada tema;
>   - concessão de temas pela interface do admin (hoje é só pela API).

**Fase 4: loja v1** (depende da economia), com pré-visualização e cerca de 6 temas.

> **Fase 4: feita**, com os 2 temas que já existiam, mais os pacotes de som avulsos. Detalhes em
> `docs/gamificacao/economia.md` (seção Loja). Mais temas do catálogo do §4 entram aos poucos:
> cada um é um CSS, uma entrada no registro e um preço.
>
> **Catálogo ampliado (28/11/2026):** mais 19 temas, todos só com tokens e ganchos de `data-slot`,
> sem mudar componentes. A loja agrupa por categoria.
>
> - **Retrô:** Fósforo (monitor de tubo verde), Tijolinho (4 tons do portátil, só paleta),
>   Fliperama (neon e brilho no lugar da sombra), Janela Azul (caixas de menu de RPG em degradê).
> - **Modernos:** Minimal Claro (só paleta; divide forma e fonte com o Minimal num seletor
>   `:is()`), Alto Contraste (grátis, Atkinson Hyperlegible, foco de 4px, nada pisca), Caderno
>   (papel pautado, serifada).
> - **Inspirados em jogos:** Costa Neon (pôr do sol tropical, vidro fosco, pílulas), Cinzas, Reino
>   Esquecido, Noite Neon (painel 9-slice com cantos cortados), Submundo, Pedra Antiga, Mesa de
>   Cartas, Fazendinha e Ilha.
> - **Exclusivos:** Platina (não se compra; vai ser prêmio de insígnia), Abóbora e Noite Feliz
>   (sazonais, campo `season`).
>
> **Fonte própria (fora do Google Fonts):** o Mesa de Cartas usa a Thin Sans (CC0), hospedada em
> `src/web/themes/fonts/` com a licença ao lado. O `@font-face` fica no CSS do tema com `url()`
> relativo: o Bun empacota o arquivo com hash, e o navegador só baixa quando o tema está ativo (o
> `fontsHref` do registro fica `null`). Fontes de pixel costumam ter métricas fora do padrão; a Thin
> Sans tem maiúscula de 1,25 em, então o `@font-face` usa `ascent-override`/`descent-override`, a
> escala de texto do tema é própria (múltiplos de 4px ficam nítidos nas telas de alta densidade)
> e dois pontos com linha justa ganharam ajuste (rótulos do gráfico e meses do mapa de atividade,
> com o gancho `data-slot="heatmap-month"`).
>
> **Regra de propriedade intelectual:** homenagem é só paleta, forma e atitude. Nada de nome de
> jogo, logo, arte, personagem, som ou fonte do jogo (fontes sempre do Google Fonts, com licença
> livre). Exemplo: a Pricedown dos GTAs antigos tem licença desktop gratuita, mas ela proíbe
> webfont e uso em app; só valeria um gráfico estático já desenhado, sem a fonte.
>
> **Computadores de outros tempos (01/01/2027):** quatro temas retrô, cada um com enfeites que o
> ajuste "Efeitos do tema" desliga (`theme-effects/`):
>
> - Vidro (2009: janelas de vidro azul e barra de tarefas com relógio) e Colina (2001: barra de
>   título azul, botão verde, colina e nuvens), em `desktop.tsx`;
> - Página Pessoal (web 1.0: fundo ladrilhado, relevo, faixa de obras e um contador de visitas que é
>   só deste navegador) e Vaporwave (janelas dos anos 90, sol listrado e grade em perspectiva).
>
> A barra de título é CSS nos `data-slot`: cheia nos diálogos e nos cards com o respiro padrão
> (`.p-4`), um filete nos menores. A regra de propriedade intelectual vale igual para sistemas
> operacionais: nada de nome, logo, ícone, papel de parede ou som original.
>
> **Ainda fica para depois:**
>
> - temas claros e escuros do mesmo tema na interface (hoje cada um usa o primeiro modo; por isso
>   o Minimal Claro é um tema à parte);
> - pacotes de som próprios dos outros temas (hoje usam o mais parecido: `themeSoundPack`);
> - microtexto e celebrações (fase 5), que fariam o "Zerado!" com cara de missão cumprida no
>   Costa Neon ou o "Você desistiu" no Cinzas.

**Fase 5: camadas ricas** (`ThemeCopy` e celebrações) nos temas Lendários.

## 8. Fora de escopo por enquanto

- Tema na imagem do recap (satori). Exige portar os tokens para objetos JS no servidor.
- ~~O amigo ver o seu tema no `/friend`~~ e ~~editor de tema do próprio usuário~~: entram com os
  temas como dados (§9, issue #11).

## 9. Temas como dados (issue #11)

Os temas deixaram de ser só CSS no bundle. Cada tema tem duas camadas:

| Camada              | O que tem                                                                                                       | Onde mora                                                                             | Quem edita                             |
| ------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------- |
| **Dados**           | nome, descrição, preço, temporada, pacote de som e as **cores** (os 55 tokens de cor e os `--fx-*` dos efeitos) | banco (`themes`), com o seed em `src/shared/themes.ts` + `src/shared/theme-colors.ts` | admin (oficiais) e o criador (os dele) |
| **Forma e efeitos** | tipografia, forma, textura, movimento, keyframes, pseudo-elementos, `@font-face`                                | `src/web/themes/<base>.css`, em `[data-theme-base="<base>"]`                          | só o repo                              |

- O `<html>` tem `data-theme` (o tema), `data-theme-base` (o oficial de onde vêm forma e efeitos) e
  `data-mode`. Num oficial, `data-theme` e `data-theme-base` são iguais.
- As cores não ficam no CSS do bundle (fora as do Cartucho no `styles.css`, para a primeira pintura).
  O servidor monta o bloco `:root[data-theme="<id>"][data-mode="<modo>"]` a partir dos dados
  (`src/shared/theme-css.ts`: só tokens conhecidos e só `#rgb`/`#rrggbb`) e serve em
  `GET /api/themes/<id>.css?v=<versão>`.
- **Cores dos efeitos.** O que era cor fixa nos efeitos (brilhos, gradientes, neve) virou token:
  um existente quando a cor era a mesma (`--primary`, `--pixel-shadow`…), ou um `--fx-*` com rótulo em
  `fxLabels` (ex.: `--fx-snow`, "Neve e listras"). As transparências viraram cor relativa,
  `rgb(from var(--fx-x) r g b / 0.3)`, que pinta igual ao `rgb(… / 0.3)` de antes. Ficaram de fora
  os painéis SVG em `data:` do Ladrão Fantasma e do Noite Neon (cor dentro da imagem).
- **Cuidado com `color-mix()` com `var()` nos temas.** O Tailwind v4 troca todo `color-mix()` por
  um fallback (só a primeira cor, opaca) e só devolve o original num `@supports` quando o
  `color-mix()` é o valor inteiro da declaração. Dentro de um gradiente numa propriedade
  customizada (`--page-texture: radial-gradient(color-mix(…))`), fica só o fallback, e a
  transparência some. Para cor com transparência a partir de um token, use
  `rgb(from var(--x) r g b / alfa)`.
- **Gradientes com cor de token declaram `in srgb`.** Sem isso, um gradiente com alguma cor que não
  é "legada" (cor relativa, `color-mix()`) interpola em oklab, e um gradiente entre duas cores
  opacas muda de tom. Os gradientes convertidos dizem `in srgb` para pintar como antes.
- **Seed.** No boot (`runMigrations` → `syncOfficialThemes`), o seed de cada oficial é gravado no
  banco. Só a coluna `seed` é reescrita: as edições do admin (`data`) ficam. Os ids continuam os slugs,
  então `user_items` e `settings.themeId` não mudaram.
- **Sem piscar.** `src/web/lib/theme.ts` baixa o CSS **antes** de trocar os atributos e guarda o CSS do
  tema ativo no `localStorage` (`zerometro:theme`); o script inline do `index.html` injeta esse CSS antes
  da primeira pintura.
- **Catálogo.** `GET /api/themes` devolve cada tema como vale agora (`ThemeSummary`: seed + edições,
  posse, preço na temporada, versão do CSS). A loja, a Aparência e a prévia leem daqui.
- **Testes.** `tests/web/themes/themes.test.ts` valida o seed (todos os tokens em hex, contraste, `--fx-*`
  usados no CSS existem e têm rótulo, o CSS não define cores); `tests/shared/theme-css.test.ts` cobre as
  tentativas de injeção.
- **Temas dos perfis.** Um derivado (`u-<n>`) tem só os dados: as cores por cima das da base e,
  opcionalmente, sons próprios (o JSON do jsfxr, validado em `src/shared/sounds.ts`); forma e
  efeitos vêm da base. Publicado, só o admin muda; o criador faz uma variante.
- **Sons próprios.** O editor sorteia (presets do jsfxr), muta e ajusta cada som; `normalizeSound`
  deixa tudo dentro do schema. O app baixa os sons de `GET /api/themes/<id>/sounds?v=<soundsVersion>`.
  A ordem: pacote escolhido nos ajustes > sons do tema > pacote da base.
- **Pacotes em acordes.** O jsfxr toca uma voz por vez. Os pacotes `vidro`, `colina` e `multimidia`
  são listas de notas com timbre (`features/audio/chords.ts`), com melodias originais. Só os pacotes
  oficiais usam esse formato: o editor de sons continua no jsfxr e, numa base com acordes, começa do
  pacote `minimal` (`editorPack`).
- **Sons importados.** Em Ajustes, a pessoa troca cada som por um arquivo dela
  (`features/audio/custom-sounds.ts`). Ele fica no IndexedDB do navegador e nunca vai para o servidor.
  Vale por cima da ordem acima, menos na prévia de um tema. É o caminho para quem quer os sons
  originais de um sistema: eles têm dono e não podem entrar no repositório.
- **Camadas na tela** (`src/web/lib/theme.ts`): prévia (loja, editor) > visita > conta. A visita é o
  tema de quem está no `/friend/<handle>` aberto (`settings.showFriendThemes`, padrão ligado): muda
  cores, forma e fontes, mas não os sons, e não vai para o `localStorage`. O servidor libera o CSS
  de um tema para quem não o veria no catálogo quando alguém do grupo (que aparece no grupo) o usa
  (`isThemeOnDisplay`).
