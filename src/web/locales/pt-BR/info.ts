// Como avaliamos (a página de método) e os critérios, em português. Os critérios são os mesmos do
// shared (`rating-criteria.ts`), escritos aqui por id para a página poder ser traduzida.

export const info = {
  "how.title": "Como avaliamos",
  "how.intro":
    'A nota do Zerômetro mede a <strong>sua experiência</strong> com o jogo, não a "qualidade objetiva" dele. Cada critério é uma pergunta de 1 a 7 sobre como o jogo funciona e como você se sentiu; no fim, a nota de coração diz quanto você gostou no geral.',
  "how.base": "A base",
  "how.pxi":
    "<strong>PXI / miniPXI</strong> (Vanden Abeele et al.): mede a experiência do jogador em dois níveis, o <em>funcional</em> (como o jogo funciona) e o <em>psicossocial</em> (como você se sentiu). O miniPXI faz uma pergunta por construto, o que vira um passo por critério aqui. É a base principal.",
  "how.gameflow":
    "<strong>GameFlow</strong> (Sweetser & Wyeth, 2005): oito elementos da diversão (concentração, desafio, habilidades, controle, objetivos claros, feedback, imersão e interação social). Daqui vem o critério opcional Social/coop.",
  "how.pens":
    "<strong>PENS</strong> (Rigby & Ryan): competência, autonomia, relação com os outros, presença e controles intuitivos. Só inspiração.",
  "how.extras":
    "<strong>Extras do Zerômetro</strong>: Narrativa e Parte técnica, que o PXI não cobre.",
  "how.math": "A conta",
  "how.scale": "Cada nota de 1 a 7 vira 0 a 10: (nota − 1) ÷ 6 × 10.",
  "how.calc":
    'A nota calculada é a média ponderada pelos pesos. "Não se aplica" tira o critério da conta e os pesos dos outros se redistribuem.',
  "how.minCriteria":
    "Com menos de {{min}} critérios avaliados não há nota calculada: vale a de coração.",
  "how.blend":
    "A nota final, por padrão, mistura as duas: {{blend}}% calculada e {{rest}}% coração. Dá para usar só uma delas em <link>Ajustes</link>.",
  "how.review":
    "Se a calculada e a de coração ficarem 2 pontos ou mais distantes, o resumo sugere revisar: às vezes um critério ficou fora do lugar, às vezes o coração tem razão.",
  "how.weights":
    "Os pesos usados ficam guardados com a avaliação: mudar os pesos depois não altera notas antigas.",
  "how.types": "Tipos de jogo",
  "how.typesIntro":
    "O tipo é sugerido pelos gêneros do IGDB e ajusta os pesos (dá para trocar ao avaliar).",
  "how.weight": "peso {{weight}}",
  "how.optional": "(opcional)",
  "how.scalePair": "1 = {{low}} · 7 = {{high}}",
  "how.example": "Exemplo:",
  "groups.functional": "Como o jogo funciona",
  "groups.psychosocial": "Como você se sentiu",
  "preset.default.label": "Padrão",
  "preset.default.description": "Os pesos do método, sem ajustes",
  "preset.rpg.label": "RPG / aventura narrativa",
  "preset.rpg.description": "Mais peso para narrativa, significado e imersão",
  "preset.platformer.label": "Plataforma / ação",
  "preset.platformer.description": "Mais peso para controles e desafio; menos para a história",
  "preset.racing_sports.label": "Corrida / esporte",
  "preset.racing_sports.description": "Mais peso para controles e feedback; narrativa começa fora",
  "preset.multiplayer.label": "Multiplayer / live service",
  "preset.multiplayer.description": "Social ativo; mais peso para domínio e autonomia",
  "preset.custom.label": "Personalizado",
  "preset.custom.description": "Pesos ajustados à mão",
  "criteria.controls.label": "Controles",
  "criteria.controls.question": "Os controles respondiam como você queria?",
  "criteria.controls.low": "Briguei com os controles o jogo todo",
  "criteria.controls.high": "Nem pensava neles, era extensão das mãos",
  "criteria.controls.why":
    "Controle é a ponte entre a sua intenção e o que acontece na tela. Quando falha, todo o resto (desafio, imersão) desmorona junto.",
  "criteria.controls.example":
    "Celeste acerta: cada morte parece culpa sua, não do pulo. Um jogo de câmera teimosa e comando atrasado fica em 2 ou 3.",
  "criteria.goals.label": "Objetivos claros",
  "criteria.goals.question": "Você sabia o que fazer e por quê?",
  "criteria.goals.low": "Vivia perdido sem saber o próximo passo",
  "criteria.goals.high": "Sempre soube o que buscar (mesmo explorando livre)",
  "criteria.goals.why":
    "Objetivo claro não é marcador no mapa: é saber o que você quer alcançar. Mesmo num mundo aberto, a vontade de ir até ali precisa estar clara.",
  "criteria.goals.example":
    "Breath of the Wild mostra a torre no horizonte e deixa você decidir o caminho. Ficar rodando sem saber para onde ir vale 2.",
  "criteria.feedback.label": "Feedback de progresso",
  "criteria.feedback.question": "O jogo mostrava que você estava evoluindo?",
  "criteria.feedback.low": "Parecia que nada mudava",
  "criteria.feedback.high": "Sentia cada avanço (níveis, itens, mapa, habilidades)",
  "criteria.feedback.why":
    "Ver o próprio avanço (mapa se abrindo, habilidade nova, número subindo) é o que transforma horas jogadas em sensação de conquista.",
  "criteria.feedback.example":
    "Hollow Knight faz cada habilidade nova abrir o mapa que você já conhecia. Um grind sem recompensa visível fica em 2 ou 3.",
  "criteria.challenge.label": "Desafio",
  "criteria.challenge.question": "A dificuldade estava na medida para você?",
  "criteria.challenge.low": "Chato de fácil ou frustrante de difícil",
  "criteria.challenge.high": "Sempre no limite certo entre fácil e difícil",
  "criteria.challenge.why":
    'O "flow" acontece quando o desafio acompanha a sua habilidade. Fácil demais vira tédio; difícil demais, frustração. Avalie para você, não para a média.',
  "criteria.challenge.example":
    "Monster Hunter acerta quando cada caçada exige aprender o monstro; um jogo que você passa sem pensar fica em 2 ou 3.",
  "criteria.audiovisual.label": "Visual e som",
  "criteria.audiovisual.question": "A arte, a trilha e os efeitos te agradaram?",
  "criteria.audiovisual.low": "Feio ou irritante de ouvir",
  "criteria.audiovisual.high": "Lindo de ver e de ouvir, marcante",
  "criteria.audiovisual.why":
    "Não é sobre gráfico de ponta: é estilo, direção de arte e som que dão identidade ao jogo e ficam na memória.",
  "criteria.audiovisual.example":
    "Hades tem arte e trilha que você reconhece em um segundo. Um visual genérico com música que você desliga fica em 3.",
  "criteria.technical.label": "Parte técnica",
  "criteria.technical.question": "Rodou bem, sem bugs e travamentos?",
  "criteria.technical.low": "Bugs, quedas de FPS ou crashes atrapalharam",
  "criteria.technical.high": "Liso do começo ao fim",
  "criteria.technical.why":
    "Desempenho e estabilidade não fazem um jogo bom, mas podem estragar um ótimo. Avalie como rodou para você, na sua plataforma.",
  "criteria.technical.example":
    "Doom Eternal roda liso até em PC modesto. Um lançamento com crash a cada hora e save corrompido vale 1 ou 2.",
  "criteria.mastery.label": "Domínio",
  "criteria.mastery.question": "Você sentiu que ficou bom no jogo?",
  "criteria.mastery.low": "Nunca me senti competente",
  "criteria.mastery.high": "Me senti habilidoso, evoluí de verdade",
  "criteria.mastery.why":
    "Sentir-se competente é uma das necessidades centrais da motivação (teoria da autodeterminação). É a diferença entre o personagem subir de nível e você subir de nível.",
  "criteria.mastery.example":
    "Sekiro: o chefe que parecia impossível vira uma dança. Um jogo em que você vence sem entender como fica em 2 ou 3.",
  "criteria.curiosity.label": "Curiosidade",
  "criteria.curiosity.question": "O jogo te deixava querendo ver o que vinha depois?",
  "criteria.curiosity.low": "Zero vontade de continuar",
  "criteria.curiosity.high": '"Só mais uma missão" às 3 da manhã',
  "criteria.curiosity.why":
    "A vontade de ver o que vem depois (a próxima área, a próxima carta, o próximo capítulo) é o que faz você voltar ao jogo sem precisar de motivo.",
  "criteria.curiosity.example":
    'Balatro e o "só mais uma run". Um jogo que você precisava se forçar a abrir fica em 1 ou 2.',
  "criteria.immersion.label": "Imersão",
  "criteria.immersion.question": "Você esquecia o mundo real enquanto jogava?",
  "criteria.immersion.low": "Ficava olhando o relógio",
  "criteria.immersion.high": "Perdia a noção do tempo",
  "criteria.immersion.why":
    "Imersão é estar dentro do jogo: o mundo real some e o tempo voa. É um dos sinais mais fortes de que a experiência funcionou.",
  "criteria.immersion.example":
    "Red Dead Redemption 2 faz você esquecer que está segurando um controle. Ficar conferindo o celular a cada cinco minutos vale 2.",
  "criteria.autonomy.label": "Autonomia",
  "criteria.autonomy.question": "Você tinha liberdade para jogar do seu jeito?",
  "criteria.autonomy.low": "Trilho, sem escolhas",
  "criteria.autonomy.high": "Fazia do meu jeito, escolhas importavam",
  "criteria.autonomy.why":
    "Autonomia é sentir que as decisões são suas: estilo de jogo, caminho, build. Um jogo linear pode ir bem aqui se as escolhas que oferece pesarem.",
  "criteria.autonomy.example":
    "Baldur's Gate 3 deixa resolver quase tudo de três jeitos. Um corredor com uma única solução para cada sala fica em 2.",
  "criteria.meaning.label": "Significado",
  "criteria.meaning.question": "O jogo foi importante ou marcante para você?",
  "criteria.meaning.low": "Esqueci logo depois",
  "criteria.meaning.high": "Vou lembrar por anos",
  "criteria.meaning.why":
    "Alguns jogos passam; outros ficam. Significado é o que o jogo deixou em você: um momento, uma ideia, uma fase da vida.",
  "criteria.meaning.example":
    "Outer Wilds muda a forma como você pensa sobre jogos. Um passatempo do qual você não lembra o nome uma semana depois vale 1 ou 2.",
  "criteria.narrative.label": "Narrativa",
  "criteria.narrative.question": "A história e os personagens te prenderam?",
  "criteria.narrative.low": "História fraca ou irrelevante",
  "criteria.narrative.high": "História e personagens memoráveis",
  "criteria.narrative.why":
    'História e personagens dão motivo emocional para seguir. Se o jogo quase não tem história (corrida, puzzle abstrato), use "Não se aplica".',
  "criteria.narrative.example":
    "Clair Obscur: Expedition 33 faz você se importar com cada membro da expedição. Diálogos que você pula sem culpa ficam em 2.",
  "criteria.social.label": "Social/coop",
  "criteria.social.question": "Jogar com/contra outras pessoas foi bom?",
  "criteria.social.low": "Multiplayer ruim ou tóxico",
  "criteria.social.high": "As melhores partidas foram com outras pessoas",
  "criteria.social.why":
    "Do GameFlow: jogar com outras pessoas pode ser o centro da diversão. Ative só em jogos multiplayer ou coop que você jogou assim.",
  "criteria.social.example":
    "It Takes Two só existe a dois. Um online cheio de gente tóxica e matchmaking quebrado fica em 1 ou 2.",
};
