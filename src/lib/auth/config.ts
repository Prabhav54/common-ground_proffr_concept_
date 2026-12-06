/** Google sign-in settings. Sign-in and sending stay off until all three are set. */
export function authConfig() {
  const secret = process.env.AUTH_SECRET ?? "";
  const clientId = process.env.AUTH_GOOGLE_ID ?? "";
  const clientSecret = process.env.AUTH_GOOGLE_SECRET ?? "";
  return { secret, clientId, clientSecret, enabled: Boolean(secret.length >= 32 && clientId && clientSecret) };
}

export const USER_COOKIE = "cg_user";
export const OAUTH_COOKIE = "cg_oauth";
export const USER_MAX_AGE = 60 * 60 * 24 * 30;

/** Sign-in identity plus permission to send mail as the user. Nothing to read their inbox. */
export const GOOGLE_SCOPES = ["openid", "email", "profile", "https://www.googleapis.com/auth/gmail.send"];
