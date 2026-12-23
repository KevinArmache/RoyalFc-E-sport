import { NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { COOKIE_PREFIX } from "@/lib/session-cookie";

// Simple confort : sans cookie de session, on arrive directement sur la connexion. Ce n'est pas
// une protection. Chaque page et chaque Server Action vérifie la session, puis la base aussi.
export function proxy(request) {
  // Une Server Action (POST) répond elle-même que la session a pris fin : la rediriger ferait
  // perdre ce qui est en train d'être écrit.
  if (request.method === "POST" || getSessionCookie(request, { cookiePrefix: COOKIE_PREFIX })) return NextResponse.next();

  const login = new URL("/login", request.url);
  const { pathname, search } = request.nextUrl;
  if (pathname !== "/admin") login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/admin/:path*"] };
