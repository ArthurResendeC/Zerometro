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

- **Endereço do Zerômetro**: a URL da instância, ex.: `https://zerometro.exemplo.com` (ou
  `http://localhost:3000` com o `bun run dev`).
- **Token**: o `ZEROMETRO_TOKEN` da instância. Por enquanto só o admin entra; o login com o perfil
  (OAuth, como o MCP) fica para depois.

Depois que o `npm run dev` instala, a extensão continua no Raycast mesmo com ele parado.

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
- `src/api/`: o client (`/api` com o Bearer das preferências) e os tipos. Os tipos são um recorte de
  `src/shared` copiado para cá, e não importado, para a extensão continuar autossuficiente.
- `src/lib/`: formatação e utilitários dos comandos.
