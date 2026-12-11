import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { isAppLocale, type AppLocale } from "@/i18n/routing";

vi.mock("next-intl/middleware", () => ({
  default:
    (routingConfig: {
      locales: readonly AppLocale[];
      defaultLocale: AppLocale;
    }) =>
    (request: NextRequest) => {
      const { pathname, search } = request.nextUrl;
      const maybeLocale = pathname.split("/")[1];
      if (!maybeLocale || !isAppLocale(maybeLocale)) {
        const acceptLang = request.headers.get("accept-language") ?? "";
        const targetLocale = acceptLang.toLowerCase().includes("pt")
          ? "pt-BR"
          : routingConfig.defaultLocale;
        const localizedPath = pathname === "/" ? "" : pathname;
        return NextResponse.redirect(
          new URL(`/${targetLocale}${localizedPath}${search}`, request.url),
        );
      }

      const response = NextResponse.next();
      response.cookies.set("NEXT_LOCALE", maybeLocale);
      return response;
    },
}));

import { proxy } from "./proxy";

function buildRequest(
  path: string,
  headers: Record<string, string> = {},
): NextRequest {
  return new NextRequest(new URL(path, "http://localhost:3000"), { headers });
}

describe("proxy", () => {
  it("redirects unlocalized /dashboard requests to the localized path first", () => {
    const response = proxy(
      buildRequest("/dashboard", { "accept-language": "en-US,en;q=0.9" }),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/en/dashboard",
    );
  });

  it("redirects /en/dashboard without session cookie to /en/sign-in with callbackUrl", () => {
    const response = proxy(buildRequest("/en/dashboard"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/en/sign-in?callbackUrl=%2Fen%2Fdashboard",
    );
    expect(response.cookies.get("NEXT_LOCALE")?.value).toBe("en");
  });

  it("redirects /pt-BR/dashboard and subpaths without session cookie to /pt-BR/sign-in with callbackUrl", () => {
    const rootResponse = proxy(buildRequest("/pt-BR/dashboard"));
    expect(rootResponse.status).toBe(307);
    expect(rootResponse.headers.get("location")).toBe(
      "http://localhost:3000/pt-BR/sign-in?callbackUrl=%2Fpt-BR%2Fdashboard",
    );
    expect(rootResponse.cookies.get("NEXT_LOCALE")?.value).toBe("pt-BR");

    const subpathResponse = proxy(
      buildRequest("/pt-BR/dashboard/notes?view=recent"),
    );
    expect(subpathResponse.status).toBe(307);
    expect(subpathResponse.headers.get("location")).toBe(
      "http://localhost:3000/pt-BR/sign-in?callbackUrl=%2Fpt-BR%2Fdashboard%2Fnotes%3Fview%3Drecent",
    );
  });

  it("allows /en/dashboard through when Better Auth session cookie is present", () => {
    const response = proxy(
      buildRequest("/en/dashboard", {
        cookie: "better-auth.session_token=test-token.signature",
      }),
    );

    expect(response.headers.get("location")).toBeNull();
    expect(response.status).toBe(200);
  });

  it("allows /en/sign-in through both without and with a session cookie", () => {
    const unauthenticated = proxy(buildRequest("/en/sign-in"));
    expect(unauthenticated.headers.get("location")).toBeNull();
    expect(unauthenticated.status).toBe(200);

    const withStaleCookie = proxy(
      buildRequest("/en/sign-in", {
        cookie: "better-auth.session_token=stale-token",
      }),
    );
    expect(withStaleCookie.headers.get("location")).toBeNull();
    expect(withStaleCookie.status).toBe(200);
  });
});
