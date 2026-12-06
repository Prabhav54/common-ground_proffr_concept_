import { authConfig, GOOGLE_SCOPES } from "./config";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

export function redirectUri(origin: string) {
  return `${origin}/api/auth/callback/google`;
}

export function authorizeUrl(origin: string, state: string, codeChallenge: string) {
  const { clientId } = authConfig();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: GOOGLE_SCOPES.join(" "),
    access_type: "offline",
    // Ask for consent so Google returns a refresh token for sending later.
    prompt: "consent",
    include_granted_scopes: "true",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });
  return `${AUTH_URL}?${params}`;
}

export type GoogleTokens = { access_token: string; expires_in: number; refresh_token?: string; scope: string; id_token?: string };

async function tokenRequest(body: Record<string, string>): Promise<GoogleTokens> {
  const { clientId, clientSecret } = authConfig();
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...body }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description ?? data.error ?? "Google token request failed");
  return data as GoogleTokens;
}

export function exchangeCode(origin: string, code: string, verifier: string) {
  return tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri(origin), code_verifier: verifier });
}

export function refreshAccessToken(refreshToken: string) {
  return tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
}

export type GoogleUser = { sub: string; email: string; email_verified: boolean; name?: string; picture?: string };

export async function fetchUser(accessToken: string): Promise<GoogleUser> {
  const res = await fetch(USERINFO_URL, { headers: { authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error("Could not read your Google profile");
  return (await res.json()) as GoogleUser;
}
