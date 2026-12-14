// Textos gerais do site (formatação de datas e prazos, campos de data, botões comuns), em
// português: a fonte da verdade. O inglês fica em `../en/common.ts`, com as mesmas chaves.

export const common = {
  save: "Salvar",
  saving: "Salvando…",

  // O card do jogo (em todas as listas) e o "onde parei".
  "card.myRating": "Sua nota",
  "card.progress": "Progresso em {{name}}, {{target}}",
  "progressTarget.achievements": "das conquistas",
  "progressTarget.main": "da história",
  "progressTarget.extras": "rumo à história + extras",
  "progressTarget.full": "rumo ao 100%",
  "progressTarget.hours": "da meta",
  "progressTarget.none": "",
  "cover.noCover": "Sem capa: {{name}}",
  "lastNote.line": "Onde parei ({{when}}): {{note}}",
  "lastNote.srLabel": "Onde parei: ",
  "lastNote.last": "Última vez ({{when}}):",
  "lastNote.add": "Anotar onde parei",
  "lastNote.edit": "Editar onde parei",

  // Os status da biblioteca, com o mesmo texto em qualquer tela (e no StatusBadge).
  "status.playing": "Jogando",
  "status.endless": "Sem fim",
  "status.finished": "Zerado",
  "status.backlog": "Próximos",
  "status.wishlist": "Desejos",
  "status.paused": "Pausado",
  "status.dropped": "Abandonado",
  "status.archived": "Arquivado",
  "status.postgame": "Pós-jogo",

  "date.placeholder": "dd/mm/aaaa",
  "date.openCalendar": "Abrir calendário",
  "date.required": "Informe a data",
  "date.invalid": "Data inválida: use dd/mm/aaaa",
  "date.afterMax": "A data não pode passar de {{max}}",
  "date.on": "{{label}} em {{date}}",
  "date.undated": "{{label}} (sem data)",
  "date.quarter": "{{quarter}}º tri. {{year}}",

  "countdown.today": "Sai hoje",
  "countdown.tomorrow": "Sai amanhã",
  "countdown.days": "Faltam {{days}} dias",

  "ago.today": "hoje",
  "ago.yesterday": "ontem",
  "ago.days": "há {{count}} dias",
  "ago.weeks": "há {{count}} semanas",
  "ago.months": "há {{count}} meses",
  "ago.years_one": "há 1 ano",
  "ago.years_other": "há {{count}} anos",

  "dayCount.days_one": "1 dia",
  "dayCount.days_other": "{{days}} dias",
  "dayCount.months": "~{{count}} meses",
  "dayCount.years": "~{{years}} anos",

  "duration.min": "Mínimo de {{value}}",
  "duration.max": "Máximo de {{value}}",
  "duration.hours": "horas",
  "duration.minutes": "min",
  "duration.range": "{{description}} De {{min}} a {{max}}.",
  "dialog.close": "Fechar",
} as const;
