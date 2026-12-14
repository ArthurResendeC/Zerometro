// PlayStation (admin): a conta do servidor que lê os perfis, com o passo a passo de como ligar.

export const psn = {
  "cred.label": "🎮 PlayStation do servidor",
  "cred.help":
    "A Sony não tem uma API aberta como a Steam: o Zerômetro lê os troféus e as horas de quem ligar o PSN ID por meio de uma conta da PSN do próprio servidor.",
  "cred.linked": "✅ Ligada",
  "cred.asUser": "como <strong>{{id}}</strong>",
  "cred.acceptedAt": " · a Sony aceitou em {{when}}",
  "cred.renew":
    "O NPSSO costuma valer uns 2 meses; até lá, o servidor renova o acesso sozinho{{until}}. Quando vencer, este cartão avisa e é só colar um novo.",
  "cred.renewUntil": " (o atual vale até {{when}})",
  "cred.disconnect": "Desligar",

  "npsso.replace": "Trocar o NPSSO",
  "npsso.label": "NPSSO da conta",
  "npsso.checking": "Conferindo…",
  "npsso.save": "Salvar",
  "npsso.invalid": "NPSSO inválido",

  "how.title": "Como ligar",
  "how.account": "a conta do servidor",
  "how.step1":
    "Crie uma conta da PSN só para o Zerômetro. Não use a sua: o servidor guarda o acesso a ela e é com ela que lê o perfil de todo mundo.",
  "how.step2":
    'Entre no playstation.com com essa conta e, no mesmo navegador, abra <link>{{url}}</link>. Copie o que aparecer (o <code>{"npsso":"…"}</code> inteiro serve) e cole acima.',
  "how.step3":
    "O NPSSO vale como a senha da conta: ele fica cifrado no banco e nunca volta para a tela. Sair da conta no playstation.com invalida o NPSSO; feche a aba sem sair.",
  "how.step4":
    'Privacidade de quem liga o PSN ID: com "Jogos" e "Troféus" em "Qualquer um", funciona direto. Quem preferir "Somente amigos" pode mandar um pedido de amizade para <strong>{{account}}</strong> na PSN; aceite com essa conta (no app da PlayStation) e o perfil dessa pessoa passa a ser lido também.',
} as const;
