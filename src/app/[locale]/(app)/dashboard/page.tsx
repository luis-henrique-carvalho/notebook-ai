// shadcn-ignore: thin App Router wrapper delegating to feature view
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DashboardView } from "@/features/dashboard/views/dashboard-view";
import { routing } from "@/i18n/routing";

/**
 * Resolves localized metadata for the protected dashboard route.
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
    namespace: "Dashboard.metadata",
  });

  return {
    title: t("title"),
    description: t("description"),
  };
}

/**
 * Localized protected dashboard page.
 */
export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  return <DashboardView locale={locale} />;
}
