// Mensagens que a API devolve (erros e avisos), em português: é a fonte da verdade, e o inglês
// (`../en/server.ts`) é tipado a partir daqui. Chaves planas (`theme.notFound`), parâmetros entre
// chaves duplas (`{{name}}`). Uma chave nova precisa existir nos dois idiomas, ou o typecheck falha.

export const server = {
  internal: "Erro interno",

  "auth.tooManyAttempts": "Muitas tentativas erradas. Espere alguns minutos e tente de novo.",
  "auth.wrongToken": "Token incorreto",
  "auth.wrongCredentials": "@apelido ou senha incorretos",
  "auth.signInAgain": "Entre de novo para continuar",
  "auth.adminOnly": "Só o admin da instância pode fazer isso",
  "auth.wrongPassword": "A senha atual não confere",

  // A página de aprovação do OAuth (login dos conectores e da extensão do Raycast), em HTML.
  "consent.title": "Conectar ao Zerômetro",
  "consent.heading": "Conectar ao {{name}}?",
  "consent.unknownApp": "Um aplicativo",
  "consent.intro":
    "<strong>{{who}}</strong> quer ver e alterar a sua biblioteca, as suas sessões, o timer e as estatísticas. Se você autorizar, volta para <strong>{{where}}</strong>.",
  "consent.handle": "@apelido",
  "consent.password": "Senha",
  "consent.adminHint": "Admin sem senha? Deixe o @apelido vazio e use o token da instância.",
  "consent.deny": "Cancelar",
  "consent.allow": "Autorizar",
  "consent.wrongCredentials": "@apelido ou senha incorretos.",
  "consent.errorTitle": "Não deu para conectar",
  "consent.unregisteredApp":
    "O aplicativo que pediu acesso não está registrado nesta instância. Remova o conector e conecte de novo.",
  "consent.unregisteredRedirect":
    "O aplicativo pediu para voltar a um endereço que ele não registrou.",
  "consent.reconnect": "Conecte o aplicativo de novo",

  "status.playing": "Jogando",
  "status.endless": "Sem fim",
  "status.finished": "Zerado",
  "status.backlog": "Próximos",
  "status.wishlist": "Desejos",
  "status.paused": "Pausado",
  "status.dropped": "Abandonado",
  "status.archived": "Arquivado",

  // Nome da fonte no meio da frase e no começo dela.
  "sourceName.steam": "a Steam",
  "sourceName.psn": "a PlayStation",
  "sourceName.retroachievements": "o RetroAchievements",
  "sourceNameStart.steam": "A Steam",
  "sourceNameStart.psn": "A PlayStation",
  "sourceNameStart.retroachievements": "O RetroAchievements",
  "source.rateLimited":
    "{{source}} pediu uma pausa nas consultas: tente de novo depois das {{time}}",
  "source.notConfigured": "{{source}} não configurado: {{fix}}",
  "source.fix.setEnv": "defina {{name}}",
  "source.fix.psnServer": "o admin precisa ligar a conta da PlayStation do servidor",
  "source.network": "Falha de rede ao chamar {{source}} ({{path}})",
  "source.http": "{{source}} respondeu HTTP {{status}} em {{path}}",
  "source.httpDetail": "{{source}} respondeu HTTP {{status}} em {{path}}: {{detail}}",
  "source.invalidResponse": "{{source}} devolveu uma resposta inválida em {{path}}",
  "source.unreachable": "Não foi possível falar com {{source}}",

  // Tipos do IGDB que entram na busca.
  "gameType.main": "Jogo",
  "gameType.expansion": "Expansão",
  "gameType.standaloneExpansion": "Expansão independente",
  "gameType.episode": "Episódio",
  "gameType.remake": "Remake",
  "gameType.remaster": "Remaster",
  "gameType.expandedGame": "Versão expandida",
  "gameType.port": "Port",
  "igdb.notConfigured": "IGDB não configurado: defina IGDB_CLIENT_ID e IGDB_CLIENT_SECRET",
  "igdb.twitchToken": "Falha ao obter token da Twitch (HTTP {{status}})",
  "igdb.network": "Falha de rede ao chamar o IGDB (/{{endpoint}})",
  "igdb.http": "IGDB respondeu HTTP {{status}} em /{{endpoint}}: {{detail}}",

  "steam.profilePrivate":
    'O perfil da Steam não mostra os jogos. Na Steam, em Editar perfil → Privacidade, deixe "Detalhes dos jogos" como Público',
  "steam.notLinked": "Conecte seu perfil da Steam nos Ajustes para sincronizar",
  "steam.notAProfile": "Isso não parece um perfil da Steam",
  "steam.profileNotFound": "Perfil da Steam {{steamId}} não encontrado",
  "steam.vanityNotFound": "Nenhum perfil da Steam em /id/{{vanity}}",

  "psn.profilePrivate":
    'O perfil da PlayStation não mostra os jogos ou os troféus. Em Configurações → Usuários e contas → Privacidade, deixe "Jogos" e "Troféus" como "Qualquer um"',
  "psn.profilePrivateFriend":
    'O perfil da PlayStation não mostra os jogos ou os troféus. Em Configurações → Usuários e contas → Privacidade, deixe "Jogos" e "Troféus" como "Qualquer um", ou "Somente amigos" se você for amigo de {{onlineId}} (a conta do Zerômetro na PSN)',
  "psn.notLinked": "Conecte seu PSN ID nos Ajustes para sincronizar",
  "psn.idNotFound": "PSN ID não encontrado: {{onlineId}}",
  "psn.authNetwork": "Falha de rede ao autenticar na PlayStation",
  "psn.authHttp": "A PlayStation respondeu HTTP {{status}} na autenticação",
  "psn.serverNotLinked":
    "A PlayStation não está ligada no servidor: o admin precisa colar o NPSSO nos Ajustes",
  "psn.npssoRejected":
    "A Sony recusou esse NPSSO. Entre no playstation.com com a conta do Zerômetro, abra https://ca.account.sony.com/api/v1/ssocookie e copie o valor de novo",

  "coins.insufficient": "Faltam {{missing}} moedas: o item custa {{price}} e você tem {{balance}}",

  "invite.invalid": "Este link não vale mais. Peça um novo para quem te convidou.",
  "invite.notFound": "Convite não encontrado",
  "invite.used": "Este convite já foi usado",
  "profile.notFound": "Perfil não encontrado",
  "user.handleTaken": "@{{handle}} já está em uso",
  "user.noOwner": "O admin da instância não existe",
  "user.cantDisableAdmin": "Não dá para suspender o admin",
  "group.notMember": "@{{handle}} não está no grupo",

  "game.notFound": "Jogo {{gameId}} não encontrado",
  "game.notFoundInIgdb": "Jogo {{igdbId}} não encontrado no IGDB",

  "library.notInLibrary": "Jogo {{gameId}} não está na biblioteca",
  "library.nameOrIdRequired": "Informe o nome ou o id do jogo",
  "library.noMatch": 'Nenhum jogo da biblioteca com "{{ref}}" no nome',
  "library.ambiguous": '"{{ref}}" bate com {{total}} jogos: {{list}}. Use o id.',
  "library.alreadyIn": '"{{name}}" já está na biblioteca ({{status}})',
  "library.syncBeforeAccountTime":
    'Sincronize "{{name}}" com a Steam ou a PlayStation antes de usar o tempo de lá',
  "library.startFuture": "A data de início não pode ser no futuro",
  "library.finishFuture": "A data de término não pode ser no futuro",
  "library.finishBeforeStart": "A data de término não pode ser antes da data de início",
  "library.hoursNeedsHoursGoal": 'hours só vale com goal "hours"',
  "purchase.dateFuture": "A data da compra não pode ser no futuro",
  "purchase.subscriptionNoPrice":
    "Jogo de assinatura não tem preço pago: desmarque a assinatura para informar o preço",
  "goal.hoursRequired": "Informe quantas horas tem a meta",
  "goal.hoursOnlyWithHours": "Horas da meta só valem com a meta em horas",
  "queue.notBacklogOne": "Esse jogo não está em Próximos: só os Próximos entram na fila",
  "queue.notBacklogMany": "Alguns jogos não estão em Próximos: só os Próximos entram na fila",
  "queue.wrongStatus": '"{{name}}" está em {{status}}: só os Próximos entram na fila',
  "forecast.deadlinePast": "O prazo não pode ser no passado",
  "forecast.deadlineOrDays": "Passe deadline ou days, não os dois",

  "timer.alreadyPlaying": "Você já está jogando {{game}} desde {{since}}",
  "timer.startedLater":
    "{{game}} começou às {{since}}, depois deste início: pare ou descarte ele antes",
  "timer.notRunningAnymore": "Esse timer não está mais rodando",
  "timer.notFound": "Timer não encontrado: foi descartado ou apagado",
  "timer.noneRunning": "Nenhum timer rodando",

  "session.notFound": "Sessão {{id}} não encontrada",
  "session.nothingToNote": "Esse jogo ainda não tem sessão para anotar",
  "session.manualNoTimes":
    "A sessão {{id}} foi registrada manualmente e não tem horário de início/fim",
  "session.minOneMinute": "A sessão precisa ter pelo menos 1 minuto",
  "session.max24h": "Uma sessão vai até 24h: ajuste o horário de fim",
  "session.endFuture": "O fim da sessão não pode ser no futuro",
  "session.dateFuture": "A data da sessão não pode ser no futuro",
  "session.dayOver24h": "Isso daria {{hours}}h jogadas em {{day}}, mais que 24h no dia",

  "completion.notFound": "Conclusão {{id}} não encontrada",
  "completion.dateFuture": "A data da conclusão não pode ser no futuro",
  "rating.notFound": "Avaliação {{id}} não encontrada",
  "rating.completionNotThisGame": "Conclusão {{id}} não é deste jogo",

  "objective.notFound": "Objetivo {{id}} não encontrado",
  "objective.max": "Um jogo tem no máximo {{max}} objetivos",
  "objective.reorderIncomplete": "A nova ordem precisa ter todos os objetivos do jogo, sem repetir",
  "objective.syncedReadOnly": "Conquistas sincronizadas não podem ser editadas aqui",

  "achievement.unrecognizedGame": 'Não reconheci um jogo da {{source}} em "{{id}}"',
  "achievement.setNotFollowed": "O jogo {{gameId}} não segue a lista {{setId}}",
  "achievement.notInLists": "Conquista {{ids}} não está nas listas deste jogo",
  "achievement.dateFuture": "A data do desbloqueio não pode ser no futuro",
  "achievement.noLists": "Este jogo não segue nenhuma lista de conquistas",
  "achievement.nameOrIdRequired": "Informe o nome ou o id da conquista",
  "achievement.noMatch": 'Nenhuma conquista com "{{ref}}" no nome (use list_achievements)',
  "achievement.ambiguous": '"{{ref}}" bate com {{total}} conquistas: {{list}}. Use o id.',
  "achievement.sourceHasNone": "{{source}} não tem conquistas para o jogo {{id}}",

  "theme.notFound": "Tema não encontrado",
  "theme.usesBaseSounds": "Este tema usa os sons da base",
  "theme.notOfficial": "Esse tema não é oficial",
  "theme.lowContrast": "Contraste baixo demais para ler (mínimo {{min}}:1): {{list}}",
  "theme.lowContrastMore":
    "Contraste baixo demais para ler (mínimo {{min}}:1): {{list}} e mais {{more}}",
  "theme.notAColor": "{{token}} não é uma cor deste tema",
  "theme.notAColorOf": "{{token}} não é uma cor de {{base}}",
  "theme.nameTaken": "Já existe um tema chamado {{name}}",
  "theme.baseNotFound": "Tema base não encontrado",
  "theme.baseMustBeOfficial": "A base de um tema precisa ser um oficial",
  "theme.tooMany":
    "Você já tem {{max}} temas em rascunho ou à venda: despublique ou exclua um antes",
  "theme.needsBaseToCreate": "Para criar a partir de {{base}}, você precisa ter esse tema",
  "theme.publishedImmutable": "Tema publicado não muda: crie uma variante para mudar",
  "theme.forSaleNeedsPrice": "Um tema à venda precisa de preço",
  "theme.hiddenByAdmin": "O admin tirou este tema da loja",
  "theme.setPriceToPublish": "Defina um preço para publicar",
  "theme.priceRange": "O preço vai de {{min}} a {{max}} moedas",
  "theme.notForSale": "Este tema não está à venda",
  "theme.onlyDraftDelete": "Só dá para excluir um rascunho; despublique o tema para tirar da loja",
  "theme.alreadySold": "Este tema já foi vendido: despublique em vez de excluir",
  "theme.draftNoVariant": "Um rascunho ainda pode ser editado: não precisa de variante",
  "soundPack.notFound": "Pacote de sons não encontrado",
  "shop.yours": "{{name}} é seu",
  "shop.notForSale": "{{name}} não está à venda",
  "shop.alreadyOwned": "Você já tem {{name}}",
  "shop.needsBase": "Para comprar {{name}}, você precisa do tema {{base}}",
  "settings.needsBaseTheme": "{{name}} precisa do tema {{base}}, que você ainda não tem",
  "settings.themeNotOwned": "Você ainda não tem o tema {{name}}",
  "settings.soundPackNotOwned": "Você ainda não tem o pacote de sons {{name}}",

  "recap.slideNotFound": 'O slide "{{slide}}" não existe no recap desse período',
  "yearAward.notOpen": "A retrospectiva de {{year}} ainda não abriu",
  "yearAward.notCandidate": "Esse jogo não está na disputa do jogo do ano de {{year}}",
  "yearRecap.slideNotFound": 'O slide "{{slide}}" não existe na retrospectiva desse ano',
} as const;
