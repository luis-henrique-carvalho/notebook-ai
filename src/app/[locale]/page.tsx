import { setRequestLocale } from "next-intl/server";
import { LandingView } from "@/features/landing/views/landing-view";

/**
 * Localized landing page entry route.
 */
export default async function LocaleHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <LandingView />;
}
