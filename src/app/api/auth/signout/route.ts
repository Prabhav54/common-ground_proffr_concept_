import { NextResponse, type NextRequest } from "next/server";
import { USER_COOKIE } from "@/lib/auth/config";

export async function POST(request: NextRequest) {
  const res = NextResponse.redirect(`${request.nextUrl.origin}/`, 303);
  res.cookies.delete(USER_COOKIE);
  return res;
}
