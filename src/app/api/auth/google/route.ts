import { NextResponse, type NextRequest } from "next/server";
import { authConfig, OAUTH_COOKIE } from "@/lib/auth/config";
import { randomToken, sha256b64url, sign } from "@/lib/auth/crypto";
import { authorizeUrl } from "@/lib/auth/google";

/** Starts Google sign-in with state and PKCE; `next` is where to land afterwards. */
export async function GET(request: NextRequest) {
  const { enabled, secret } = authConfig();
  const origin = request.nextUrl.origin;
  if (!enabled) return NextResponse.redirect(`${origin}/onboarding?auth=unavailable`);
  const next = request.nextUrl.searchParams.get("next") ?? "/discover";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/discover";
  const state = randomToken();
  const verifier = randomToken(48);
  const res = NextResponse.redirect(authorizeUrl(origin, state, await sha256b64url(verifier)));
  res.cookies.set(OAUTH_COOKIE, await sign(JSON.stringify({ state, verifier, next: safeNext }), secret, 600), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth",
    maxAge: 600,
  });
  return res;
}
