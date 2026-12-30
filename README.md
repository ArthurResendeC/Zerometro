<p align="center">
  <img src="docs/readme/banner.png" alt="Zerômetro: quanto falta pra zerar? Backlog, timer, ofensiva e IA" width="100%">
</p>

<p align="center">
  <b>Português</b> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Bun-1.4-ff7a1a?style=flat-square&labelColor=1c1a29&logo=bun&logoColor=f4ecdc" alt="Bun 1.4">
  <img src="https://img.shields.io/badge/React-TanStack-3ec7e0?style=flat-square&labelColor=1c1a29&logo=react&logoColor=f4ecdc" alt="React + TanStack">
  <img src="https://img.shields.io/badge/SQLite-Drizzle-6bd66b?style=flat-square&labelColor=1c1a29&logo=sqlite&logoColor=f4ecdc" alt="SQLite + Drizzle">
  <img src="https://img.shields.io/badge/IA-MCP-c49bff?style=flat-square&labelColor=1c1a29&logo=anthropic&logoColor=f4ecdc" alt="Servidor MCP">
  <img src="https://img.shields.io/badge/licen%C3%A7a-MIT-ffd23f?style=flat-square&labelColor=1c1a29" alt="Licença MIT">
</p>

Tracker pessoal de jogos: backlog, tempo jogado por dia, ofensiva e estimativa de quanto falta para zerar cada jogo. Também dá para consultar tudo por IA através de um servidor **MCP** ("comecei a jogar", "joguei 2h ontem", "zerei").

