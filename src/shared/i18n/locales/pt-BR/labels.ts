// Rótulos avulsos do shared que saem no site, no servidor e no MCP: tipos de conclusão, títulos
// das listas do IGDB na tela inicial, a sugestão de loja "Mídia física" e onde o jogo foi
// emulado. O inglês tem as mesmas chaves em `../en/labels.ts`.

export const labels = {
  "completion.main": "História",
  "completion.extras": "História + extras",
  "completion.full": "100%",

  "feed.top_rated": "Lançamentos bem avaliados",
  "feed.trending": "Em alta",
  "feed.upcoming": "Próximos lançamentos",

  "store.physical": "Mídia física",

  // "no PC", "no Android", "no Steam Deck"; "em" para o que a pessoa digitou ("em Retroid Pocket").
  "emulated.known": "emulado no {{device}}",
  "emulated.other": "emulado em {{device}}",
  "emulated.knownAlone": "Emulado no {{device}}",
  "emulated.otherAlone": "Emulado em {{device}}",
  "emulated.withPlatform": "{{platform}} ({{emulated}})",
} as const;
