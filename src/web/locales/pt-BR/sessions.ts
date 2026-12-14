// Os diálogos de sessão: registrar, editar, começar a jogar, "Onde parou?" e os toasts de sessão.

export const sessions = {
  // Registrar e editar (log-session-dialog)
  "log.title": "Registrar sessão",
  "log.editTitle": "Editar sessão",
  "log.description": "Quanto tempo você jogou e quando.",
  "log.game": "Jogo",
  "log.chooseGame": "Escolha o jogo",
  "log.loading": "Carregando…",
  "log.time": "Horário",
  "log.start": "Início",
  "log.end": "Fim",
  "log.until": "até",
  "log.estimated":
    "Horário estimado pelas sincronizações com a {{source}}; ajuste se lembrar do real.",
  "log.timerHint": "Fim antes do início conta como o dia seguinte (passou da meia-noite).",
  "log.duration": "Duração",
  "log.hours": "horas",
  "log.minutes": "min",
  "log.day": "Dia",
  "log.today": "Hoje",
  "log.yesterday": "Ontem",
  "log.platform": "Plataforma",
  "log.platformNone": "Não informada",
  "log.platformLast": "A última usada",
  "log.note": "Nota (opcional)",
  "log.notePlaceholder": "Ex.: terminei o palácio 3",
  "log.saving": "Salvando…",
  "log.save": "Salvar",
  "log.submit": "Registrar",
  "log.submitWith": "Registrar {{time}}",

  // Começar a jogar (start-session-dialog)
  "start.title": "Começar a jogar",
  "start.button": "Começar a jogar",
  "start.buttonLabel": "Jogar",
  "start.descPick": "Escolha o jogo e o timer começa a contar.",
  "start.descSuggest": "Diga quanto tempo você tem e o clima: o Zerômetro sugere (ou sorteia).",
  "start.howToPick": "Como escolher",
  "start.tabPick": "Escolher",
  "start.tabSuggest": "Me sugere",
  "start.emptyLibrary": "Sua biblioteca está vazia.",
  "start.search": "Buscar na biblioteca",
  "start.noMatch": "Nenhum jogo com esse nome na biblioteca.",
  "start.runningPick":
    "O timer de {{game}} está ligado: escolher outro jogo encerra e salva essa sessão.",
  "start.runningSuggest":
    "O timer de {{game}} está ligado: jogar outro encerra e salva essa sessão.",
  "start.playingNow": "Jogando agora",
  "start.lastSession": "Última sessão {{date}}",
  "start.addGame": "Adicionar jogo",

  // Onde parou? (session-note-dialog)
  "note.title": "Onde parou?",
  "note.description": "Aparece no card e na página do jogo para você lembrar de onde continuar.",
  "note.descriptionGame":
    "{{game}}: aparece no card e na página do jogo para você lembrar de onde continuar.",
  "note.label": "Onde parou",
  "note.placeholder": "Ex.: Palácio 3, antes do chefe",
  "note.saved": "Anotado onde você parou",
  "note.cancel": "Cancelar",
  "note.skip": "Pular",
  "note.save": "Salvar",

  // Toasts (features/sessions/queries)
  "toast.updated": "Sessão atualizada",
  "toast.saved": "{{time}} de {{game}} registrados",
  "toast.dayTotal": "Total do dia: {{time}}",
  "toast.nowIn": "Agora em {{status}}",
  "toast.whereStopped": "Onde parei?",
  "toast.queued": "{{time}} de {{game}} guardados no aparelho",
  "toast.deleted": "Sessão de {{time}} apagada",
} as const;
