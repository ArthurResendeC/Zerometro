// Os textos da retrospectiva do ano que também saem na imagem do servidor: os títulos e as piadas.
// As piadas têm variantes (`.1`, `.2`…); a semente da retrospectiva escolhe uma, então a tela e a
// imagem dizem a mesma coisa. Os textos só da tela (perguntas, botões) ficam no site.

export const yearRecap = {
  kicker: "Sua retrospectiva",
  title: "Seu {{year}}",
  partial: "Parcial: {{year}} ainda não acabou.",
  "intro.1": "Pegue um lanche: vamos relembrar o seu {{year}} de controle na mão.",
  "intro.2": "Um ano inteiro de jogatina. Bora ver no que deu.",
  "intro.3": "Respira fundo: o seu ano gamer vai passar diante dos seus olhos.",

  // Horas
  "hours.title": "Tempo jogado",
  "hours.days": "{{played}} de {{total}} dias com o controle na mão",
  "hours.run_one": "Maior sequência: {{count}} dia",
  "hours.run_other": "Maior sequência: {{count}} dias seguidos",
  "hours.more": "{{percent}}% a mais que em {{year}}",
  "hours.less": "{{percent}}% a menos que em {{year}}",
  "hours.same": "O mesmo que em {{year}}",
  "hours.first": "Seu primeiro ano no Zerômetro",
  "joke.hours.tiny.1": "Um aquecimento. O controle mal esquentou.",
  "joke.hours.tiny.2": "Pouco tempo, mas tempo bem gasto. A gente acredita.",
  "joke.flights": "Dava para ir de São Paulo a Tóquio de avião {{count}} vezes.",
  "joke.series": "Dava para maratonar {{count}} temporadas de série. Você escolheu bem.",
  "joke.nights": "Equivale a {{count}} noites de 8 horas de sono. Dormir é superestimado.",
  "joke.workweeks": "São {{count}} semanas de trabalho de 40 horas. Só que divertidas.",

  // Ritmo
  "rhythm.title": "Seu ritmo",
  "rhythm.bestMonth": "{{month}} foi o mês mais forte",
  "rhythm.weekday": "Seu dia: {{weekday}}",
  "rhythm.longest": "Maior sessão: {{duration}} de {{game}}",
  "joke.session.marathon": "Sua cadeira pediu aumento.",
  "joke.session.long": "Alguém lembrou de beber água?",
  "joke.session.short": "Sessões curtinhas, vida equilibrada. Quem é você?",
  "joke.dawn": "As corujas mandam lembranças.",
  "joke.morning": "Jogar antes do café? Respeito.",
  "joke.afternoon": "A tarde é sua, e de mais ninguém.",
  "joke.night": "Depois do jantar, o controle. Clássico.",
  "joke.weekend": "Segunda a sexta é só a fila de espera.",

  // Jogos
  "games.title": "Mais jogados",
  "games.count_one": "{{count}} jogo diferente no ano",
  "games.count_other": "{{count}} jogos diferentes no ano",
  "games.first": "Abriu o ano com {{game}}",
  "joke.games.loyal": "{{game}} levou {{share}} do seu tempo. Isso é amor.",
  "joke.games.spread": "Nenhum jogo passou de um terço do tempo. Coração aberto.",

  // Gêneros
  "genres.title": "Gêneros e plataformas",
  "genres.oldest": "O mais antigo: {{game}}, de {{year}}",
  "joke.retro": "Retrô é estilo de vida.",
  "joke.releases_one": "E {{count}} lançamento do próprio ano. Antenado.",
  "joke.releases_other": "E {{count}} lançamentos do próprio ano. Antenado.",

  // Descobertas
  "discoveries.title": "Estreias e retornos",
  "discoveries.new_one": "{{count}} jogo novo",
  "discoveries.new_other": "{{count}} jogos novos",
  "discoveries.back": "{{game}} voltou depois de {{days}} dias",
  "joke.comeback": "Nada como uma segunda chance.",

  // Troféus
  "trophies.title": "Missão cumprida",
  "trophies.finished_one": "{{count}} jogo zerado",
  "trophies.finished_other": "{{count}} jogos zerados",
  "trophies.full_one": "{{count}} com 100%",
  "trophies.full_other": "{{count}} com 100%",
  "trophies.achievements_one": "{{count}} conquista",
  "trophies.achievements_other": "{{count}} conquistas",
  "trophies.rarest": "A mais rara: {{title}} ({{rarity}} dos jogadores)",
  "joke.fast": "Zerou {{game}} em {{percent}} do tempo do IGDB. Speedrunner sem saber?",
  "joke.slow": "{{game}} levou {{percent}} do tempo do IGDB. Sem pressa, explorando cada canto.",
  "joke.noFinish": "Nenhum zerado. A jornada é o que importa, né?",

  // Notas
  "critic.title": "O crítico",
  "critic.count_one": "{{count}} jogo avaliado",
  "critic.count_other": "{{count}} jogos avaliados",
  "critic.average": "Média {{average}}",
  "critic.best": "A maior nota: {{game}} ({{rating}})",
  "critic.worst": "A menor: {{game}} ({{rating}})",
  "joke.critic.soft": "Coração mole: quase tudo ganhou nota alta.",
  "joke.critic.hard": "Crítico exigente. Os estúdios tremem.",
  "joke.critic.fair": "Nem oito nem oitenta.",

  // Compras
  "shopping.title": "A pilha",
  "shopping.bought_one": "{{count}} jogo comprado ou resgatado",
  "shopping.bought_other": "{{count}} jogos comprados ou resgatados",
  "shopping.spent": "{{amount}} gastos",
  "shopping.free_one": "{{count}} de graça",
  "shopping.free_other": "{{count}} de graça",
  "shopping.neverPlayed_one": "{{count}} ainda nem foi aberto",
  "shopping.neverPlayed_other": "{{count}} ainda nem foram abertos",
  "joke.pile": "A pilha agradece a preferência.",
  "joke.backlog": "Comprou {{bought}}, zerou {{finished}}. O backlog manda um abraço.",
  "joke.disciplined": "Comprou e jogou. Disciplina de dar inveja.",

  // Jogo do ano
  "award.title": "Jogo do ano",
  "award.kicker": "E o Zerômetro de Ouro vai para…",
  "award.walkover": "Venceu por W.O.: não teve pra ninguém.",
  "award.none": "Sem jogo do ano eleito (ainda).",

  // Resumo
  "summary.title": "Seu {{year}} em números",
  "summary.hours": "Horas",
  "summary.games": "Jogos",
  "summary.finished": "Zerados",
  "summary.achievements": "Conquistas",
  "summary.genre": "Gênero favorito",
  "summary.sessions": "Sessões",
  "summary.coins": "Moedas",
  "summary.quiz": "Acertou {{score}} de {{total}} no quiz",
  "quiz.perfect": "Você se conhece de cor.",
  "quiz.good": "Conhece bem, mas não decorou.",
  "quiz.meh": "Meio a meio. Normal.",
  "quiz.bad": "Prazer, você. Vocês deviam conversar mais.",

  "empty.title": "Nada por aqui",
  "empty.body": "Nenhuma sessão, zerado ou conquista em {{year}}. Ano que vem tem mais.",
} as const;
