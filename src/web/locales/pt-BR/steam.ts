// Steam: os avisos das sincronizações, o controle de "Tempo jogado vem de" e as mensagens que
// acompanham.

export const steam = {
  "msg.unlocks.none": "nenhuma conquista nova",
  "msg.unlocks_one": "1 conquista nova",
  "msg.unlocks_other": "{{count}} conquistas novas",
  "msg.sessions": "+{{time}} em sessões da Steam",
  "msg.steamTime": "{{time}} na Steam",
  "msg.notOnSteam": "Esse jogo não está na Steam",
  "msg.notInAccount": "Esse jogo não está na sua conta Steam",
  "msg.notInAccountHint": "Jogos emprestados (Compartilhamento Familiar) não aparecem na conta.",
  "msg.synced": "Sincronizado com a Steam",
  "msg.linkedSet": "A lista de conquistas da Steam foi ligada ao jogo.",
  "msg.hiddenTime":
    'Se você já jogou, o perfil pode estar escondendo o tempo: em Privacidade, desmarque "Sempre manter meu tempo total de jogo privado".',
  "msg.libraryNone": "Nenhum jogo da biblioteca está na sua conta Steam",
  "msg.libraryCount_one": "{{count}} jogo sincronizado",
  "msg.libraryCount_other": "{{count}} jogos sincronizados",
  "msg.failed": "{{count}} com erro ({{names}})",
  "msg.auto": "Steam: {{unlocks}}",
  "msg.autoGame": "{{name}} (+{{count}})",
  "msg.autoMore_one": " e mais {{count}} jogo",
  "msg.autoMore_other": " e mais {{count}} jogos",
  "msg.importNone": "Nenhum jogo importado",
  "msg.importCount_one": "{{count}} jogo importado da Steam",
  "msg.importCount_other": "{{count}} jogos importados da Steam",
  "msg.importInterrupted":
    "As conquistas de alguns jogos ficaram para a próxima sincronização automática",
  "msg.importSkipped_one": "{{count}} ficou de fora ({{reasons}})",
  "msg.importSkipped_other": "{{count}} ficaram de fora ({{reasons}})",

  "playtime.label": "Tempo jogado vem de",
  "playtime.sessions": "Sessões",
  "playtime.sync": "Sincronizar com a Steam",
  "playtime.syncing": "Sincronizando…",
  "playtime.notOnSteam": "Esse jogo não está na Steam",
  "playtime.accountTotal": "{{source}} {{time}} ({{day}})",
  "playtime.manualWithPrior": "Pelas sessões daqui, somadas ao tempo de antes do Zerômetro.",
  "playtime.manual": "Pelas sessões registradas aqui.",
  "playtime.syncFirst": "Sincronize para ver o tempo na Steam.",
  "playtime.notOnSteamIgdb": "Esse jogo não está na Steam (pelo IGDB).",
  "playtime.inAccounts": "Nas contas: {{totals}}.",
  "playtime.accounts": "Pelo total das contas",
  "playtime.accountsExplain":
    "O que você jogar nas contas daqui em diante vira sessão e conta na ofensiva e nas estatísticas, descontado o que o timer registrar na mesma plataforma.",
  "playtime.accountsTotals": "Pelo total das contas ({{totals}})",
  "playtime.accountsOutside": ", mais {{time}} fora delas",
} as const;
