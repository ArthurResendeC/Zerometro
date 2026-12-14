// Os textos que o MCP devolve ao modelo (mensagens, dicas e rótulos das respostas). O padrão é o
// português; o idioma é o da conta (`settings.locale`). As descrições das tools ficam em português.

export const mcp = {
  // Confirmação de exclusão e timer
  "confirm.nothingDeleted":
    "Nada foi apagado. Confirme com o usuário e chame de novo com confirm: true.",
  "timer.replaceHint":
    " Pergunte ao usuário se quer encerrar essa sessão e começar a nova; se sim, chame de novo com replaceActive: true.",

  // Dicas das respostas
  "completion.stillPlayingHint":
    "O jogo continua em Jogando (pós-jogo). Se o usuário parou de jogar, use set_status com finished (não duplica a conclusão).",
  "objectives.allDoneHint":
    "Todos os objetivos concluídos: pergunte se o usuário quer marcar o jogo como 100% (mark_completed com type full).",
  "achievements.noListHint": "O jogo não segue nenhuma lista: use link_achievement_set.",
  "achievements.allDoneHint":
    "Todas as conquistas desbloqueadas: pergunte se o usuário quer marcar o jogo como 100% (mark_completed com type full).",
  "achievements.nothingLinked":
    "Nada foi ligado. Mostre as opções ao usuário e chame de novo com external_id ({{source}}).",
  "ratings.belowMinHint":
    "Com menos de {{min}} critérios avaliados não há nota calculada: a final é a de coração.",

  // Sincronizações em segundo plano (Steam e PlayStation)
  "sync.noLibrarySince": "Nenhuma sincronização de todos os jogos desde o boot.",
  "sync.noPsnSince": "Nenhuma sincronização com a PlayStation desde o boot.",
  "sync.running":
    "Continua em segundo plano. Chame {{tool}} com progress: true para ver o andamento e o resultado.",
  "sync.achievementsArriving":
    "As conquistas continuam chegando em segundo plano. Chame {{tool}} com progress: true para acompanhar.",

  // Recap
  "recap.slideNotFound":
    'O slide "{{slide}}" não existe no recap desse período. Slides disponíveis: {{slides}}.',

  // Rótulos: status, conclusão, meta da barra e fontes
  "status.playing": "Jogando",
  "status.endless": "Sem fim",
  "status.finished": "Zerado",
  "status.backlog": "Próximos",
  "status.wishlist": "Desejos",
  "status.paused": "Pausado",
  "status.dropped": "Abandonado",
  "status.archived": "Arquivado",
  "status.postgame": "Pós-jogo",
  "completion.main": "História",
  "completion.extras": "História + extras",
  "completion.full": "100%",
  "goal.achievements": "Conquistas",
  "goal.hours": "Horas",
  "goal.none": "Sem barra",
  "source.steam": "Steam",
  "source.retroachievements": "RetroAchievements",
  "source.psn": "PlayStation",

  // Rótulos: previsão do backlog e avaliação
  "ratings.scale": "1 a 7 em cada critério (como o miniPXI); null = não se aplica",
  "ratings.enjoyment": "No geral, quanto você gostou? 0 a 10, em passos de 0,5",
  "weekday.0": "Seg",
  "weekday.1": "Ter",
  "weekday.2": "Qua",
  "weekday.3": "Qui",
  "weekday.4": "Sex",
  "weekday.5": "Sáb",
  "weekday.6": "Dom",
  "plan.no_ritmo": "Cabe no seu ritmo",
  "plan.acelerar": "Dá, acelerando um pouco",
  "plan.puxado": "Puxado: bem acima do seu ritmo",
  "plan.inviavel": "Não é realista",
  "group.functional": "Como o jogo funciona",
  "group.psychosocial": "Como você se sentiu",
  "preset.default.label": "Padrão",
  "preset.default.description": "Os pesos do método, sem ajustes",
  "preset.rpg.label": "RPG / aventura narrativa",
  "preset.rpg.description": "Mais peso para narrativa, significado e imersão",
  "preset.platformer.label": "Plataforma / ação",
  "preset.platformer.description": "Mais peso para controles e desafio; menos para a história",
  "preset.multiplayer.label": "Multiplayer / live service",
  "preset.multiplayer.description": "Social ativo; mais peso para domínio e autonomia",
  "preset.custom.label": "Personalizado",
  "preset.custom.description": "Pesos ajustados à mão",
} as const;
