# Integrações: Steam, PlayStation e o que fica de fora

O Zerômetro é um projeto pessoal: o hub de jogos que eu sempre quis, com as **minhas** estatísticas e o jeito que eu gosto de organizar o que jogo. Ele não tenta competir com as lojas nem com outros trackers. A Steam já mostra as suas horas, deixa montar listas e organizar a biblioteca; aqui, o diferencial é juntar tudo num lugar só, do jeito que eu queria.

Por isso a ênfase das integrações é a **Steam**. A **PlayStation** veio como bônus: um amigo precisava dela e eu estava curioso. As outras lojas (GOG, Epic, Battle.net…) estão fora do escopo, e este documento explica por quê e o que seria preciso para integrá-las.

## Steam: o foco

A Steam tem uma [Web API oficial](https://steamcommunity.com/dev) com chave gratuita, e quase tudo é público e estável:

- **Sem senha:** cada pessoa só informa a URL do perfil. O servidor lê as horas, as conquistas (com data e raridade) e a biblioteca usando a chave da instância (`STEAM_WEB_API_KEY`).
- **Ligação pelo IGDB:** o `external_games` do IGDB liga o app da Steam ao jogo, então importar e achar a lista de conquistas é automático.
- **Nada para manter:** a chave não vence, e nenhum token precisa ser renovado à mão.

Todo o resto do app (horas viram sessões, ofensiva, conquistas, importação) foi desenhado primeiro para a Steam.

## PlayStation: um bônus, e frágil

Funciona assim (detalhes no [README](../README.md#-playstation-bônus)):

- Uma **conta da PSN só do Zerômetro** autentica o servidor. O admin cola o NPSSO dela nos Ajustes, e ele fica cifrado no banco.
- Cada pessoa informa só o **PSN ID**. O servidor lê o perfil público ou, se ele estiver em "Somente amigos", o perfil de quem é amigo da conta do Zerômetro.

Por que é frágil:

- **API não oficial.** São as mesmas chamadas que o app da PlayStation faz. A Sony pode mudá-las ou bloqueá-las sem aviso. Se isso acontecer, a sincronização da PSN para e o resto do app continua funcionando.
- **Token rotativo que depende do admin.** O NPSSO vale algumas semanas ou poucos meses. Enquanto ele vale, o servidor renova o acesso sozinho; quando vence (ou quando alguém sai daquela conta no playstation.com), a sincronização para **para todo mundo** até o admin entrar de novo e colar um NPSSO novo. O app avisa, mas exige alguém ativo cuidando da instância.
- **Uma conta para todos.** Todas as chamadas saem da mesma conta da Sony. Se ela for limitada ou bloqueada, todos ficam sem PSN.
- **Limite de requisições desconhecido.** A primeira sincronização de cada pessoa faz centenas de chamadas, por isso o servidor sincroniza uma pessoa por vez e para ao primeiro sinal de excesso.
- **Dados mais pobres que os da Steam.** PS3 e Vita só têm troféus, sem horas. Metade dos jogos vem sem categoria, e os nomes vêm com espaços e símbolos sobrando.

Ficou porque funciona bem o suficiente para o grupo. Mas é um extra: se a Sony fechar a porta, a integração sai do ar sem drama.

## Outras lojas: fora do escopo

### O que a arquitetura já tem pronto

A PlayStation obrigou a generalizar o que era só da Steam, e muito do caminho já existe:

| Peça                                                                            | Onde                                          | Serve para outra loja?                                |
| ------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------- |
| Tempo por conta: cada uma guarda o seu "antes do Zerômetro", e o total é a soma | `account_playtimes`, `accountSources`         | Sim: é só acrescentar a fonte                         |
| Fontes de sessão e de conquistas como texto, sem `CHECK` no banco               | `sessionSources`, `achievementSources`        | Sim, sem migration                                    |
| Catálogo de conquistas com id externo em texto e várias listas por jogo         | `achievement_sets`, `achievements/catalog.ts` | Sim                                                   |
| Resumo pela lista mais adiantada, não pela soma                                 | `leadingSet`                                  | Sim                                                   |
| Diálogo de importar genérico                                                    | `features/accounts/import-games-dialog.tsx`   | Sim                                                   |
| Busca no IGDB por id externo                                                    | `findByExternal` (`igdb/api.ts`)              | Sim, se o IGDB tiver a loja (GOG e Epic têm)          |
| Selo da conta na biblioteca e rótulos                                           | `accountSourceLabels`, `PlatformBadges`       | Sim                                                   |
| Credencial do servidor cifrada e renovada sozinha                               | `secret-box.ts`, `psn/credential.ts`          | Em parte: o modelo muda se cada pessoa precisar logar |

### O que precisaria mudar

1. **Mais de uma loja no PC.** Hoje a conta de uma sessão sai da plataforma (`accountOfPlatform`): PC é Steam, e PS4/PS5 é PSN. Com Steam, GOG e Epic, uma sessão "PC" não diz de qual conta ela é, e o tempo seria descontado duas vezes. A sessão precisaria guardar a **conta** além da plataforma (uma coluna nova em `play_sessions`, com migration), e o cálculo do "antes" de cada conta passaria a usar essa coluna. Esse é o pré-requisito de qualquer loja nova de PC.
2. **Uma interface comum.** Steam e PSN têm cada uma o seu código, com a mesma estrutura: ligar a conta, ler os jogos, achar no IGDB, gravar horas e conquistas, job de 30 minutos, importação com ignorados. Na terceira loja, valeria extrair essa estrutura (algo como um `AccountProvider`) em vez de copiar pela terceira vez.
3. **Login por pessoa.** Steam e PSN funcionam com um ID público e uma credencial da instância. As lojas abaixo, quando dão acesso, exigem o login de cada pessoa. Isso significa guardar um token de cada um (equivalente a uma senha), renová-lo e lidar com ele vencendo, pessoa por pessoa.

### Loja por loja

- **GOG:** não há API pública para a biblioteca, as horas ou as conquistas de alguém. O [SDK do GOG Galaxy](https://docs.gog.com/sdk-stats-and-achievements/) é para quem faz jogos. Há APIs internas do Galaxy, documentadas pela comunidade ([gogapidocs](https://github.com/Yepoleb/gogapidocs)), que exigem o token de login de cada pessoa. As horas são contadas pelo próprio Galaxy, então o que foi jogado sem ele não aparece. O IGDB tem a GOG como fonte externa.
- **Epic Games Store:** também não tem API pública de horas ou conquistas de um jogador. A própria Epic já disse que as conquistas [não estão na Web API](https://forums.unrealengine.com/t/epic-games-web-api-get-players-total-xp/1138284). O que existe são chamadas internas do launcher, documentadas pela comunidade, também com o login de cada pessoa. O IGDB tem a Epic como fonte externa.
- **Battle.net:** a API oficial ([develop.battle.net](https://develop.battle.net)) é boa, mas só cobre alguns jogos da Blizzard (WoW, Diablo III, StarCraft II, Hearthstone), e os perfis exigem o login OAuth de cada pessoa. Não existe uma "biblioteca com horas", então o máximo seria algum progresso desses jogos.
- **Xbox e Nintendo:** o Xbox tem APIs da Microsoft para parceiros e serviços de terceiros que fazem a ponte. A Nintendo não oferece nada para isso.

### Por que não está no escopo

Em resumo: o custo de cada uma é alto e o ganho, para o uso que eu faço, é pequeno.

- Em quase todas seria uma **API não oficial com o login de cada pessoa**, ou seja, mais frágil que a PSN e com tokens de todos para guardar e renovar.
- O **pré-requisito do PC com várias lojas** mexe no coração do tempo jogado (sessões, ofensiva, "antes do Zerômetro").
- O que eu jogo fora da Steam e da PlayStation entra bem pelo **timer** ou pelo registro manual, e o IGDB já dá capa, tempo para zerar e tudo o mais.

Se um dia uma dessas lojas abrir uma API pública (como a da Steam), a conversa muda: a tabela acima mostra que boa parte do caminho já está feita.

## Se alguém quiser integrar mesmo assim

Um roteiro, na ordem:

1. **Spike com dados reais:** um script em `scripts/` (como o `psn:smoke`) que lê uma conta e mostra quantos jogos casam com o IGDB, se as horas vêm, quanto vale o token e se há limite de requisições.
2. **Sessão com conta** (o item 1 de "O que precisaria mudar"), com um teste que prova que os totais atuais não mudam.
3. **Interface comum** extraída da Steam e da PSN, com os testes de cada uma passando antes de a loja nova entrar.
4. **A loja nova:** valores novos em `accountSources`, `sessionSources` e `achievementSources` e rótulos; cliente em `src/server/services/<loja>/` passando pela fila (`infra/rate-gate.ts`) e com `fetch` falso nos testes; ligação por pessoa, importação, job e tools do MCP; o cartão em Ajustes → Sincronização.
5. **Documentar a fragilidade** aqui e no README, como foi feito com a PSN.
