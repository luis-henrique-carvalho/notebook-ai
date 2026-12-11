import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { loadMessages, pickMessages } from "@/i18n/messages";
import { routing } from "@/i18n/routing";
import { requireAuthenticatedSession } from "@/lib/session.server";

/**
 * Shared protected layout enforcing an authenticated session for all private app routes.
 */
export default async function AppGroupLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  await requireAuthenticatedSession(locale);
  const messages = pickMessages(await loadMessages(locale), [
    "Common",
    "Dashboard",
    "Auth",
  ]);

  return (
    <NextIntlClientProvider messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
