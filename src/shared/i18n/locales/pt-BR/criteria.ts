// Os critérios da avaliação guiada: rótulo, pergunta, o que significa 1 e 7, "por que importa" e
// exemplo. A chave é `<id do critério>.<campo>` (ids em `src/shared/rating-criteria.ts`). O
// inglês tem as mesmas chaves em `../en/criteria.ts`.

export const criteria = {
  "controls.label": "Controles",
  "controls.question": "Os controles respondiam como você queria?",
  "controls.low": "Briguei com os controles o jogo todo",
  "controls.high": "Nem pensava neles, era extensão das mãos",
  "controls.why":
    "Controle é a ponte entre a sua intenção e o que acontece na tela. Quando falha, todo o resto (desafio, imersão) desmorona junto.",
  "controls.example":
    "Celeste acerta: cada morte parece culpa sua, não do pulo. Um jogo de câmera teimosa e comando atrasado fica em 2 ou 3.",

  "goals.label": "Objetivos claros",
  "goals.question": "Você sabia o que fazer e por quê?",
  "goals.low": "Vivia perdido sem saber o próximo passo",
  "goals.high": "Sempre soube o que buscar (mesmo explorando livre)",
  "goals.why":
    "Objetivo claro não é marcador no mapa: é saber o que você quer alcançar. Mesmo num mundo aberto, a vontade de ir até ali precisa estar clara.",
  "goals.example":
    "Breath of the Wild mostra a torre no horizonte e deixa você decidir o caminho. Ficar rodando sem saber para onde ir vale 2.",

  "feedback.label": "Feedback de progresso",
  "feedback.question": "O jogo mostrava que você estava evoluindo?",
  "feedback.low": "Parecia que nada mudava",
  "feedback.high": "Sentia cada avanço (níveis, itens, mapa, habilidades)",
  "feedback.why":
    "Ver o próprio avanço (mapa se abrindo, habilidade nova, número subindo) é o que transforma horas jogadas em sensação de conquista.",
  "feedback.example":
    "Hollow Knight faz cada habilidade nova abrir o mapa que você já conhecia. Um grind sem recompensa visível fica em 2 ou 3.",

  "challenge.label": "Desafio",
  "challenge.question": "A dificuldade estava na medida para você?",
  "challenge.low": "Chato de fácil ou frustrante de difícil",
  "challenge.high": "Sempre no limite certo entre fácil e difícil",
  "challenge.why":
    'O "flow" acontece quando o desafio acompanha a sua habilidade. Fácil demais vira tédio; difícil demais, frustração. Avalie para você, não para a média.',
  "challenge.example":
    "Monster Hunter acerta quando cada caçada exige aprender o monstro; um jogo que você passa sem pensar fica em 2 ou 3.",

  "audiovisual.label": "Visual e som",
  "audiovisual.question": "A arte, a trilha e os efeitos te agradaram?",
  "audiovisual.low": "Feio ou irritante de ouvir",
  "audiovisual.high": "Lindo de ver e de ouvir, marcante",
  "audiovisual.why":
    "Não é sobre gráfico de ponta: é estilo, direção de arte e som que dão identidade ao jogo e ficam na memória.",
  "audiovisual.example":
    "Hades tem arte e trilha que você reconhece em um segundo. Um visual genérico com música que você desliga fica em 3.",

  "technical.label": "Parte técnica",
  "technical.question": "Rodou bem, sem bugs e travamentos?",
  "technical.low": "Bugs, quedas de FPS ou crashes atrapalharam",
  "technical.high": "Liso do começo ao fim",
  "technical.why":
    "Desempenho e estabilidade não fazem um jogo bom, mas podem estragar um ótimo. Avalie como rodou para você, na sua plataforma.",
  "technical.example":
    "Doom Eternal roda liso até em PC modesto. Um lançamento com crash a cada hora e save corrompido vale 1 ou 2.",

  "mastery.label": "Domínio",
  "mastery.question": "Você sentiu que ficou bom no jogo?",
  "mastery.low": "Nunca me senti competente",
  "mastery.high": "Me senti habilidoso, evoluí de verdade",
  "mastery.why":
    "Sentir-se competente é uma das necessidades centrais da motivação (teoria da autodeterminação). É a diferença entre o personagem subir de nível e você subir de nível.",
  "mastery.example":
    "Sekiro: o chefe que parecia impossível vira uma dança. Um jogo em que você vence sem entender como fica em 2 ou 3.",

  "curiosity.label": "Curiosidade",
  "curiosity.question": "O jogo te deixava querendo ver o que vinha depois?",
  "curiosity.low": "Zero vontade de continuar",
  "curiosity.high": '"Só mais uma missão" às 3 da manhã',
  "curiosity.why":
    "A vontade de ver o que vem depois (a próxima área, a próxima carta, o próximo capítulo) é o que faz você voltar ao jogo sem precisar de motivo.",
  "curiosity.example":
    'Balatro e o "só mais uma run". Um jogo que você precisava se forçar a abrir fica em 1 ou 2.',

  "immersion.label": "Imersão",
  "immersion.question": "Você esquecia o mundo real enquanto jogava?",
  "immersion.low": "Ficava olhando o relógio",
  "immersion.high": "Perdia a noção do tempo",
  "immersion.why":
    "Imersão é estar dentro do jogo: o mundo real some e o tempo voa. É um dos sinais mais fortes de que a experiência funcionou.",
  "immersion.example":
    "Red Dead Redemption 2 faz você esquecer que está segurando um controle. Ficar conferindo o celular a cada cinco minutos vale 2.",

  "autonomy.label": "Autonomia",
  "autonomy.question": "Você tinha liberdade para jogar do seu jeito?",
  "autonomy.low": "Trilho, sem escolhas",
  "autonomy.high": "Fazia do meu jeito, escolhas importavam",
  "autonomy.why":
    "Autonomia é sentir que as decisões são suas: estilo de jogo, caminho, build. Um jogo linear pode ir bem aqui se as escolhas que oferece pesarem.",
  "autonomy.example":
    "Baldur's Gate 3 deixa resolver quase tudo de três jeitos. Um corredor com uma única solução para cada sala fica em 2.",

  "meaning.label": "Significado",
  "meaning.question": "O jogo foi importante ou marcante para você?",
  "meaning.low": "Esqueci logo depois",
  "meaning.high": "Vou lembrar por anos",
  "meaning.why":
    "Alguns jogos passam; outros ficam. Significado é o que o jogo deixou em você: um momento, uma ideia, uma fase da vida.",
  "meaning.example":
    "Outer Wilds muda a forma como você pensa sobre jogos. Um passatempo do qual você não lembra o nome uma semana depois vale 1 ou 2.",

  "narrative.label": "Narrativa",
  "narrative.question": "A história e os personagens te prenderam?",
  "narrative.low": "História fraca ou irrelevante",
  "narrative.high": "História e personagens memoráveis",
  "narrative.why":
    'História e personagens dão motivo emocional para seguir. Se o jogo quase não tem história (corrida, puzzle abstrato), use "Não se aplica".',
  "narrative.example":
    "Clair Obscur: Expedition 33 faz você se importar com cada membro da expedição. Diálogos que você pula sem culpa ficam em 2.",

  "social.label": "Social/coop",
  "social.question": "Jogar com/contra outras pessoas foi bom?",
  "social.low": "Multiplayer ruim ou tóxico",
  "social.high": "As melhores partidas foram com outras pessoas",
  "social.why":
    "Do GameFlow: jogar com outras pessoas pode ser o centro da diversão. Ative só em jogos multiplayer ou coop que você jogou assim.",
  "social.example":
    "It Takes Two só existe a dois. Um online cheio de gente tóxica e matchmaking quebrado fica em 1 ou 2.",
} as const;
