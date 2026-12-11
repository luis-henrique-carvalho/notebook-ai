// shadcn-ignore: thin App Router wrapper delegating to feature view
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { VerifyEmailView } from "@/features/auth/views/verify-email-view";
import { routing } from "@/i18n/routing";

/**
 * Resolves localized metadata for the verify-email route.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const t = await getTranslations({
    locale: resolvedLocale,
    namespace: "Auth.verifyEmail",
  });

  return {
    title: t("title"),
    description: t("description"),
  };
}

/**
 * Localized verify-email page.
 */
export default async function VerifyEmailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale }, resolvedSearch] = await Promise.all([
    params,
    searchParams,
  ]);
  const resolvedLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  setRequestLocale(resolvedLocale);

  const email =
    typeof resolvedSearch.email === "string" ? resolvedSearch.email : undefined;
  const verified =
    resolvedSearch.verified === "1" || resolvedSearch.verified === "true";
  const token =
    typeof resolvedSearch.token === "string" ? resolvedSearch.token : undefined;
  const errorCode =
    typeof resolvedSearch.error === "string" ? resolvedSearch.error : undefined;

  return (
    <VerifyEmailView
      email={email}
      verified={verified}
      token={token}
      errorCode={errorCode}
    />
  );
}
