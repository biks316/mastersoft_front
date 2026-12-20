import { describe, expect, it } from "vitest";
import { ApiCallError, apiCall } from "./api";

describe("apiCall", () => {
  it("sends the bearer token and parses the JSON body", async () => {
    let auth = "";
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      auth = (init.headers as Record<string, string>)["authorization"] ?? "";
      return new Response(JSON.stringify({ reply: "ok" }), { status: 200 });
    }) as unknown as typeof fetch;

    const data = await apiCall<{ reply: string }>("/health", { baseUrl: "https://api.test/", token: "tok", fetchImpl });
    expect(auth).toBe("Bearer tok");
    expect(data.reply).toBe("ok");
  });

  it("throws ApiCallError with the status and error code", async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ error: "invalid_body", details: [{ path: "message" }] }), {
        status: 400,
      })) as unknown as typeof fetch;

    const error = await apiCall("/x", { baseUrl: "https://api.test", token: "t", method: "POST", body: {}, fetchImpl }).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ApiCallError);
    expect(error).toMatchObject({ status: 400, code: "invalid_body" });
  });
});

describe("describeApiError", () => {
  it("shows the server message and trace reference", async () => {
    const { describeApiError } = await import("./api");
    const err = new ApiCallError(502, "llm_schema_invalid", undefined, "The AI model's answer did not match.", "abc-123");
    expect(describeApiError(err)).toBe("The AI model's answer did not match. Reference: abc-123.");
  });

  it("falls back to the status and code when the server sent no message", async () => {
    const { describeApiError } = await import("./api");
    expect(describeApiError(new ApiCallError(404, "not_found"))).toBe("Request failed (404: not_found).");
  });
});
