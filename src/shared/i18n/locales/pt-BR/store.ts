// Os textos da loja: nome e descrição de cada tema oficial (`theme.<id>.name` e
// `.description`), o rótulo de cada cor de efeito no editor (`theme.<id>.fx.<token>`) e os
// pacotes de som (`pack.<id>.name` e `.description`). Os ids ficam em `src/shared/themes.ts` e
// `src/shared/items.ts`. O inglês tem as mesmas chaves em `../en/store.ts`.

export const store = {
  "theme.cartucho.name": "Cartucho",
  "theme.cartucho.description":
    "O clássico do Zerômetro: moldura em degrau, fonte pixelada e laranja de cartucho.",

  "theme.minimal.name": "Minimal",
  "theme.minimal.description":
    "Limpo e moderno: cantos arredondados, sombras suaves e tipografia sem serifa.",

  "theme.ladrao-fantasma.name": "Ladrão Fantasma",
  "theme.ladrao-fantasma.description":
    "Vermelho, preto e branco, painéis recortados e títulos inclinados. Roube a cena.",

  "theme.fosforo.name": "Fósforo",
  "theme.fosforo.description":
    "Monitor de tubo: verde fosforescente no preto, linhas de varredura e brilho no texto.",

  "theme.tijolinho.name": "Tijolinho",
  "theme.tijolinho.description":
    "Só quatro tons de verde-oliva, como a telinha do portátil de 1989.",

  "theme.fliperama.name": "Fliperama",
  "theme.fliperama.description":
    "Neon rosa e ciano no gabinete escuro, com brilho nas molduras. Insira uma ficha.",

  "theme.janela-azul.name": "Janela Azul",
  "theme.janela-azul.description":
    "Caixas de menu em degradê azul com borda branca, como nos RPGs clássicos.",
  "theme.janela-azul.fx.--fx-bar-top": "Degradê das janelas (topo)",
  "theme.janela-azul.fx.--fx-bar-bottom": "Degradê das janelas (base)",

  "theme.vidro.name": "Vidro",
  "theme.vidro.description":
    "Janelas de vidro azul, brilho nos botões e uma barra de tarefas com relógio, como no computador de 2009.",
  "theme.vidro.fx.--fx-sky": "Luz azul do fundo",
  "theme.vidro.fx.--fx-leaf": "Luz verde do fundo",
  "theme.vidro.fx.--fx-glass": "Vidro das janelas",
  "theme.vidro.fx.--fx-shine": "Brilho",

  "theme.colina.name": "Colina",
  "theme.colina.description":
    "Barras azuis, botão verde e uma colina sob o céu, como no computador da sala em 2001.",
  "theme.colina.fx.--fx-bar-top": "Barra das janelas (topo)",
  "theme.colina.fx.--fx-bar-bottom": "Barra das janelas (base)",
  "theme.colina.fx.--fx-close": "Botão de fechar",
  "theme.colina.fx.--fx-hill": "Colina da frente",
  "theme.colina.fx.--fx-hill-far": "Colina do fundo",
  "theme.colina.fx.--fx-cloud": "Nuvens",

  "theme.pagina-pessoal.name": "Página Pessoal",
  "theme.pagina-pessoal.description":
    "Fundo ladrilhado, links azuis, botões em relevo e contador de visitas. Sempre em construção.",
  "theme.pagina-pessoal.fx.--fx-tile": "Ladrilho do fundo",
  "theme.pagina-pessoal.fx.--fx-face": "Face dos botões",
  "theme.pagina-pessoal.fx.--fx-light": "Luz do relevo",
  "theme.pagina-pessoal.fx.--fx-hazard": "Faixa de obras",
  "theme.pagina-pessoal.fx.--fx-led": "Números do contador",

  "theme.vaporwave.name": "Vaporwave",
  "theme.vaporwave.description":
    "Lilás e ciano, janelas dos anos 90 e uma grade sem fim sob o sol listrado.",
  "theme.vaporwave.fx.--fx-grid": "Grade",
  "theme.vaporwave.fx.--fx-sun-top": "Sol (topo)",
  "theme.vaporwave.fx.--fx-sun-bottom": "Sol (base)",
  "theme.vaporwave.fx.--fx-bar-start": "Barra das janelas (início)",
  "theme.vaporwave.fx.--fx-bar-end": "Barra das janelas (fim)",
  "theme.vaporwave.fx.--fx-face": "Botões das janelas",

  "theme.minimal-claro.name": "Minimal Claro",
  "theme.minimal-claro.description":
    "O Minimal de dia: fundo claro, cantos arredondados e sombras suaves.",
  "theme.minimal-claro.fx.--fx-shadow": "Sombras",

  "theme.alto-contraste.name": "Alto Contraste",
  "theme.alto-contraste.description":
    "Preto, branco e amarelo, com letra grande e fonte feita para ler fácil. Grátis.",

  "theme.caderno.name": "Caderno",
  "theme.caderno.description": "Diário de jogos: papel pautado, tinta azul e letra serifada.",
  "theme.caderno.fx.--fx-margin": "Linha da margem",
  "theme.caderno.fx.--fx-highlight": "Marca-texto",

  "theme.costa-neon.name": "Costa Neon",
  "theme.costa-neon.description":
    "Pôr do sol tropical: degradê rosa e laranja, vidro fosco e cantos bem arredondados.",
  "theme.costa-neon.fx.--fx-sunset-1": "Pôr do sol: laranja",
  "theme.costa-neon.fx.--fx-sunset-2": "Pôr do sol: amarelo",
  "theme.costa-neon.fx.--fx-sunset-3": "Pôr do sol: coral",
  "theme.costa-neon.fx.--fx-sunset-4": "Pôr do sol: pêssego",

  "theme.cinzas.name": "Cinzas",
  "theme.cinzas.description":
    "Ouro velho no escuro, letras de pedra gravada e nenhuma pressa. Prepare-se para desistir.",

  "theme.reino-esquecido.name": "Reino Esquecido",
  "theme.reino-esquecido.description":
    "Um reino subterrâneo: preto azulado, branco pálido e molduras finas e delicadas.",
  "theme.reino-esquecido.fx.--fx-mist": "Névoa",

  "theme.noite-neon.name": "Noite Neon",
  "theme.noite-neon.description":
    "Cidade do futuro: amarelo de alerta, ciano, cantos cortados e títulos com falha.",
  "theme.noite-neon.fx.--fx-glitch": "Falha dos títulos",

  "theme.submundo.name": "Submundo",
  "theme.submundo.description": "Fuja do submundo: vermelho de brasa, dourado e gregas nas bordas.",
  "theme.submundo.fx.--fx-ember": "Brasas",

  "theme.pedra-antiga.name": "Pedra Antiga",
  "theme.pedra-antiga.description":
    "Tecnologia ancestral: ardósia escura e traços turquesa que brilham.",

  "theme.mesa-de-cartas.name": "Mesa de Cartas",
  "theme.mesa-de-cartas.description":
    "Feltro verde-azulado, naipes de baralho, fichas vermelhas e azuis e fonte de pixel.",
  "theme.mesa-de-cartas.fx.--fx-shadow": "Sombras",

  "theme.fazendinha.name": "Fazendinha",
  "theme.fazendinha.description":
    "Vida no campo: pergaminho, molduras de madeira e tons quentes de fim de tarde.",
  "theme.fazendinha.fx.--fx-wood": "Veios da madeira",

  "theme.ilha.name": "Ilha",
  "theme.ilha.description": "Férias na ilha: pastel, tudo redondinho e botões que quicam.",
  "theme.ilha.fx.--fx-dots-1": "Bolinhas (1)",
  "theme.ilha.fx.--fx-dots-2": "Bolinhas (2)",

  "theme.platina.name": "Platina",
  "theme.platina.description":
    "Para quem platina: prata polida, troféus e um brilho metálico nas molduras.",
  "theme.platina.fx.--fx-shine": "Brilho do metal",
  "theme.platina.fx.--fx-sheen": "Reflexo",
  "theme.platina.fx.--fx-metal-dark": "Metal escuro",

  "theme.abobora.name": "Abóbora",
  "theme.abobora.description":
    "Tema de Halloween: laranja de abóbora, roxo de bruxa e verde de poção. Só em outubro.",
  "theme.abobora.fx.--fx-glow": "Brilho roxo",
  "theme.abobora.fx.--fx-sparkle": "Pontinhos de luz",

  "theme.noite-feliz.name": "Noite Feliz",
  "theme.noite-feliz.description":
    "Tema de Natal: verde pinheiro, vermelho de laço, dourado e neve caindo. Só em dezembro.",
  "theme.noite-feliz.fx.--fx-gold": "Dourado",
  "theme.noite-feliz.fx.--fx-snow": "Neve e listras",

  "pack.cartucho.name": "8 bits do Cartucho",
  "pack.cartucho.description": "Bipes e arpejos de console antigo.",
  "pack.minimal.name": "Toques do Minimal",
  "pack.minimal.description": "Senoides suaves, como notificações discretas.",
  "pack.ladrao-fantasma.name": "Golpes do Ladrão Fantasma",
  "pack.ladrao-fantasma.description": "Dente de serra seco e graves com impacto.",
  "pack.vidro.name": "Sinos de Vidro",
  "pack.vidro.description": "Sinos claros sobre uma camada suave, como um computador ligando.",
  "pack.colina.name": "Piano da Colina",
  "pack.colina.description": "Piano e cordas, no clima de uma tarde no computador da sala.",
  "pack.multimidia.name": "Kit Multimídia",
  "pack.multimidia.description":
    "Metais de placa de som dos anos 90, com fanfarra ao zerar um jogo.",
} as const;
