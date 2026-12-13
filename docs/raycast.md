# Extensão do Raycast

A extensão leva o Zerômetro para o [Raycast](https://www.raycast.com): ligar e parar o timer,
ver o tempo rodando na barra de menus, adicionar jogos, olhar a biblioteca e a previsão do
backlog, tudo pelo teclado e sem abrir o site. Ela fala com a mesma API do site, então o que
você faz por ela aparece na hora no site e no celular, e vice-versa.

O código fica em [`raycast/`](../raycast), como um pacote à parte do app.

## O que dá para fazer

| Comando              | Para quê                                                                                                                                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Start Session**    | Escolher um jogo da biblioteca e ligar o timer. Jogando, Sem fim, Próximos e Pausado aparecem primeiro, e o jogo que está rodando vem marcado. Se outro jogo estiver rodando, pergunta antes de trocar (a sessão anterior é encerrada e registrada).   |
| **Stop Session**     | Parar o timer sem abrir nada. Um aviso rápido mostra o que foi registrado, o total do dia e a ofensiva ("Elden Ring · 47min registrados · hoje 2h · ofensiva 13 🔥"). Sessões de menos de 1 minuto são descartadas.                                    |
| **Current Session**  | O timer na barra de menus: o jogo e há quanto tempo está rodando, atualizado a cada minuto. O menu tem Parar Jogatina, Trocar de Jogo e Abrir no Zerômetro.                                                                                            |
| **Add Game**         | Buscar no IGDB e pôr na biblioteca. Mostra capa, ano, plataformas e o tipo (Remaster, Port…), para escolher a versão certa. O que já está na biblioteca vem marcado com o status.                                                                      |
| **Search Library**   | Os jogos por status, abrindo em Jogando (o filtro fica lembrado), com um painel de detalhes: tempo jogado e sessões, última sessão, progresso rumo à meta, tempo para zerar do IGDB, conquistas, objetivos, conclusão, nota e "onde parei".            |
| **Forecast Backlog** | Quando você termina o que está jogando e a fila de Próximos, no ritmo das últimas 8 semanas: a data final com a faixa otimista–pessimista, as horas que faltam, o seu ritmo por dia e a data de cada jogo. É a mesma conta da página Previsão do site. |

### Atalhos

No Raycast, Enter faz a ação principal e ⌘K abre todas as ações do item.

| Onde             | Atalho | O que faz                                                                                                 |
| ---------------- | ------ | --------------------------------------------------------------------------------------------------------- |
| Add Game         | Enter  | Adiciona em Próximos                                                                                      |
| Add Game         | ⌘↵     | **Começar Agora**: adiciona em Jogando e liga o timer                                                     |
| Add Game         | ⌘S     | **Adicionar Como…**: escolhe outro status                                                                 |
| Search Library   | Enter  | Inicia a jogatina                                                                                         |
| Search Library   | ⌘D     | Mostra ou esconde o painel de detalhes                                                                    |
| Search Library   | ⌘S     | Muda o status                                                                                             |
| Search Library   | ⌘K     | Marcar como zerado (história, + extras ou 100%, e o jogo vai para Zerados), abrir a página, copiar o nome |
| Forecast Backlog | Enter  | **Tirar da conta**: recalcula sem o jogo ("e se eu largar esse?"); de novo, volta para a conta            |
| Todas as listas  | ⌘R     | **Sincronizar com a Steam**: traz as horas e as conquistas do jogo; o tempo novo vira sessões             |

O filtro no canto da busca muda o que cada lista mostra: o status na Search Library e, na
Forecast Backlog, se os Pausados entram e se a meta é só a história. Os jogos tirados da conta voltam
sozinhos quando você fecha o comando: nada muda na sua biblioteca.

Dica: no Raycast, em Settings → Extensions → Zerômetro, dá para dar um atalho global a cada
comando (por exemplo, ⌥⌘P para Stop Session) ou um alias.

## Instalando

A extensão não está na Raycast Store: ela é instalada a partir do código, uma vez. Depois disso
continua no Raycast, mesmo com o terminal fechado.

Precisa de:

- o [Raycast](https://www.raycast.com) (macOS ou Windows);
- o [Node.js](https://nodejs.org) LTS (o `mise install` do projeto já instala);
- o repositório do Zerômetro clonado.

```sh
cd raycast
npm install --include=dev
npm run dev
```

O `npm run dev` compila a extensão e a adiciona ao Raycast. Pode parar com Ctrl+C quando ela
aparecer. Rode de novo só quando atualizar o repositório (`git pull`), para instalar a versão nova.

O `--include=dev` é para quem tem `NODE_ENV=production` no terminal: sem ele, o npm pula as
ferramentas de build e o `npm run dev` falha.

### No Windows

Rode os comandos acima no PowerShell (ou no terminal do Windows), no clone do repositório que
fica no Windows. O Raycast do Windows não enxerga uma extensão instalada pelo WSL. As
dependências também não servem de um sistema para o outro: o `node_modules` que você instalou
no WSL ou no Mac não vale aqui, então rode o `npm install --include=dev` também no Windows. Sem
ele, o `npm run dev` falha porque não encontra o comando `ray`.

O npm 11 pode avisar que bloqueou o script de instalação do `esbuild`
(`install-scripts not yet covered by allowScripts`). Pode ignorar: a compilação funciona mesmo
assim.

## Configurando

Na primeira vez que abrir um comando, o Raycast pede as preferências da extensão (dá para mudar
depois em Settings → Extensions → Zerômetro):

| Preferência     | O que pôr                                                                                                                                                   |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Server URL**  | A URL da instância, por exemplo `https://zerometro.exemplo.com`. Use exatamente o endereço público do site (o `PUBLIC_URL` do servidor), sem `/api` no fim. |
| **Admin Token** | Deixe vazio. Só o admin pode preencher, com o `ZEROMETRO_TOKEN`, para entrar sem o login.                                                                   |

### Entrando com o seu perfil

Com o token vazio, o primeiro comando abre o navegador na página de aprovação do Zerômetro, a
mesma dos conectores de IA (MCP). Digite o seu @apelido e a senha e aprove: o navegador devolve
você para o Raycast, e o comando continua.

- Cada pessoa entra com o próprio perfil e vê só os próprios dados. O admin também pode entrar
  por essa página, deixando o @apelido vazio e pondo o `ZEROMETRO_TOKEN` na senha.
- Você continua conectado: os tokens ficam no cofre do Raycast e se renovam sozinhos. Uma queda de
  rede não desconecta.
- Trocar a senha, usar "sair dos outros aparelhos" ou ter o perfil suspenso desconecta a
  extensão. O próximo comando pede o login de novo.
- Para sair: Settings → Extensions → Zerômetro → **Logout**.
- A barra de menus roda em segundo plano e não abre o navegador. Se você ainda não entrou (ou foi
  desconectado), ela mostra **Entrar no Zerômetro…**: clique para fazer o login.

### Entrando como admin, com o token

Quem administra a instância pode pôr o `ZEROMETRO_TOKEN` em **Admin Token** e pular o login.
Ele vale como senha mestra da instância: só use num computador seu. Enquanto o campo estiver
preenchido, a extensão ignora o login com o perfil.

## Problemas comuns

| O que aparece                                                               | O que fazer                                                                                                                                                                                                                                  |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Token recusado: confira as preferências da extensão**                     | O **Admin Token** não confere com o `ZEROMETRO_TOKEN` do servidor. Corrija ou apague o campo para usar o login com o perfil.                                                                                                                 |
| **O login no Zerômetro falhou**, ou o login volta para o Raycast sem entrar | O **Server URL** tem que ser o `PUBLIC_URL` do servidor, com `https://` e sem nada no fim. É para esse endereço que o login pede os tokens: um apelido do mesmo site (ou `localhost` numa instância cujo `PUBLIC_URL` é outro) não funciona. |
| **Entre no Zerômetro para continuar**                                       | A sessão acabou (senha trocada, "sair dos outros aparelhos"). Abra qualquer comando de novo para entrar.                                                                                                                                     |
| **Não deu para falar com o Zerômetro**                                      | O endereço está errado ou o site está fora do ar. Confira abrindo o endereço no navegador.                                                                                                                                                   |
| **Não deu para calcular a previsão**                                        | A instância é anterior à previsão pela extensão. Atualize o servidor.                                                                                                                                                                        |
| A barra de menus não aparece                                                | Em Settings → Extensions → Zerômetro, confira se o comando **Current Session** está ativado.                                                                                                                                                 |
| O `npm run dev` diz que falta o TypeScript ou o ESLint                      | Rode `npm install --include=dev`.                                                                                                                                                                                                            |

## Como funciona

Para quem cuida da instância ou quer mexer na extensão:

- **API:** a extensão usa a API REST do site (`/api/timer`, `/api/library`,
  `/api/igdb/search`, `/api/stats/forecast`). Nada é calculado na extensão: a previsão vem pronta
  do servidor, a mesma conta do `forecast_backlog` do MCP.
- **Login (OAuth 2.1 com PKCE):** a extensão se registra sozinha na instância
  (`POST /register`), abre o `/authorize` e troca o código no `/token`, como os conectores do MCP.
  A diferença é o recurso: ela pede tokens para `<PUBLIC_URL>/api`, que valem na API REST e não
  no `/mcp` (e os tokens do MCP não valem na API).
- **Segurança:** o servidor só devolve o código de aprovação para o claude.ai, para endereços
  locais e para o endereço fixo do Raycast (`https://raycast.com/redirect?packageName=Extension`),
  que é o mesmo para todas as extensões. Quem pegar o código ali não consegue usá-lo: falta o
  verifier do PKCE, que fica só com a extensão que começou o login.
- **Desenvolvimento:** estrutura, checagens (`npm run lint`, `npm run typecheck`) e o CI estão no
  [README da extensão](../raycast/README.md).
