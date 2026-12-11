---
name: abrir-pr
description: Leva uma mudança do Zerômetro até a main. Faz a branch a partir da origin/main, roda o `bun run check`, faz o commit e o push, abre o PR em português, liga o auto-merge (squash) e acompanha o CI até o merge. Use sempre que o usuário pedir para abrir, criar ou subir um PR, mandar para a main, fazer o merge, "sobe isso", "pode mandar", ou ao terminar uma issue que ele pediu para entregar, mesmo que ele não fale em PR. A main é protegida e não aceita push direto.
---

# Abrir PR com auto-merge

A `main` tem um ruleset sem bypass:

- só aceita mudanças por PR;
- o PR precisa dos checks `check` e `docker` verdes (`.github/workflows/ci.yml`, que roda só em `pull_request`);
- o merge é só por squash.

O repo tem o auto-merge ligado e apaga a branch remota depois do merge. Por isso o fluxo termina com `gh pr merge --auto --squash`: o GitHub faz o merge sozinho quando o CI passa, no nome do usuário.

**Abrir o PR é fazer o merge.** Com o auto-merge, o PR entra na `main` assim que o CI passa. Só siga este fluxo quando o usuário pedir para entregar a mudança. Se ele quiser revisar antes, abra com `--draft` e não ligue o auto-merge.

## 1. Branch

Comece da `origin/main` atualizada, nunca de uma branch antiga.

```sh
git fetch -q
git switch -c <tipo>/<assunto-curto> origin/main   # feat/, fix/, refactor/, chore/, ci/, docs/
```

Os merges são squash, então uma branch que já entrou continua parecendo "não mergeada" para o git. Para saber se a branch atual já foi, use `gh pr list --head <branch> --state merged`.

Se já existe uma branch de trabalho desta tarefa sem PR, use ela mesma.

## 2. Conferir antes do commit

- `bun run check` verde: fmt, lint, typecheck, testes e knip. É o que o job `check` roda. Se falhar só a formatação, rode `bun run fmt` e confira o diff.
- Se mexeu no frontend, carregue as páginas afetadas no Chromium headless antes de dizer que funciona. Compilar não garante que a página roda.
- Se mexeu em `Dockerfile`, `scripts/build.ts` ou dependências, rode `bun run docker:build`. É o que o job `docker` testa.

## 3. Commit

Veja o `git status` e faça o commit **só do que é desta tarefa**. Às vezes há mudanças de outra pessoa ou de outro agente no working tree. Não as inclua nem as reverta: avise o usuário.

Mensagem em português, no formato `tipo: resumo` (`refactor:`, `ci:`, `chore:`, `feat:`, `fix:`). No corpo, explique o porquê. Termine com `Closes #N` quando houver issue, mais as linhas de atribuição que o harness pedir.

## 4. Push e PR

```sh
git push -u origin <branch>
gh pr create --base main --title "<título>" --body-file - <<'EOF'
...
EOF
```

- **Título:** em português, sem o prefixo do commit. Exemplos: "Testes em tests/, separados do src/", "CI: build e smoke test da imagem Docker".
- **Corpo:**
  - `Closes #N` (quando houver issue);
  - `## O que muda` em tópicos curtos;
  - os pontos de atenção da issue, respondidos um a um;
  - `## Verificação`: o que foi rodado e o resultado de verdade, com números (por exemplo "1064 pass") e as páginas abertas no navegador;
  - no fim, a linha de atribuição de PR que o harness pedir.
- O `gh issue view` / `gh pr view` em texto falha com o erro do "Projects (classic)". Use `--json ... --jq ...`.

## 5. Auto-merge

```sh
gh pr merge <n> --auto --squash
```

Se o CI já tiver terminado verde, o merge sai na hora. Para segurar um PR depois: `gh pr merge <n> --disable-auto`.

## 6. Acompanhar o CI

Logo depois do push, os checks podem ainda não existir (`no checks reported`). Espere até eles aparecerem e então acompanhe:

```sh
until gh pr checks <n> 2>&1 | grep -qE 'pass|fail|pending'; do sleep 10; done
gh pr checks <n> --watch --interval 20
```

- **Falhou:** leia o log com `gh run view <run-id> --log-failed`, corrija na mesma branch e dê push. O auto-merge continua ligado e tenta de novo.
- **Passou:** confira com `gh pr view <n> --json state,mergedAt`. A branch remota some sozinha. A local precisa de `git branch -D` (com `-d` não vai, por causa do squash), depois de sair dela.

## 7. Resposta

Diga o link do PR, se já entrou na `main` ou o que ainda falta, e qualquer coisa que ficou de fora (mudanças de outra pessoa no working tree, verificação que não deu para fazer).
