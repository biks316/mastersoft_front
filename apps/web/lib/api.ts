export class ApiCallError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details?: unknown,
  ) {
    super(code);
    this.name = "ApiCallError";
  }
}

export interface ApiCallOptions {
  baseUrl: string;
  token: string;
  method?: "GET" | "POST";
  body?: unknown;
  fetchImpl?: typeof fetch;
}

/** Calls the Architect API with the bearer token. Non-2xx responses throw ApiCallError. */
export async function apiCall<T = unknown>(path: string, options: ApiCallOptions): Promise<T> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const res = await fetchImpl(`${options.baseUrl.replace(/\/$/, "")}${path}`, {
    method: options.method ?? "GET",
    headers: {
      authorization: `Bearer ${options.token}`,
      ...(options.body !== undefined ? { "content-type": "application/json" } : {}),
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });
  const text = await res.text();
  const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  if (!res.ok) {
    throw new ApiCallError(res.status, String(data["error"] ?? "request_failed"), data["details"]);
  }
  return data as T;
}
