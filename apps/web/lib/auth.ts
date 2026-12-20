// Sign-in against Amazon Cognito with USER_PASSWORD_AUTH. The app client has no secret, so the
// browser can call Cognito directly. Tokens are kept in sessionStorage, so they end with the tab.

export interface Session {
  email: string;
  idToken: string;
  /** Epoch milliseconds when the ID token expires. */
  expiresAt: number;
}

export class AuthError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "AuthError";
  }
}

const STORAGE_KEY = "architect.session";
const CLOCK_SKEW_MS = 30_000;

export interface AuthOptions {
  region: string;
  clientId: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">;
}

const MESSAGES: Record<string, string> = {
  NotAuthorizedException: "Wrong email or password.",
  UserNotFoundException: "Wrong email or password.",
  UserNotConfirmedException: "This account is not confirmed yet.",
  PasswordResetRequiredException: "Password reset is required before signing in.",
};

export async function signIn(email: string, password: string, options: AuthOptions): Promise<Session> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? Date.now;
  const res = await fetchImpl(`https://cognito-idp.${options.region}.amazonaws.com/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-amz-json-1.1",
      "X-Amz-Target": "AWSCognitoIdentityProviderService.InitiateAuth",
    },
    body: JSON.stringify({
      AuthFlow: "USER_PASSWORD_AUTH",
      ClientId: options.clientId,
      AuthParameters: { USERNAME: email, PASSWORD: password },
    }),
  });
  const data = (await res.json()) as {
    __type?: string;
    AuthenticationResult?: { IdToken?: string; ExpiresIn?: number };
  };
  if (!res.ok || !data.AuthenticationResult?.IdToken) {
    const code = data.__type?.split("#").pop() ?? "SignInFailed";
    throw new AuthError(code, MESSAGES[code] ?? "Sign-in failed. Try again.");
  }
  const session: Session = {
    email,
    idToken: data.AuthenticationResult.IdToken,
    expiresAt: now() + (data.AuthenticationResult.ExpiresIn ?? 3600) * 1000,
  };
  (options.storage ?? sessionStorage).setItem(STORAGE_KEY, JSON.stringify(session));
  return session;
}

/** Returns the stored session if it has not expired (with a small safety margin). */
export function loadSession(options: Pick<AuthOptions, "now" | "storage"> = {}): Session | null {
  const storage = options.storage ?? (typeof window === "undefined" ? undefined : sessionStorage);
  const raw = storage?.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as Session;
    const now = options.now ?? Date.now;
    return session.expiresAt - CLOCK_SKEW_MS > now() ? session : null;
  } catch {
    return null;
  }
}

export function signOut(storage: Pick<Storage, "removeItem"> = sessionStorage): void {
  storage.removeItem(STORAGE_KEY);
}
