// A aba "Conquistas" da página do jogo: listas da Steam, RetroAchievements e PlayStation.

export const achievements = {
  "filter.all": "Todas",
  "filter.missing": "Faltando",
  "filter.unlocked": "Desbloqueadas",
  "filter.label": "Mostrar",
  "sort.source": "Ordem da lista",
  "sort.rarest": "Mais raras primeiro",
  "sort.common": "Mais comuns primeiro",
  "sort.label": "Ordenar",
  "search.label": "Buscar conquista",
  "search.placeholder": "Buscar conquista",

  title: "Conquistas",
  "sync.syncing": "Sincronizando…",
  "sync.withSteam": "Sincronizar com a Steam",
  "sync.short": "Sincronizar",
  "sync.withSteamShort": " com a Steam",
  "sync.help": "Liga a lista da Steam e traz o que você já desbloqueou na sua conta.",
  "sync.notOnSteam": "Esse jogo não está na Steam (pelo IGDB).",
  "refresh.lists": "Atualizar listas",
  "link.another": "Ligar outra lista",
  "link.title": "Ligar lista de conquistas",
  "link.intro":
    "Ligue a lista de conquistas da Steam ou do RetroAchievements e marque o que já conseguiu. Os nomes, ícones e a raridade vêm da fonte.",
  "overview.label": "Conquistas desbloqueadas",
  "overview.points": "{{unlocked}} de {{total}} {{label}}",
  "overview.pointsRA": "pontos no RetroAchievements",
  "overview.pointsPSN": "pontos de troféus na PlayStation",

  "notConfigured.text":
    "As conquistas da Steam e do RetroAchievements não estão configuradas neste servidor. Defina <code>STEAM_WEB_API_KEY</code> e/ou <code>RA_API_KEY</code> (veja o README). Enquanto isso, dá para acompanhar o que falta em <b>Objetivos</b>, na aba de sessões.",

  "complete.allTitle": "Todas as conquistas desbloqueadas!",
  "complete.question": "Marcar {{game}} como 100%?",
  "complete.later": "Agora não",
  "complete.mark": "Marcar 100%",

  "bulk.markAll": "Marcar todas",
  "bulk.unmarkAll": "Desmarcar todas",
  "bulk.markMissing": "Marcar as {{count}} conquistas que faltam como desbloqueadas?",
  "bulk.unmarkList": "Desmarcar as {{count}} conquistas desta lista?",
  "bulk.cancel": "Cancelar",

  "set.label": "Conquistas: {{source}}",
  "set.steamTitle": "Lista da Steam",
  "set.points": "{{unlocked}}/{{total}} pts",
  "set.none": "Nenhuma conquista aqui.",
  "set.more": "Mostrar mais ({{count}})",

  "unlink.button": "Desligar {{source}}",
  "unlink.title": "Desligar a lista da {{source}}?",
  "unlink.text":
    "Ela some deste jogo. Os desbloqueios ficam guardados e voltam se você ligar de novo.",
  "unlink.cancel": "Cancelar",
  "unlink.confirm": "Desligar",

  "row.secret": "Conquista secreta",
  "row.secretNoDescription": "Conquista secreta: a fonte não mostra a descrição.",
  "row.rarity": "{{value}}% dos jogadores",
  "row.rarityLow": "<{{value}}% dos jogadores",
  "row.points": "{{points}} pts",
  "row.unlockedOn": "desbloqueada em {{day}}",
  "row.unlockedOnSynced": "desbloqueada em {{day}} (sincronizada)",
  "row.removed": "removida da fonte",
  "row.showSpoiler": "Mostrar spoiler",

  "picker.suggestions": "Sugestões",
  "picker.none": "Nenhuma lista encontrada.",
  "picker.noneConsole":
    "Nenhuma lista encontrada (a plataforma do jogo não tem console no RetroAchievements: escolha um abaixo).",
  "picker.link": "Ligada",
  "picker.linkButton": "Ligar",
  "picker.extra": "Extra",
  "picker.noName": "Sem nome",
  "picker.conquests": "{{count}} conquistas",
  "picker.pointsShort": "{{points}} pts",
  "picker.searchRA": "Buscar no RetroAchievements",
  "picker.name": "Nome",
  "picker.console": "Console",
  "picker.choose": "Escolha…",
  "picker.search": "Buscar",
  "picker.pasteTitle": "Colar o id ou a URL",
  "picker.source": "Fonte",
  "picker.idLabel": "Id ou URL do jogo na fonte",
  "picker.link.submit": "Ligar",

  "credits.achievements": "Conquistas: {{source}}",
  "credits.trophies": "Troféus: {{source}}",
  "credits.text":
    "Nomes, descrições, ícones e raridade vêm das fontes (Steam, RetroAchievements, PlayStation). O Zerômetro não é afiliado à Valve, ao RetroAchievements nem à Sony.",
} as const;
