// shadcn-ignore: thin App Router wrapper delegating to feature view
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SignInView } from "@/features/auth/views/sign-in-view";
import { routing } from "@/i18n/routing";

/**
 * Resolves localized metadata for the sign-in route.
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
    namespace: "Auth.signIn",
  });

  return {
    title: t("title"),
    description: t("description"),
  };
}

/**
 * Localized sign-in page.
 */
export default async function SignInPage({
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

  const callbackUrl =
    typeof resolvedSearch.callbackUrl === "string"
      ? resolvedSearch.callbackUrl
      : undefined;
  const resetSuccess = resolvedSearch.reset === "success";

  return (
    <SignInView
      locale={resolvedLocale}
      callbackUrl={callbackUrl}
      resetSuccess={resetSuccess}
    />
  );
}
