// A conta nos Ajustes (nome, avatar, senha, sair) e a área de pessoas do admin (convites e perfis).

export const account = {
  "card.label": "👤 Sua conta",
  "card.description": "É assim que os amigos te veem no grupo.",
  "card.loginAs": "Você entra com <strong>@{{handle}}</strong>.",

  "profile.name": "Nome",
  "profile.saving": "Salvando…",
  "profile.save": "Salvar perfil",

  "password.change": "Trocar a senha",
  "password.set": "Definir uma senha",
  "password.setHelp":
    "Hoje você entra com o token da instância. Com uma senha, entra como @owner (o token continua valendo para emergências).",
  "password.current": "Senha atual",
  "password.new": "Senha nova",
  "password.repeat": "Repita",
  "password.tooShort": "A senha precisa de pelo menos {{min}} caracteres",
  "password.mismatch": "As duas senhas não são iguais",
  "password.saving": "Salvando…",
  "password.save": "Salvar senha",

  "signout.help":
    'O acesso vale 30 dias em cada aparelho e se renova sozinho com o uso. "Sair dos outros aparelhos" desconecta também os conectores de IA (é só aprovar de novo).',
  "signout.this": "Sair deste aparelho",
  "signout.others": "Sair dos outros aparelhos",

  "people.label": "🕹️ Pessoas",
  "people.description":
    "Convide amigos para terem o próprio perfil nesta instância. Cada convite é um link que vale uma vez, por 7 dias. Todo mundo aqui aparece no ranking do grupo (quem não quiser desliga nos ajustes dele).",
  "people.inviteCreated": "Convite criado",
  "people.resetTitle": "Link de senha nova para {{name}}",
  "people.inviteFor": "Para quem é? (opcional)",
  "people.inviteExample": "Ex.: João da faculdade",
  "people.creating": "Criando…",
  "people.create": "Criar convite",

  "link.copied": "Link copiado",
  "link.copyFailed": "Não deu para copiar: selecione o link e copie à mão",
  "link.copy": "Copiar link",
  "link.share": "Compartilhar",
  "link.shareText": "Entra no Zerômetro!",
  "link.close": "Fechar",
  "link.expires":
    "Vale uma vez, até {{date}}. Depois de fechar, não dá para ver o link de novo (só criar outro).",

  "users.title": "Perfis ({{count}})",
  "users.noHandle": "sem-apelido",
  "users.admin": "admin",
  "users.suspended": "suspenso",
  "users.lastPlayed": "Jogou por último em {{date}}",
  "users.noSessions": "Ainda sem sessões",
  "users.reset": "Senha nova",
  "users.reactivate": "Reativar",
  "users.suspend": "Suspender",

  "pending.title": "Links ainda não usados",
  "pending.resetFor": "Senha nova para {{name}}",
  "pending.someone": "alguém",
  "pending.noNote": "Convite sem nota",
  "pending.expires": "Vence em {{date}}",
  "pending.revoke": "Revogar",
} as const;
