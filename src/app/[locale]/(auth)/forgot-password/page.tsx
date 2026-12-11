import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ForgotPasswordView } from "@/features/auth/views/forgot-password-view";
import { routing } from "@/i18n/routing";

/**
 * Resolves localized metadata for the forgot-password route.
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
    namespace: "Auth.forgotPassword",
  });

  return {
    title: t("title"),
    description: t("description"),
  };
}

/**
 * Localized forgot-password page.
 */
export default async function ForgotPasswordPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const resolvedLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  setRequestLocale(resolvedLocale);

  return <ForgotPasswordView locale={resolvedLocale} />;
}
