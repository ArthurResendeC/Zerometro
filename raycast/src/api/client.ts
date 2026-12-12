import { getPreferenceValues } from "@raycast/api";

/** Erro devolvido pela API (`{ error: { code, message } }`) ou pela rede. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Endereço da instância, sem a barra do fim. */
export function serverUrl(): string {
  return getPreferenceValues<Preferences>().serverUrl.trim().replace(/\/+$/, "");
}

/** Chama `/api{path}` com o token das preferências e devolve o JSON. */
export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const { token } = getPreferenceValues<Preferences>();
  let response: Response;
  try {
    response = await fetch(`${serverUrl()}/api${path}`, {
      method: init.method ?? "GET",
      headers: {
        authorization: `Bearer ${token.trim()}`,
        ...(init.body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch (cause) {
    throw new ApiError(0, "network_error", `Não deu para falar com o Zerômetro (${(cause as Error).message})`);
  }

  const text = await response.text();
  const data: unknown = text ? safeJson(text) : undefined;
  if (!response.ok) {
    const error = (data as { error?: { code?: string; message?: string } } | undefined)?.error;
    if (response.status === 401) {
      throw new ApiError(401, "unauthorized", "Token recusado: confira as preferências da extensão");
    }
    throw new ApiError(
      response.status,
      error?.code ?? "http_error",
      error?.message ?? `O Zerômetro respondeu ${response.status}`,
    );
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
