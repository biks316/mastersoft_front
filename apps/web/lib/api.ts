export class ApiCallError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details?: unknown,
    /** Readable text from the server, if it sent one. */
    readonly serverMessage?: string,
    /** Quote this when reporting a failure. It is the key to the server logs. */
    readonly traceId?: string,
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
    throw new ApiCallError(
      res.status,
      String(data["error"] ?? "request_failed"),
      data["details"],
      typeof data["message"] === "string" ? data["message"] : undefined,
      typeof data["traceId"] === "string" ? data["traceId"] : undefined,
    );
  }
  return data as T;
}

/** Turns any failure into a short message for the user. */
export function describeApiError(err: unknown): string {
  if (err instanceof ApiCallError) {
    if (err.status === 401) return "Your session expired. Sign out and sign in again.";
    if (err.status === 409) return `Not ready yet (${err.code}). Finish the earlier step first.`;
    if (err.status === 429) return "Too many requests. Wait a minute and try again.";
    const reference = err.traceId ? ` Reference: ${err.traceId}.` : "";
    if (err.serverMessage) return `${err.serverMessage}${reference}`;
    return `Request failed (${err.status}: ${err.code}).${reference}`;
  }
  return "Network error. Check the API URL and that the server allows this origin.";
}
