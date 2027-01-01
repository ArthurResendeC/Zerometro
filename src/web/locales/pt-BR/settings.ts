// A página de Ajustes: as categorias e os cards que ficam em `features/settings`.

export const settings = {
  title: "Ajustes",
  subtitle: "A sua conta e as preferências do Zerômetro.",
  navLabel: "Categorias dos ajustes",
  saved: "Ajustes salvos",

  "category.account": "Conta",
  "category.account.description": "Nome, avatar, senha e os aparelhos conectados.",
  "category.social": "Social",
  "category.social.description": "Aparecer no grupo e o que os amigos veem do seu perfil.",
  "category.appearance": "Personalização",
  "category.appearance.description": "O idioma, o tema da interface e os sons.",
  "category.game": "Jogo",
  "category.game.description":
    "Aviso de sessão longa, como a biblioteca aparece e como sai a nota das avaliações.",
  "category.sync": "Sincronização",
  "category.sync.description":
    "As contas da Steam e da PlayStation: horas, conquistas, troféus e importação de jogos.",
  "category.admin": "Administração",
  "category.admin.description":
    "Convites, perfis, o mínimo da ofensiva, a PlayStation do servidor e os temas oficiais.",

  "language.title": "🌐 Idioma",
  "language.description": "O idioma do site neste e nos outros aparelhos em que você entrar.",
  "language.auto": "Padrão ({{name}})",
  "language.beta":
    "O inglês ainda está em tradução: algumas telas continuam em português por enquanto.",

  "library.title": "📚 Biblioteca",
  "library.hideArchived": 'Esconder os arquivados em "Todos"',
  "library.hideArchivedHint":
    '"Arquivado" é para o que ficou parado há anos (nem pausa, nem desistência), como os jogos de uma conta antiga. Eles continuam na aba deles e aparecem quando você procura pelo nome. Jogar um arquivado de novo o traz de volta para "Jogando".',
  "library.badges": "Mostrar de onde vem cada jogo",
  "library.badgesHint":
    "Um selo no canto da capa com a conta ligada (Steam, PSN) ou, sem conta, a plataforma em que você joga (Switch, PC…).",

  "streak.title": "🔥 Mínimo por dia para a ofensiva",
  "streak.description":
    "Vale para todos os perfis da instância: um dia só conta na ofensiva de alguém se a pessoa jogar pelo menos isso (somando todos os jogos).",
  "longSession.title": "⏱️ Aviso de sessão longa",
  "longSession.description":
    'Ao parar um timer ligado há mais que isso, o Zerômetro pergunta "jogou tudo isso mesmo?" e deixa corrigir o horário em que você parou.',

  "audio.title": "🔊 Áudio",
  "audio.description":
    "Sons ao começar e parar sessões, zerar jogos e bater marcos, no estilo do seu tema. Ligar, desligar e o volume valem só para este aparelho.",
  "audio.enabled": "Efeitos sonoros",
  "audio.volume": "Volume",
  "audio.list": "Sons",
  "audio.listen": "Ouvir",
  "audio.listenName": "Ouvir: {{name}}",
  "audio.import": "Importar",
  "audio.importName": "Importar um arquivo de som: {{name}}",
  "audio.importHint":
    "Dá para trocar cada som por um arquivo seu (até {{mb}} MB e {{seconds}} segundos). Ele fica só neste navegador, para todos os perfis que entram por aqui, e não vai para o servidor.",
  "audio.remove": "Remover",
  "audio.removeName": "Remover o arquivo de som: {{name}}",
  "audio.importError.size": "O arquivo passa de {{mb}} MB.",
  "audio.importError.length": "O som passa de {{seconds}} segundos.",
  "audio.importError.decode": "Este navegador não conseguiu ler o arquivo como som.",
  "audio.importError.storage": "Não deu para guardar o arquivo neste navegador.",
  "audio.sound.session-start": "Começou a jogar",
  "audio.sound.session-stop": "Parou de jogar",
  "audio.sound.game-finished": "Jogo zerado",
  "audio.sound.streak-milestone": "Marco da ofensiva",
  "audio.sound.goal-reached": "Meta do ano batida",
  "audio.sound.roulette-tick": "Roleta girando",
  "audio.sound.roulette-win": "Roleta escolheu",

  "appearance.title": "🎨 Aparência",
  "appearance.description": "O tema e os sons da sua conta, em todos os aparelhos.",
  "appearance.moreThemes": "Mais temas na loja",
  "appearance.sounds": "Sons",
  "appearance.themeSounds": "Os do tema",
  "appearance.themeOwnSounds": "Os do tema (próprios)",
  "appearance.themePackSounds": "Os do tema ({{pack}})",
  "appearance.fluidMotion": "Animações fluidas nos temas clássicos",
  "appearance.fluidMotionHint":
    "Transições suaves entre telas e janelas, como nos temas modernos. O visual continua pixelado.",
  "appearance.themeEffects": "Efeitos do tema",
  "appearance.themeEffectsHint":
    "A neve se acumula no pé da tela e o cursor (ou o dedo) varre. Desligada, ela só cai no fundo.",
} as const;
