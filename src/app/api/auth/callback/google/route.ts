import { NextResponse, type NextRequest } from "next/server";
import { authConfig, OAUTH_COOKIE, USER_COOKIE, USER_MAX_AGE } from "@/lib/auth/config";
import { sign, verify } from "@/lib/auth/crypto";
import { exchangeCode, fetchUser } from "@/lib/auth/google";
import { SESSION_COOKIE } from "@/lib/session-cookie";
import { claimAnonymousData, upsertGoogleUser } from "@/modules/accounts";

export async function GET(request: NextRequest) {
  const { secret, enabled } = authConfig();
  const origin = request.nextUrl.origin;
  const fail = (reason: string) => NextResponse.redirect(`${origin}/onboarding?auth=${reason}`);
  if (!enabled) return fail("unavailable");

  const params = request.nextUrl.searchParams;
  if (params.get("error")) return fail("cancelled");
  const saved = await verify(request.cookies.get(OAUTH_COOKIE)?.value, secret);
  if (!saved) return fail("expired");
  const { state, verifier, next } = JSON.parse(saved) as { state: string; verifier: string; next: string };
  const code = params.get("code");
  if (!code || params.get("state") !== state) return fail("mismatch");

  try {
    const tokens = await exchangeCode(origin, code, verifier);
    const googleUser = await fetchUser(tokens.access_token);
    if (!googleUser.email_verified) return fail("unverified");
    const userId = await upsertGoogleUser(googleUser, tokens);
    await claimAnonymousData(request.cookies.get(SESSION_COOKIE)?.value ?? "", userId);

    const res = NextResponse.redirect(`${origin}${next}`);
    res.cookies.set(USER_COOKIE, await sign(userId, secret, USER_MAX_AGE), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: USER_MAX_AGE,
    });
    res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth" });
    return res;
  } catch {
    return fail("failed");
  }
}
