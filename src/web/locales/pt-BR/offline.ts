// Sem conexão: a faixa do cabeçalho, as ações pendentes (fila offline) e os avisos de envio.

export const offline = {
  "banner.label": "Sem conexão",
  "banner.text":
    "Mostrando o que já foi aberto neste aparelho. Sessões e timer ficam guardados e vão para o servidor quando a conexão voltar.",

  "pending.count_one": "{{count}} ação pendente",
  "pending.count_other": "{{count}} ações pendentes",
  "pending.failed_one": "{{count}} recusada",
  "pending.failed_other": "{{count}} recusadas",
  "pending.title": "Pendentes",
  "pending.descFailed": "O servidor não aceitou. Veja o motivo e descarte quando quiser.",
  "pending.descOnline": "Feitas sem conexão. Vão para o servidor sozinhas, em ordem.",
  "pending.descOffline": "Sem conexão agora. Ficam guardadas neste aparelho até ela voltar.",
  "pending.empty": "Tudo enviado.",
  "pending.sending": "Enviando…",
  "pending.sendNow": "Enviar agora",
  "pending.failedReason": "Recusada: {{reason}}",
  "pending.unknownError": "erro desconhecido",
  "pending.waiting": "Esperando envio",
  "pending.waitingConnection": "Esperando conexão",
  "pending.discardLabel": "Descartar: {{game}}, {{action}}",
  "pending.discardTitle": "Descartar?",
  "pending.discardText": "{{game}}: {{action}}. Não vai para o servidor e não dá para desfazer.",
  "pending.discardDependents": " O fim deste timer, também na fila, vai junto.",
  "pending.keep": "Manter",
  "pending.discard": "Descartar",
  "pending.dependsFailed": "O início deste timer não foi aceito pelo servidor",

  "action.log": "Sessão de {{time}} em {{date}}",
  "action.timerStart": "Começou às {{hour}} de {{date}}",
  "action.timerStop": "Parou às {{hour}} ({{time}})",
  "action.timerCancel": "Descartou o timer",

  "sync.saved_one": "Sessão sincronizada",
  "sync.saved_other": "{{count}} sessões sincronizadas",
  "sync.failed_one": "Uma ação feita offline não foi aceita",
  "sync.failed_other": "{{count}} ações feitas offline não foram aceitas",
  "sync.failedHint": "Veja o motivo em pendentes, no topo da tela.",

  "queued.offline": "Sem conexão: vai para o servidor quando ela voltar.",
} as const;