> 👥 **Uma instância para você e seus amigos.** Quem sobe a instância é o admin: entra com o token de acesso (`ZEROMETRO_TOKEN`, no `.env`) e convida os amigos por link. Cada um cria o próprio perfil (nome, @apelido, avatar e senha) e tem a própria biblioteca, sessões e conquistas, e todo mundo se compara no [ranking do grupo](#-telas). Não existe um serviço público: suba a sua (veja [Rodando localmente](#-rodando-localmente) e [Deploy](#-deploy-railway)) e chame a turma. Todas as instâncias buildam deste repositório, então cada push na `main` chega a todas.

> 💛 **Um projeto pessoal.** O Zerômetro não tenta competir com as lojas: a Steam já mostra as suas horas e deixa montar listas e organizar a biblioteca. Ele é o hub de jogos que eu sempre quis, feito com muito carinho para resolver as **minhas** necessidades: ver as minhas estatísticas e ter, num lugar só, o que está nas funcionalidades abaixo. Por isso a integração principal é a **Steam**; a **PlayStation** veio como bônus (um amigo precisava, e eu estava curioso), e as outras lojas ficam de fora ([por quê](docs/integracoes.md)).

> 🚧 **Em desenvolvimento.** A seção abaixo separa o que já funciona do que ainda falta.

---

## 📸 Telas

<p align="center">
  <img src="docs/readme/inicio.png" alt="Início: ofensiva de 12 dias, tempo de hoje, médias, gráfico das últimas 8 semanas, heatmap de atividade dos últimos 12 meses, jogos em andamento com barra de progresso, os mais jogados do mês e as listas do IGDB (bem avaliados, em alta e próximos lançamentos)" width="100%">
  <br>
  <sub><b>Início</b> · ofensiva, médias, as últimas 8 semanas, o heatmap do ano, o que está jogando agora (com o timer rodando no topo), os mais jogados do mês e, no fim, o que descobrir no IGDB</sub>
</p>

<p align="center">
  <img src="docs/readme/estatisticas.png" alt="Estatísticas dos últimos 12 meses: heatmap de atividade, gêneros e jogos mais jogados, linha do tempo de cada jogo, média por dia da semana, duração das sessões, hora do dia, recordes, zerados por mês, cada zerado comparado ao tempo da história no IGDB e comprei × zerei com o custo por hora" width="100%">
  <br>
  <sub><b>Estatísticas</b> · últimos 12 meses ou um ano: heatmap, gêneros e jogos mais jogados, linha do tempo, ritmo (dia da semana, hora do dia, duração das sessões), recordes, zerados contra o tempo do IGDB e comprei × zerei</sub>
</p>

<p align="center">
  <img src="docs/readme/perfil.png" alt="Perfil de gamer: a personalidade (o arquétipo, como Aventureiro de longas jornadas, com o porquê), os traços, o que mais valoriza nas avaliações e os favoritos (desenvolvedora, franquia, gênero, modo de jogo e plataforma), por horas jogadas, zerados ou nota média" width="100%">
  <br>
  <sub><b>Perfil de gamer</b> · que tipo de jogador você é: uma personalidade calculada dos seus números (Completista, Autêntico, Coruja…), os traços e os favoritos, por horas, zerados ou nota média</sub>
</p>

<p align="center">
  <img src="docs/readme/grupo.png" alt="Ranking do grupo no mês, por horas: os líderes de cada métrica (mais jogou, mais zerou, mais conquistas, maior ofensiva) e a lista com medalhas, avatar pixel art, dias jogados, zerados, conquistas, ofensiva, barra de horas, o jogo mais jogado ou o que cada um está jogando agora e a conquista mais rara" width="100%">
  <br>
  <sub><b>Grupo</b> · o ranking entre os amigos da instância por horas, zerados, conquistas ou ofensiva, na semana, no mês, no ano ou desde sempre, com quem está jogando agora</sub>
</p>

<p align="center">
  <img src="docs/readme/amigo.png" alt="Perfil de uma amiga do grupo: avatar, totais (jogado, zerados, 100%, conquistas, ofensiva e jogos na biblioteca), o que está jogando e o que zerou por último, com o tipo de conclusão, a data e a nota" width="100%">
  <br>
  <sub><b>Perfil de um amigo</b> · em abas: o resumo (o que está jogando, o que zerou por último, as notas de cada jogo e os totais), as estatísticas (atividade, linha do tempo, ritmo, recordes) e o perfil de gamer. Cada um escolhe nos ajustes, seção por seção, o que os amigos veem; notas das sessões e "onde parei" ficam só com você</sub>
</p>

<p align="center">
  <img src="docs/readme/jogo-sobre.png" alt="Aba Sobre o jogo do Elden Ring: banner, capa, estúdios e plataformas; notas da crítica e do público, tempos para zerar, sinopse, trailer e, ao lado, onde comprar, lançamento por plataforma, português do Brasil, classificação indicativa, temas e links" width="100%">
  <br>
  <sub><b>Sobre o jogo</b> · a página de qualquer jogo do IGDB, na biblioteca ou não: notas, tempos para zerar, sinopse, trailer, imagens, onde comprar, se tem PT-BR, classificação indicativa e jogos relacionados</sub>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/biblioteca.png" alt="Biblioteca em grade de cartuchos, com abas por status e barra de XP de progresso">
      <br><sub><b>Biblioteca</b> · cartuchos por status, com o progresso estimado como barra de XP</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/jogo.png" alt="Aba Meu jogo do Celeste em pós-jogo: selos Pós-jogo e Zerado, tempo jogado contra os tempos do IGDB, barra rumo à meta escolhida (história + extras), a escolha de onde vem o tempo jogado (Sessões ou Steam, com o tempo na Steam e o botão Sincronizar com a Steam), a conclusão registrada e os objetivos (contadores de lados B e morangos, caixinha do capítulo 9)">
      <br><sub><b>Meu jogo</b> · outra aba da página do jogo: tempo jogado contra os tempos do IGDB (pelas sessões ou pela Steam, você escolhe), conclusões (aqui em pós-jogo, rumo aos extras) e objetivos</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/conquistas.png" alt="Aba Conquistas do Celeste: lista da Steam ligada, botão Sincronizar com a Steam, 12 de 32 desbloqueadas, filtros, busca e ordem; conquistas desbloqueadas com ícone, raridade e data, secretas trancadas borradas com Mostrar spoiler">
      <br><sub><b>Conquistas</b> · a lista da Steam ou do RetroAchievements, com raridade; você marca o que já fez (ou sincroniza com a sua Steam), e as secretas ficam borradas até pedir o spoiler</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/registrar-sessao.png" alt="Modal de registrar sessão com jogo, duração, dia e nota">
      <br><sub><b>Registrar sessão</b> · "joguei 1h30 ontem", com atalhos de duração e de dia</sub>
      <br><br>
      <img src="docs/readme/adicionar.png" alt="Busca de jogos no IGDB, mostrando quais já estão na biblioteca">
      <br><sub><b>Adicionar jogo</b> · busca no IGDB, já indicando o que está na biblioteca</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/celular.png" alt="Início e biblioteca no celular">
      <br><sub><b>No celular</b> · o mesmo app, pensado para registrar do sofá</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/entrar.png" alt="Tela de login com @apelido e senha e o link para o admin entrar com o token">
      <br><sub><b>Login</b> · @apelido e senha (o admin também entra com o token da instância); vale 30 dias por aparelho</sub>
      <br><br>
      <img src="docs/readme/ajustes.png" alt="Ajustes na categoria Social: o menu das categorias (conta, social, personalização, jogo, sincronização e administração) e o interruptor Aparecer no grupo, com o que os amigos veem seção por seção">
      <br><sub><b>Ajustes</b> · em categorias: conta, social (o grupo e o que os amigos veem), personalização (tema e sons 8 bits), jogo (ofensiva, sessão longa e notas), sincronização (Steam) e, para o admin, a administração</sub>
    </td>
  </tr>
</table>

<sub>Prints com os dados de exemplo de <code>bun run demo</code>, refeitos com <code>bun run readme:shots</code>. Capas e tempos para zerar: IGDB.</sub>

---

## ✨ Funcionalidades

### Já funciona

- **Perfis por convite:** o admin (quem sobe a instância e entra com o `ZEROMETRO_TOKEN`) cria links de convite, de uso único e válidos por 7 dias, e cada amigo escolhe nome, @apelido, avatar pixel art e senha. Cada perfil tem os próprios dados. O login vale 30 dias por aparelho (renovado com o uso); trocar a senha ou "sair dos outros aparelhos" desconecta o resto, inclusive os conectores de IA, e o admin pode suspender um perfil ou gerar um link de senha nova
- **Grupo:** ranking entre os amigos por horas, zerados (a primeira vez; replays não contam), conquistas e ofensiva, na semana, no mês, no ano ou desde sempre, com o que cada um está jogando agora e a conquista mais rara do período. O perfil de cada amigo tem três abas: o resumo (o que está jogando, o que zerou por último, a nota de cada jogo e os totais), as estatísticas do ano ou dos últimos 12 meses (atividade, gêneros e jogos mais jogados, linha do tempo, ritmo, recordes e, se a pessoa quiser, comprei × zerei) e o perfil de gamer (a personalidade, o que mais valoriza e os favoritos; traços que dependem de notas, compras ou ritmo só aparecem se essas seções também estiverem compartilhadas). Cada um escolhe nos ajustes, seção por seção, o que aparece (tudo ligado, menos o que mostra dinheiro), e a página do jogo mostra quem do grupo também tem o jogo e como está com ele. Notas das sessões e "onde parei" nunca são compartilhados, e quem quiser sai do grupo nos ajustes
- **Biblioteca por status:** jogando, sem fim (multiplayer, live service e outros jogos que não se zeram), zerados, próximos, lista de desejos, pausados, abandonados e arquivados (parados há anos, como os de uma conta antiga: nem pausa nem desistência), ordenada pela última sessão, por quando começou a jogar ou pela sua nota (com o valor num selo no card). Nos ajustes, dá para tirar os arquivados de "Todos" (padrão) e ligar um selo com a conta (Steam, PSN) ou a plataforma de cada jogo
- **Dados do IGDB:** busca de jogos com capa, plataformas, gêneros, ano e tempo para zerar
- **Registro de sessões:** manual ("joguei 2h ontem") ou pelo **timer** ("Comecei a jogar" / "Parei"), que roda no servidor e não se perde ao fechar a aba
- **Onde parei:** ao parar o timer, o aviso oferece anotar onde você parou ("Palácio 3, antes do chefe"). A nota aparece no card e no topo da página do jogo ("Última vez (há 3 dias): …"), para quem joga vários ao mesmo tempo
- **O que jogar agora?:** no botão Jogar, a aba "Me sugere" pergunta quanto tempo você tem (30 min, 1–2h, tarde toda) e o clima (curto, leve, história, desafio, coop) e sugere 3 jogos entre os em andamento, os próximos e os pausados, cada um com o motivo ("dá para zerar hoje: faltam ~40min", "você parou em: …"). O "Sortear" gira uma roleta 8 bits de capas, com som. Roda no aparelho, então funciona offline
- **Previsão do backlog:** quanto falta para zerar o que você está jogando e a fila de Próximos, e quando termina no ritmo das últimas 8 semanas (com uma faixa entre as semanas boas e as fracas e a data de cada jogo). A fila se ordena arrastando: quando um jogo em andamento termina, o primeiro dela entra no lugar. O tempo dos jogos Sem fim fica fora do ritmo, com o quanto você ganharia deixando-os de lado. Com um prazo ("quero zerar em 15 dias"), mostra quanto jogar por dia útil e por dia de fim de semana (o peso do fim de semana vem do seu histórico, e dá para mudar) e se é realista. Dá para escolher quais status entram na conta (só Jogando, Jogando + Próximos, com ou sem os Pausados) sem mudar o status de nenhum jogo, tirar jogos da conta e mirar só a história. Roda no aparelho, então funciona offline
- **Estatísticas:** 🔥 ofensiva atual e recorde (com mínimo diário configurável), hoje, média diária e semanal, gráfico das últimas 8 semanas e heatmap dos últimos 12 meses na tela inicial
- **Recap da semana e do mês** em slides estilo stories (toque para avançar, segure para pausar): tempo jogado comparado ao período anterior, top 5 jogos e gêneros, estreias e jogos retomados, melhor dia e maior sessão, perfil de horário (noturno, matinal, fim de semana…), zerados e a conquista mais rara. Vira imagem para compartilhar (o recap inteiro em stories 9:16 ou paisagem 16:9, ou só o slide que está na tela, em stories; gerada no servidor), com a folha de compartilhar do celular ou download
- **Página de estatísticas** (últimos 12 meses ou um ano): heatmap estilo GitHub, gêneros e jogos mais jogados, linha do tempo (quando você jogou cada jogo, com as pausas de mais de 14 dias e as conclusões), média por dia da semana, hora do dia (sessões de timer), duração das sessões, recordes (maior sessão, melhor dia e semana), zerados por mês (com replays e 100% à parte), seu ritmo comparado ao tempo da história no IGDB e o **comprei × zerei**: comprados contra zerados pela primeira vez a cada mês, quanto gastou, o custo por hora de cada compra e os comprados que nunca jogou. Data, preço, loja e assinatura ficam nos Detalhes do jogo, e o preço nunca entra no recap
- **Avaliação guiada:** um passo por critério, de 1 a 7, sobre como o jogo funciona (controles, objetivos, feedback, desafio, visual e som, parte técnica) e como você se sentiu (domínio, curiosidade, imersão, autonomia, significado, narrativa e, opcional, social/coop), com "por que isso importa?", exemplo e as notas que você deu no mesmo critério em jogos recentes para calibrar. No fim, a nota de coração e o resumo com radar, a nota calculada (média ponderada, com pesos por tipo de jogo sugeridos pelos gêneros do IGDB e ajustáveis), a de coração e a final, e um aviso quando as duas divergem. Base no miniPXI e no GameFlow (página "Como avaliamos"); uma avaliação por playthrough, e "só quero dar uma nota" para o atalho
- **Perfil de gamer:** que tipo de jogador você é. Uma personalidade calculada dos seus números (23 arquétipos, como Hardcore Gamer, Completista, Explorador, Autêntico, Nostálgico, Coruja, Maratonista ou Caçador de promoções), com o fato que a explica e até 3 traços, e os seus favoritos calculados pela biblioteca inteira: desenvolvedoras (só quem desenvolveu: as publishers, que se repetem por região, ficam de fora), franquias mais jogadas, gêneros, modos de jogo e plataformas, ordenados por horas jogadas, zerados ou nota média, e o que você mais valoriza (a média de cada critério das avaliações). Os metadados vêm do IGDB e são buscados de novo sozinhos para os jogos antigos
- **Página de cada jogo**, na biblioteca ou não, com as abas **Sobre o jogo** (banner, notas da crítica e do público, tempos para zerar, sinopse, trailer, imagens, onde comprar, lançamento por plataforma, português do Brasil, classificação indicativa e jogos relacionados para ir de jogo em jogo), **Meu jogo** (tempo jogado, progresso, conclusões, objetivos, sessões e detalhes) e **Conquistas**
- **Descobrir na tela inicial:** listas do IGDB com os lançamentos bem avaliados, os jogos em alta e os próximos lançamentos, atualizadas uma vez por dia, com botão de adicionar (próximos ou desejos) e o status dos que já estão na biblioteca
- **Tempo para zerar e meta da barra:** história, história + extras e 100% pelo IGDB. Cada jogo tem uma meta para a barra de progresso: as conquistas desbloqueadas (padrão quando o jogo segue uma lista da Steam/RA), a história (padrão dos demais), + extras, 100%, um alvo seu em horas ("500h de Tarkov") ou sem barra (padrão dos jogos sem fim sem conquistas). A barra só enche quando você marca a conclusão da meta, mesmo zerando antes do tempo do IGDB, e passar do tempo estimado sem zerar fica em 99%
- **Plataforma e emulação:** a plataforma é o console da versão jogada, e "Emulado em" diz onde rodou (PC, Android, Steam Deck ou outro). O perfil separa "Switch (emulado no PC)" do Switch nativo, e o "o que jogar agora?" filtra pelo aparelho onde roda
- **Conclusões e pós-jogo:** "zerei" é separado do status. Registre a história, a história + extras ou o 100% (com data, inclusive replays); um jogo zerado que você continua jogando fica em "Jogando" com o selo de zerado e o rótulo **Pós-jogo** (com filtro na biblioteca), e, para mirar o próximo nível, é só trocar a meta da barra
- **Objetivos por jogo:** caixinhas ou contadores ("900 sementes Korok") com barra geral; concluir o último sugere marcar o jogo como 100%
- **Conquistas da Steam e do RetroAchievements** (opcional, com a chave de cada um): a lista oficial do jogo, com ícone, descrição, raridade ("8% dos jogadores") e pontos do RA, e você marca o que já conseguiu. A da Steam é achada sozinha pelo IGDB; a do RA, pelo nome nos consoles do jogo (você confirma) ou colando o link. Secretas ficam borradas até pedir o spoiler; filtros, busca e ordem por raridade; completar a lista sugere marcar o 100%
- **Sincronizar com a sua Steam** (opcional): conecte o perfil nos Ajustes (só a URL, sem senha; os detalhes de jogos precisam estar públicos) e traga as conquistas que você já desbloqueou, com a data de verdade, e as horas de cada jogo. Sincroniza sozinho quando você abre o app e de meia em meia hora no servidor (no máximo a cada 30 min, e só nos jogos que você jogou desde a última vez), e há um botão por jogo e "Sincronizar tudo" para fazer na hora. Só adiciona desbloqueios, nunca desmarca o que você marcou
- **Importar a biblioteca da Steam:** "Importar jogos" nos Ajustes mostra os jogos da sua conta que ainda não estão aqui, com os que têm horas já marcados e o status sugerido (jogou nas últimas 2 semanas → Jogando; senão, Próximos). Eles entram com o tempo da Steam e as conquistas. O que ficar desmarcado vai para os ignorados e não volta marcado
- **Tempo jogado: sessões ou contas ligadas, você escolhe por jogo.** No controle manual valem as sessões mais o tempo antes do Zerômetro; com as contas, vale o total da Steam (e o da PlayStation, se o jogo estiver nas duas, somados). O tempo das contas fica guardado à parte, e as sessões continuam contando na ofensiva e nas estatísticas nos dois casos
- **Horas da Steam viram sessões:** a Steam só informa o total de cada jogo, então o que já estava lá na primeira sincronização (ou na importação) fica como tempo antes do Zerômetro. Daí em diante, nos jogos que usam o tempo da Steam, o que você jogou desde a última sincronização vira uma sessão "Steam" no dia em que jogou (sincronizações seguidas, com o jogo aberto, viram uma sessão só, com início e fim aproximados), e entra na ofensiva, no heatmap, nas estatísticas e nos objetivos. O timer e os registros manuais do jogo têm prioridade (são descontados, para não contar duas vezes) e, com o timer rodando no jogo, a Steam espera ele parar
- **PlayStation (bônus, opcional):** com o PSN ID (sem senha), traz os troféus que você já ganhou, com a data, e as horas dos jogos de PS4 e PS5; importa os jogos da conta (quem não joga há mais de um ano vem sugerido como arquivado) e sincroniza de meia em meia hora, como a Steam. Usa uma API não oficial e depende do admin renovar a credencial de tempos em tempos: veja [PlayStation (bônus)](#-playstation-bônus)
- **Tempo jogado antes do Zerômetro:** para jogos que você já vinha jogando ("tenho 39h de Witcher 3"), sem inventar sessões; conta no total e no progresso do jogo, mas não na ofensiva nem nas médias
- **Jogado em outra plataforma:** nos jogos que usam o tempo da Steam/PlayStation, um campo para somar o que você jogou fora delas (ex.: 26h30 antes de comprar na Steam); também não conta na ofensiva nem nas médias
- **Instalável como app** (PWA) no computador (Chrome, Edge, Safari) e no celular, com janela própria, atalhos no ícone e um aviso com o passo a passo de cada navegador
- **Funciona sem internet:** o app abre offline com os dados já vistos neste aparelho (só leitura), e registrar sessão, "Comecei", "Parei" e trocar de jogo vão para uma fila no aparelho com o horário real. Quando a conexão volta, a fila é enviada em ordem e sem duplicar (mesmo com várias abas); o cabeçalho mostra o que está pendente e, se o servidor recusar algo (ex.: o timer já tinha começado em outro aparelho), o motivo, com a opção de descartar
- **Efeitos sonoros 8 bits** (desligados por padrão): ao começar e parar sessões, zerar jogos e bater marcos da ofensiva, com volume nos ajustes
- **Servidor MCP** em `/mcp` com OAuth próprio (conector do claude.ai, Claude Code): cada amigo aprova com o próprio @apelido e senha e a IA só vê os dados dele, com tools de leitura e de escrita (timer, sessões, adicionar jogo, status, conclusões e objetivos) e do grupo ("quem jogou mais este mês?")
- **Extensão do Raycast:** ligar e parar o timer pelo teclado, com o tempo rodando na barra de menus, adicionar jogos pelo IGDB, a biblioteca por status e a previsão do backlog. Cada amigo entra com o próprio @apelido e senha. Veja [docs/raycast.md](docs/raycast.md)
- **Deploy na Railway** como código (`.railway/railway.ts`) + imagem Docker

### Ainda falta

- [x] ~**Tools de edição e remoção no MCP** (editar/apagar sessão, editar/remover jogo, com confirmação)~
- [x] ~Tela inicial com listas do IGDB: lançamentos bem avaliados, em alta e próximos lançamentos~
- [x] ~Página própria para jogos do IGDB, inclusive os que ainda não estão na biblioteca~
- [x] ~Heatmap anual estilo GitHub e gráficos com Recharts~
- [x] ~Previsão do backlog ("no seu ritmo, você termina a fila em março")~
- [ ] Recomendações a partir dos jogos que você zerou e gostou
- [x] ~Backup do SQLite (Litestream para um bucket S3/R2)~
- [x] ~PWA (instalar no computador e no celular)~
- [x] ~Registrar sessões offline e sincronizar quando a conexão voltar~
- [x] ~Recap da semana e do mês em slides~
- [x] ~Recap como imagem para compartilhar (stories 9:16 e 16:9)~
- [x] ~Imagem de cada slide do recap~
- [x] Retrospectiva do ano: um quiz para adivinhar os próprios números, piadas pelo caminho e o jogo do ano eleito num mata-mata (fica no perfil, na página do jogo e para o grupo), com imagem para compartilhar
- [x] ~Uma instância para o grupo de amigos: perfis por convite e ranking~
- [x] ~Sincronização de tempo jogado da Steam~
- [x] ~Conquistas da Steam e do RetroAchievements (lista da fonte, marcadas à mão)~
- [x] ~Sincronizar conquistas e horas com o perfil da Steam~
- [x] ~Sincronizar com a Steam sozinho ao abrir o app~
- [x] ~Importar a biblioteca da Steam~
- [x] ~Horas da Steam viram sessões (ofensiva e estatísticas)~
- [x] ~Troféus e horas da PlayStation (bônus)~
- Outras lojas (GOG, Epic, Battle.net): fora do escopo, veja [o porquê e o que seria preciso](docs/integracoes.md)

---

## 🧱 Stack

| Camada                          | Tecnologia                                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Runtime                         | [Bun](https://bun.sh)                                                                                              |
| API                             | [Hono](https://hono.dev)                                                                                           |
| Banco                           | SQLite (`bun:sqlite`) + [Drizzle ORM](https://orm.drizzle.team)                                                    |
| Frontend                        | React + TypeScript                                                                                                 |
| Rotas / dados / forms / tabelas | [TanStack](https://tanstack.com) Router, Query, Form e Table                                                       |
| UI                              | [shadcn/ui](https://ui.shadcn.com) + Tailwind CSS                                                                  |
| Estado de UI                    | Zustand                                                                                                            |
| Validação                       | Zod (compartilhado entre API, frontend e MCP)                                                                      |
| Acesso                          | Perfis por convite com senha (argon2id) + cookie assinado; token do admin; OAuth 2.1 próprio para o MCP            |
| IA                              | [Model Context Protocol](https://modelcontextprotocol.io) (Streamable HTTP)                                        |
| Dados de jogos                  | [IGDB API](https://api-docs.igdb.com)                                                                              |
| Conquistas                      | [Steam Web API](https://steamcommunity.com/dev) e [RetroAchievements API](https://api-docs.retroachievements.org)  |
| Backup                          | [Litestream](https://litestream.io) para um bucket S3 (Railway, R2…)                                               |
| Imagem do recap                 | [Satori](https://github.com/vercel/satori) (JSX → SVG) + [resvg](https://github.com/yisibl/resvg-js) (wasm, → PNG) |

Um único processo Bun serve a API, o servidor MCP e o frontend.

```
src/
  server/
    routes/    # REST (/api/*) consumido pelo frontend
    mcp/       # servidor MCP (/mcp) e as tools
    oauth/     # servidor OAuth do MCP (registro, autorização com @apelido e senha, tokens)
    services/  # regras de negócio, usadas por REST e MCP
    db/        # schema e migrations
  web/         # SPA React
  shared/      # schemas Zod e tipos compartilhados
```

---

## 🚀 Rodando localmente

### Pré-requisitos

- [mise](https://mise.jdx.dev): instala as versões certas do Bun, Node, oxlint e oxfmt e centraliza as variáveis de ambiente no `mise.toml`; as tarefas são scripts do `package.json` (`bun run <script>`)
- Credenciais do IGDB: crie um app no [Twitch Developer Console](https://dev.twitch.tv/console/apps) para obter `client_id` e `client_secret`

### Passos

```bash
git clone https://github.com/ArthurResendeC/Zerometro.git zerometro
cd zerometro
mise trust && mise install   # Bun e Node nas versões do mise.toml
bun install                  # dependências
cp .env.example .env         # preencha as credenciais do IGDB
bun run token >> .env        # gera o ZEROMETRO_TOKEN (com ele você entra como admin)
bun run db:migrate
bun run dev                  # http://localhost:3000
```

Depois de entrar com o token, defina a sua senha em **Ajustes → Sua conta** e convide os amigos em **Pessoas**. Para ver o grupo com dados, `bun run demo` cria três amigos de exemplo (`@bia`, `@caio` e `@duda`, senha `demo-senha`).

Outras tarefas (`bun run` lista todas):

| Tarefa                                | O que faz                                                                                                                          |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `bun run check`                       | formatação + lint + typecheck + testes + knip (código e dependências sem uso)                                                      |
| `bun run test`                        | testes de unidade e de servidor (`tests/`, sem navegador)                                                                          |
| `bun run test:e2e`                    | testes no navegador (`tests/e2e`): sobe o servidor num banco novo e usa o Chrome                                                   |
| `E2E_HEADED=1 bun test tests/e2e/…`   | os mesmos testes com a janela do Chrome aberta e os passos mais lentos (`E2E_SLOWMO` em ms), para ver o que eles fazem             |
| `bun run token`                       | gera um token de acesso novo                                                                                                       |
| `bun run fmt` / `bun run lint:fix`    | formata (oxfmt) e corrige lint (oxlint)                                                                                            |
| `bun run build` / `bun run start`     | build de produção em `dist/` e execução                                                                                            |
| `bun run db:generate`                 | gera migration a partir do schema                                                                                                  |
| `bun run db:studio`                   | abre o Drizzle Studio                                                                                                              |
| `bun run mcp:inspect`                 | abre o MCP Inspector                                                                                                               |
| `bun run igdb:smoke [termo]`          | testa busca e tempo para zerar no IGDB real                                                                                        |
| `bun run achievements:smoke [perfil]` | testa as conquistas na Steam e no RA (e a sincronização, com um perfil da Steam)                                                   |
| `bun run psn:smoke [<PSN ID>]`        | testa a PSN real com o `PSN_NPSSO` do `.env` (só para desenvolvimento)                                                             |
| `bun run psn:demo`                    | sobe um demo com a biblioteca e os troféus da PSN em `data/psn-demo.db`                                                            |
| `bun run demo`                        | sobe com dados de exemplo em `data/demo.db` (com três amigos no grupo)                                                             |
| `bun run demo:capture`                | congela as páginas de jogo do demo (IGDB real)                                                                                     |
| `bun run demo:capture-achievements`   | congela as conquistas do demo (Steam real)                                                                                         |
| `bun run readme:shots [telas]`        | refaz os prints do README num demo novo (precisa de um Chromium headless); `--lang en` para os do [README em inglês](README.en.md) |
| `bun run icons`                       | gera os ícones PNG do app (PWA e iOS)                                                                                              |

### Variáveis de ambiente

Os padrões ficam no `[env]` do `mise.toml`; valores locais e segredos vão no `.env` (carregado pelo mise, não versionado).

| Variável                                | Descrição                                                                                                                                                      |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `IGDB_CLIENT_ID` / `IGDB_CLIENT_SECRET` | Credenciais do app na Twitch                                                                                                                                   |
| `STEAM_WEB_API_KEY`                     | Chave da Steam Web API ([pedir aqui](https://steamcommunity.com/dev/apikey)). Opcional: sem ela, a Steam some das conquistas e da sincronização                |
| `RA_API_KEY`                            | Chave da API do RetroAchievements (no site: Settings → Keys). Opcional, idem                                                                                   |
| `ZEROMETRO_TOKEN`                       | Token do admin: entra como admin, aprova conectores MCP e vale como Bearer na API (pelo menos 32 caracteres; `bun run token`). Obrigatório                     |
| `SESSION_SECRET`                        | Chave que assina os logins e os conectores MCP (ex.: `openssl rand -hex 32`). Opcional: sem ela, vem do `ZEROMETRO_TOKEN`, e trocar o token desloga todo mundo |
| `PUBLIC_URL`                            | URL pública do site (padrão: domínio da Railway ou `http://localhost:$PORT`)                                                                                   |
| `DATABASE_PATH`                         | Caminho do arquivo SQLite (padrão: `data/zerometro.db` na raiz do projeto)                                                                                     |
| `PORT`                                  | Porta do servidor (padrão: `3000`)                                                                                                                             |
| `TZ`                                    | Fuso usado nas estatísticas (padrão: `America/Sao_Paulo`)                                                                                                      |
| `ZEROMETRO_DOMAIN`                      | Só no deploy: domínio próprio da sua instância na Railway (ver [Deploy](#-deploy-railway))                                                                     |
| `ZEROMETRO_VOLUME_REGION`               | Só no deploy: região do volume do SQLite (padrão: `us-west2`)                                                                                                  |
| `ZEROMETRO_BACKUP`                      | Só no deploy: onde fica o backup do banco (ver [Backup](#backup-do-banco))                                                                                     |

---

## 🤖 Usando com IA (MCP)

O Zerômetro expõe um servidor MCP em `/mcp` (Streamable HTTP), com dois jeitos de autenticar:

- **OAuth 2.1** (para o claude.ai, que só conecta assim): o conector se registra sozinho, abre a página `/authorize` da instância e você aprova com o seu @apelido e senha (o admin também pode deixar o @apelido vazio e usar o `ZEROMETRO_TOKEN`). O conector recebe tokens próprios (1h, renovados sozinhos por até 30 dias de inatividade) e só enxerga os dados de quem aprovou; a senha nunca sai do navegador.
- **O `ZEROMETRO_TOKEN` como Bearer** (só o admin), para clientes configurados à mão.

**Por que pedir a senha no OAuth:** o registro de conectores (`/register`) é aberto, como o protocolo exige, então qualquer pessoa que descubra a URL consegue iniciar uma conexão. É na página `/authorize` que a instância confere quem está aprovando e de qual perfil são os dados. Sem essa checagem, um estranho poderia conectar o próprio claude.ai à sua biblioteca.

**Conectar no claude.ai:** Configurações → Conectores → Adicionar conector personalizado → URL `https://<seu-domínio>/mcp` → Conectar → seu @apelido e senha. Cada amigo conecta o próprio claude.ai na mesma URL. O site precisa estar acessível pela internet (o claude.ai conecta a partir dos servidores da Anthropic).

**Claude Code** (OAuth, abre o navegador para aprovar):

```bash
claude mcp add --transport http zerometro https://<seu-domínio>/mcp
```

Ou, para o admin, com o token direto, sem passar pelo navegador:

```bash
claude mcp add --transport http zerometro https://<seu-domínio>/mcp \
  --header "Authorization: Bearer $ZEROMETRO_TOKEN"
```

Por segurança, o OAuth só devolve a pessoa para o claude.ai, para endereços locais (`localhost`, usado pelo Claude Code e pelo MCP Inspector) e para o endereço fixo do Raycast, usado pela [extensão](docs/raycast.md). Trocar a senha ou "sair dos outros aparelhos" desconecta os conectores daquele perfil; sem `SESSION_SECRET`, trocar o `ZEROMETRO_TOKEN` desconecta os de todo mundo.

**Tools disponíveis (leitura):** `search_igdb`, `get_feeds` (as listas da tela inicial: bem avaliados, em alta e próximos), `list_library` (com filtro de pós-jogo e ordenação por última sessão, início ou nota), `get_game` (com conclusões, objetivos e conquistas), `list_objectives`, `list_achievements` (secretas sem spoiler, a menos que peça), `get_stats`, `get_wallet` (o saldo de moedas e os últimos lançamentos), `get_period_stats` (um ano ou os últimos 12 meses: gêneros, horários, recordes, zerados e comprei × zerei), `get_timeline` ("quando eu larguei o Persona?": os trechos jogados, as pausas e as conclusões de cada jogo), `get_profile` (o perfil de gamer e a personalidade: "que tipo de jogador eu sou?", "que franquia eu mais joguei?"), `get_rating_template` e `get_rating` (os critérios da avaliação guiada e a avaliação de um jogo), `suggest_next` ("tenho meia hora, o que eu jogo?", com sorteio opcional), `forecast_backlog` ("quando eu termino meu backlog?", "quero zerar tudo em 15 dias, quanto preciso jogar?": a data no seu ritmo, com a faixa e a de cada jogo, e o plano por dia útil e fim de semana), `get_queue` (a fila de Próximos), `get_recap` (a semana ou o mês, e a imagem para compartilhar com `image: true`: a geral ou, com `slide`, a de um slide), `get_year_recap` ("como foi meu 2026?": a retrospectiva do ano, com os candidatos e o jogo do ano), `list_sessions`, `get_active_session`, `list_steam_import` e `list_psn_import` (os jogos das contas que ainda não estão na biblioteca), e as do grupo: `get_group_leaderboard` ("quem jogou mais este mês?", "quem zerou mais este ano?") e `get_friend_profile` (o perfil de um amigo pelo @apelido, sem preços nem notas das sessões). O jogo pode ser passado pelo id ou pelo nome (sem diferenciar acentos); se o nome for ambíguo, a tool devolve as opções.

**Tools de escrita:** `set_game_of_year` ("meu jogo do ano de 2026 é o Hades", entre os candidatos do ano), `set_queue_position` ("o próximo que vou jogar é o Hollow Knight"), `start_session` / `stop_session` (o mesmo timer do site, com a nota de onde parou), `set_session_note` ("anota que parei no Palácio 3"), `log_session` (sessão já jogada, ex.: "joguei 2h ontem"), `update_session` ("a sessão de ontem foi 1h, não 2h", "comecei às 22h30"), `delete_session` ("apaga a sessão duplicada de ontem"), `add_game` (pelo igdbId achado com `search_igdb`, opcionalmente com o tempo já jogado), `set_status`, `set_prior_playtime` (tempo jogado antes do Zerômetro, ex.: "já tenho 39h de Witcher 3"), `set_outside_playtime` (tempo jogado em outra plataforma, somado ao total das contas ligadas), `set_purchase` ("comprei o Hades na Steam por 47,49 ontem", "peguei no Game Pass"), `set_platform` ("estou jogando o Zelda emulado no PC"), `set_progress_goal` ("minha meta no Tarkov é 500h", "quero fazer o 100% do Hollow Knight"), `mark_completed` ("zerei o Ocarina mas vou continuar jogando", "platinei"), `add_objective` ("adiciona o objetivo 900 sementes Korok no BotW") `update_objective` ("peguei mais 10 sementes"), `link_achievement_set` (liga a lista da Steam pelo IGDB; no RA devolve as opções para escolher) `set_achievement` ("peguei a conquista Farewell do Celeste", pelo nome aproximado), `sync_steam` ("sincroniza minhas conquistas do Celeste com a Steam", ou todos os jogos), `import_steam_games` ("importa da Steam os jogos que joguei este ano", com os appIds de `list_steam_import`), `link_psn` ("meu PSN ID é fulano_123"), `sync_psn` ("sincroniza meus troféus da PlayStation"), `import_psn_games` (com os conceptIds de `list_psn_import`; "arquiva os que não jogo há anos") e `set_playtime_source` ("usa o tempo da Steam no Hades") e `rate_game` ("avalia comigo o Expedition 33": a IA pergunta um critério por vez antes de salvar; "dá 8 pro Hades" vira a nota rápida). As que apagam (`remove_completion`, `delete_objective`, `delete_session`) só executam com `confirm: true`; sem isso, mostram o que seria apagado. Tudo fica no histórico de atividade com actor `mcp`.

**Planejadas:** `update_session`, `update_game_entry`, `remove_game`, `delete_session`. As destrutivas só vão executar com confirmação explícita.

Para inspecionar localmente: `bun run mcp:inspect` e aponte para `http://localhost:3000/mcp`.

---

## ⚡ Raycast

A extensão do [Raycast](https://www.raycast.com) (em [`raycast/`](raycast)) leva o dia a dia para o teclado:

- **Start Session**, **Stop Session** e o timer na barra de menus (**Current Session**);
- **Add Game** pelo IGDB;
- a **Search Library**, a biblioteca por status, com detalhes, mudança de status e conclusão;
- **Forecast Backlog**, a mesma previsão do site.

Ela usa a API do site, então tudo aparece na hora nos outros aparelhos. Cada amigo entra com o próprio @apelido e senha, pela mesma página de aprovação do MCP.

```sh
cd raycast && npm install --include=dev && npm run dev
```

Depois, no Raycast, preencha o endereço da instância. O passo a passo, os atalhos e os problemas comuns estão em [docs/raycast.md](docs/raycast.md).

---

## 🎮 PlayStation (bônus)

A integração com a PlayStation é um extra, não o foco: usa uma **API não oficial** da Sony (a mesma do app da PlayStation), que pode mudar ou fechar sem aviso. Se isso acontecer, só a sincronização da PSN para, e o resto do app segue funcionando. Os detalhes e os riscos estão em [docs/integracoes.md](docs/integracoes.md).

**Para o admin (uma vez):**

1. Crie uma conta da PSN **só para o Zerômetro**. Não use a sua: todas as chamadas saem dela, e o token dela vale como a senha.
2. Entre no [playstation.com](https://www.playstation.com) com essa conta e, no mesmo navegador, abra `https://ca.account.sony.com/api/v1/ssocookie`. Copie o `npsso` (64 caracteres).
3. Cole em **Ajustes → Administração → PlayStation do servidor**. O NPSSO fica cifrado no banco (com a `SESSION_SECRET`, ou o `ZEROMETRO_TOKEN`) e nunca volta para a tela. Não é variável de ambiente, e a Railway não muda.
4. O cartão mostra o PSN ID da conta do servidor. Quem usa privacidade "Somente amigos" manda um pedido de amizade para ela, e você aceita.

O NPSSO vale algumas semanas ou poucos meses. Enquanto ele vale, o servidor renova o acesso sozinho; quando vence (ou se você sair dessa conta no playstation.com), a sincronização para **para todo mundo**, e o cartão avisa. Aí é repetir os passos 2 e 3. É o principal motivo de a PSN ser um bônus: depende de o admin estar por perto.

**Para cada amigo:** em **Ajustes → Sincronização → PlayStation**, digite o PSN ID (sem senha). No console ou no app da PlayStation, em Configurações → Usuários e contas → Privacidade, deixe "Jogos" e "Troféus" como "Qualquer um" ou, com "Somente amigos", seja amigo da conta do Zerômetro. Depois, "Importar jogos" mostra os da conta que ainda não estão na biblioteca, e o servidor sincroniza de meia em meia hora. A primeira sincronização lê todas as listas de troféus e pode levar alguns minutos.

---

## 🙏 Créditos

- Dados de jogos e tempos para zerar fornecidos pelo [IGDB](https://www.igdb.com)
- Conquistas (nomes, descrições, ícones e raridade) da [Steam](https://store.steampowered.com) e do [RetroAchievements](https://retroachievements.org), mostradas direto dos servidores deles, com link para a página do jogo na fonte. O Zerômetro só mostra metadados: nada de ROMs, hashes ou emuladores
- Na sincronização com a Steam, a instância guarda só o seu SteamID público, o nome e o avatar do perfil, os desbloqueios e as horas por jogo, no próprio banco, além de quando foi a última sincronização automática e o erro dela, se houver, e os apps que você ignorou ao importar. "Desconectar" nos Ajustes apaga o perfil e esse estado (o que já foi sincronizado fica)
- Troféus e horas da PlayStation lidos da PSN da Sony, por uma API não oficial. A instância guarda o PSN ID, o accountId, o avatar, os troféus ganhos e as horas por jogo, além do estado da última sincronização e dos jogos ignorados. "Desconectar" apaga o PSN ID e esse estado (o que já foi sincronizado fica)
- O servidor OAuth do MCP (`src/server/oauth/`) foi adaptado do [my-scratchpad](https://github.com/Levieber/my-scratchpad) (MIT)
- Projeto pessoal, sem afiliação com IGDB, Twitch, Valve, RetroAchievements, Sony ou qualquer publisher

---

## 📄 Licença

[MIT](./LICENSE)

---

## 🚀 Deploy (Railway)

O admin sobe **uma** instância para o grupo, no próprio projeto da Railway e com os próprios segredos, e convida os amigos. Outras turmas podem subir as suas: todas buildam do mesmo repositório, então um push na `main` daqui chega a todas. A infraestrutura está em [`.railway/railway.ts`](.railway/railway.ts) ([IaC da Railway](https://docs.railway.com/infrastructure-as-code)): um serviço `web` buildado pelo [`Dockerfile`](Dockerfile) a partir da `main` no GitHub, com um volume em `/data` para o SQLite (uma réplica só). As migrations rodam no boot do servidor, porque o volume não fica montado no build nem no pre-deploy.

O que muda de uma instância para outra **não fica no código**: o `railway.ts` lê do ambiente de quem roda o plan/apply (o mise carrega o seu `.env`):

| Variável                  | Para quê                                                                                                         |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `ZEROMETRO_DOMAIN`        | Domínio próprio (ex.: `zerometro.exemplo.com`). Opcional: sem ele, a instância usa o domínio gerado pela Railway |
| `ZEROMETRO_VOLUME_REGION` | Região do volume (padrão: `us-west2`). Só mude se o seu volume já existe em outra região                         |
| `ZEROMETRO_BACKUP`        | Backup do banco: `railway` (padrão, cria um bucket da Railway), `externo` (R2 ou outro S3) ou `desligado`        |
| `ZEROMETRO_BACKUP_REGION` | Região do bucket da Railway: `sjc`, `iad` (padrão), `ams` ou `sin`. Não muda depois de criado                    |
| `TZ`                      | Fuso da instância (padrão do `mise.toml`: `America/Sao_Paulo`)                                                   |

Testar a imagem localmente (precisa do Docker):

```sh
bun run docker:run   # builda e sobe em http://localhost:3000 com os segredos do .env
```

Primeiro deploy (precisa de acesso de colaborador ao repositório e do [app da Railway no GitHub](https://docs.railway.com/guides/github-autodeploys) com acesso a ele):

```sh
railway login
railway init --name zerometro      # cria o SEU projeto e vincula esta pasta (ou: railway link)

# (opcional) domínio próprio: no .env
echo 'ZEROMETRO_DOMAIN=zerometro.exemplo.com' >> .env

bun run deploy:plan               # confere o que vai ser criado
bun run deploy:apply              # cria o serviço, o volume, o bucket do backup e o domínio próprio

# Segredos (uma vez; o railway.ts usa preserve() e nunca guarda valores).
# O token de produção é o que você vai digitar para entrar como admin: guarde num gerenciador de senhas.
railway variable set --service web "$(bun run --silent token)" --skip-deploys
# Chave dos logins: com ela, trocar o token não desloga os amigos.
railway variable set --service web SESSION_SECRET="$(openssl rand -hex 32)" --skip-deploys
railway variable set --service web IGDB_CLIENT_ID=... IGDB_CLIENT_SECRET=... --skip-deploys
# (opcional) conquistas: uma ou as duas
railway variable set --service web STEAM_WEB_API_KEY=... RA_API_KEY=... --skip-deploys

# Sem domínio próprio: gera https://<nome>.up.railway.app
railway domain --service web
```

Com domínio próprio, crie no seu DNS o registro que a Railway mostra em _Settings → Networking_ do serviço. O deploy que o `apply` dispara falha até os segredos existirem (sem `ZEROMETRO_TOKEN` o servidor nem sobe, e não mexe no banco); depois deles, `railway redeploy --service web`. Daí em diante, cada push na `main` faz um deploy novo. Entre com o token, defina a sua senha em **Ajustes → Sua conta** e convide os amigos em **Pessoas**.

**Ver ou trocar o token:** `railway variable list --service web` mostra o atual. Para trocar (ex.: vazou), rode `railway variable set --service web "$(bun run --silent token)"`. Com `SESSION_SECRET`, ninguém é deslogado; sem ela, o deploy novo desloga todos os aparelhos e desconecta todos os conectores MCP de todos os perfis. Trocar a `SESSION_SECRET` desloga todo mundo.

**Migrando de uma instância de uma pessoa só:** é só fazer o deploy. A migration transforma o dono em admin (`@owner`) sem mexer em nenhum dado de jogo; os aparelhos pedem login de novo (entre com o token e defina a senha), e o conector do claude.ai que já estava ligado continua funcionando como o admin (enquanto a `SESSION_SECRET` não for definida: com ela, os conectores antigos precisam ser ligados de novo).

Mudanças de infraestrutura: edite `.railway/railway.ts`, rode `bun run deploy:plan` e depois `bun run deploy:apply`. Rode sempre com o **seu** `.env`: sem `ZEROMETRO_DOMAIN`, o plan apaga a `PUBLIC_URL` da instância. Se o plan apagar algo (variáveis ou recursos que saíram do `railway.ts`), o apply recusa até você confirmar com `railway config apply --confirm-destructive`. Confira antes no plan que só sai o esperado.

### Backup do banco

O SQLite é copiado continuamente para um bucket S3 pelo [Litestream](https://litestream.io), que roda no mesmo container do servidor ([`deploy/entrypoint.sh`](deploy/entrypoint.sh), [`deploy/litestream.yml`](deploy/litestream.yml)):

- cada mudança vai para o bucket em cerca de 1 segundo, e um deploy ou restart sincroniza o que falta antes de desligar;
- há um snapshot completo por dia e 7 dias de histórico, então dá para voltar a qualquer ponto da última semana;
- se o volume estiver vazio (perdido ou recriado) e houver backup, o banco é restaurado antes de o servidor subir;
- se o bucket ficar fora do ar, o site continua no ar e o erro aparece no log (`railway logs`).

Por padrão, o `railway.ts` cria um **bucket da Railway** (`zerometro-backups`, região `iad`, longe do volume) e liga as credenciais ao serviço. O custo é de US$ 0,015 por GB-mês, e um banco do Zerômetro tem poucos MB.

**R2 ou outro S3:** ponha `ZEROMETRO_BACKUP=externo` no `.env` (nenhum bucket da Railway é criado) e defina as credenciais no serviço:

```sh
railway variable set --service web --skip-deploys \
  BACKUP_BUCKET=zerometro-backups \
  BACKUP_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com \
  BACKUP_ACCESS_KEY_ID=... BACKUP_SECRET_ACCESS_KEY=...
```

No R2, crie um token de API com permissão _Object Read & Write_ só nesse bucket. Outras variáveis opcionais são `BACKUP_REGION` (padrão `auto`), `BACKUP_PATH` (pasta no bucket, padrão `zerometro`) e `BACKUP_FORCE_PATH_STYLE` (padrão `false`; use `true` para MinIO e afins).

**Restaurar:**

- **Volume perdido:** é automático, basta subir com um volume vazio.
- **Voltar no tempo** (ex.: apagou algo sem querer): `bun run backup:restore -timestamp 2026-11-20T15:00:00Z` baixa o estado anterior a esse instante para `data/restaurado-*.db`, sem tocar na instância. Precisa do Docker e do projeto vinculado (`railway link`). Sem `-timestamp`, baixa o estado atual.
  - Para pôr esse arquivo em produção: pare o serviço, envie o arquivo com `railway volume files upload data/restaurado-....db /zerometro.db` e apague o `zerometro.db-wal`, o `zerometro.db-shm` e a pasta `.zerometro.db-litestream` do volume (`railway volume files delete`). Depois, suba o serviço de novo.
