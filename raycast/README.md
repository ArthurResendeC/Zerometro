# Zerômetro para Raycast

Liga e para o timer de jogatina do Zerômetro sem abrir o site, com o tempo rodando na barra de
menus.

| Comando | O que faz |
|---|---|
| **Iniciar Jogatina** | Lista a biblioteca (Jogando, Sem fim, Próximos e Pausado primeiro) e liga o timer do jogo escolhido. Se outro jogo estiver rodando, pergunta antes de trocar. |
| **Parar Jogatina** | Para o timer e mostra quanto foi registrado, o total do dia e a ofensiva. |
| **Jogatina Atual** | Barra de menus: o jogo e o tempo, atualizados a cada minuto, com Parar e Trocar de jogo. |

## Rodando

É um pacote à parte do app (npm, não bun): o `ray` espera o próprio `node_modules`.

```sh
cd raycast
npm install --include=dev   # --include=dev: com NODE_ENV=production o npm pula as devDependencies
npm run dev                 # instala no Raycast e recarrega a cada mudança
```

Na primeira vez o Raycast pede as preferências:

- **Endereço do Zerômetro**: a URL da instância, ex.: `https://zerometro.exemplo.com`. Tem que
  ser o mesmo `PUBLIC_URL` do servidor: é para ele que o login pede os tokens.
- **Token do admin** (opcional): o `ZEROMETRO_TOKEN`, para entrar como o admin sem o login.

Sem o token, o primeiro comando abre o login no navegador: a página de aprovação do Zerômetro,
a mesma dos conectores do MCP, onde a pessoa entra com o @apelido e a senha. Os tokens ficam no
cofre do Raycast e se renovam sozinhos. Trocar a senha ou sair de todos os aparelhos no site corta
o acesso, e o Raycast mostra o "Sair" nas preferências da extensão.

Depois que o `npm run dev` instala, a extensão continua no Raycast mesmo com ele parado.

### Como o login funciona

- A extensão se registra na instância (`POST /register`, registro dinâmico) e guarda o
  `client_id` por endereço.
- O OAuth usa PKCE e devolve o código pelo endereço fixo do Raycast
  (`https://raycast.com/redirect?packageName=Extension`). O servidor só aceita esse endereço,
  o do claude.ai e os de loopback.
- Os tokens são do recurso `/api` (`resource=<PUBLIC_URL>/api`): valem na API REST e não no
  `/mcp`, e os do MCP não valem na API.
- A barra de menus roda em segundo plano e não abre o login: sem sessão, ela mostra
  "Entrar no Zerômetro…".

## Checagens

```sh
npm run lint        # ray lint: ESLint, Prettier e o package.json
npm run typecheck   # tsc --noEmit
npm run build       # ray build
```

O CI roda o lint e o typecheck no job `raycast`. O oxlint e o oxfmt da raiz ignoram esta pasta.

## Organização

- `src/<comando>.tsx`: um arquivo por comando, com o mesmo `name` do `package.json` (o Raycast exige
  isso).
- `src/api/`: o client (`/api` com o token do admin ou o do login), o OAuth (`auth.ts`) e os tipos. Os tipos são um recorte de
  `src/shared` copiado para cá, e não importado, para a extensão continuar autossuficiente.
- `src/lib/`: formatação e utilitários dos comandos.
