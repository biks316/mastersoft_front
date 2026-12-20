import { describe, expect, it } from "vitest";
import { AuthError, loadSession, signIn, signOut } from "./auth";

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

const opts = (fetchImpl: typeof fetch, storage = memoryStorage(), now = () => 1_000_000) => ({
  region: "us-east-1",
  clientId: "client-1",
  fetchImpl,
  storage,
  now,
});

describe("signIn", () => {
  it("calls Cognito with USER_PASSWORD_AUTH and stores the ID token", async () => {
    let sent: { url: string; init: RequestInit } | undefined;
    const fetchImpl = (async (url: string, init: RequestInit) => {
      sent = { url, init };
      return new Response(
        JSON.stringify({ AuthenticationResult: { IdToken: "id.token.here", ExpiresIn: 3600 } }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;
    const storage = memoryStorage();

    const session = await signIn("a@example.com", "pw", opts(fetchImpl, storage));

    expect(sent?.url).toBe("https://cognito-idp.us-east-1.amazonaws.com/");
    const headers = sent?.init.headers as Record<string, string>;
    expect(headers["X-Amz-Target"]).toBe("AWSCognitoIdentityProviderService.InitiateAuth");
    const body = JSON.parse(sent?.init.body as string);
    expect(body).toEqual({
      AuthFlow: "USER_PASSWORD_AUTH",
      ClientId: "client-1",
      AuthParameters: { USERNAME: "a@example.com", PASSWORD: "pw" },
    });
    expect(session.idToken).toBe("id.token.here");
    expect(session.expiresAt).toBe(1_000_000 + 3_600_000);
    expect(loadSession({ storage, now: () => 1_000_000 })?.idToken).toBe("id.token.here");
  });

  it("maps a wrong password to a plain message", async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ __type: "com.amazon.cognito#NotAuthorizedException" }), {
        status: 400,
      })) as unknown as typeof fetch;
    const error = await signIn("a@example.com", "bad", opts(fetchImpl)).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AuthError);
    expect((error as AuthError).code).toBe("NotAuthorizedException");
    expect((error as Error).message).toBe("Wrong email or password.");
  });
});

describe("loadSession", () => {
  it("returns null once the token has expired", () => {
    const storage = memoryStorage();
    storage.setItem("architect.session", JSON.stringify({ email: "a", idToken: "t", expiresAt: 500 }));
    expect(loadSession({ storage, now: () => 1000 })).toBeNull();
  });

  it("returns null for corrupt storage", () => {
    const storage = memoryStorage();
    storage.setItem("architect.session", "{not json");
    expect(loadSession({ storage, now: () => 0 })).toBeNull();
  });
});

describe("signOut", () => {
  it("removes the stored session", () => {
    const storage = memoryStorage();
    storage.setItem("architect.session", JSON.stringify({ email: "a", idToken: "t", expiresAt: 9e12 }));
    signOut(storage);
    expect(loadSession({ storage, now: () => 0 })).toBeNull();
  });
});
