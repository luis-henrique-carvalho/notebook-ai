// shadcn-ignore: thin App Router wrapper delegating to feature view
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ResetPasswordView } from "@/features/auth/views/reset-password-view";
import { routing } from "@/i18n/routing";

/**
 * Resolves localized metadata for the reset-password route.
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
    namespace: "Auth.resetPassword",
  });

  return {
    title: t("title"),
    description: t("description"),
  };
}

/**
 * Localized reset-password page.
 */
export default async function ResetPasswordPage({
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

  const token =
    typeof resolvedSearch.token === "string" ? resolvedSearch.token : undefined;
  const errorCode =
    typeof resolvedSearch.error === "string" ? resolvedSearch.error : undefined;

  return (
    <ResetPasswordView
      locale={resolvedLocale}
      token={token}
      errorCode={errorCode}
    />
  );
}
