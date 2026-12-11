import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import createMiddleware from "next-intl/middleware";
import { isAppLocale, routing, type AppLocale } from "@/i18n/routing";

const handleI18nRouting = createMiddleware(routing);

function extractProtectedLocale(pathname: string): AppLocale | null {
  const segments = pathname.split("/");
  const maybeLocale = segments[1];
  if (!maybeLocale || !isAppLocale(maybeLocale)) {
    return null;
  }

  const localizedSubpath = pathname.slice(`/${maybeLocale}`.length) || "/";
  if (
    localizedSubpath === "/dashboard" ||
    localizedSubpath.startsWith("/dashboard/")
  ) {
    return maybeLocale;
  }

  return null;
}

/**
 * Combines next-intl locale routing with an optimistic Better Auth session guard for dashboard routes.
 */
export function proxy(request: NextRequest) {
  const intlResponse = handleI18nRouting(request);

  if (intlResponse.headers.has("location")) {
    return intlResponse;
  }

  const protectedLocale = extractProtectedLocale(request.nextUrl.pathname);
  if (!protectedLocale) {
    return intlResponse;
  }

  const sessionCookie = getSessionCookie(request);
  if (sessionCookie) {
    return intlResponse;
  }

  const callbackUrl = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  const signInUrl = new URL(
    `/${protectedLocale}/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`,
    request.url,
  );
  const redirectResponse = NextResponse.redirect(signInUrl);

  for (const cookie of intlResponse.cookies.getAll()) {
    redirectResponse.cookies.set(cookie);
  }

  return redirectResponse;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
