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

/** Turns any failure into a short message for the user. */
export function describeApiError(err: unknown): string {
  if (err instanceof ApiCallError) {
    if (err.status === 401) return "Your session expired. Sign out and sign in again.";
    if (err.status === 409) return `Not ready yet (${err.code}). Finish the earlier step first.`;
    if (err.status === 429) return "Too many requests. Wait a minute and try again.";
    return `Request failed (${err.status}: ${err.code}).`;
  }
  return "Network error. Check the API URL and that the server allows this origin.";
}
