import type { ReactNode } from "react";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { routing } from "@/i18n/routing";

/**
 * Shared layout for localized authentication routes.
 */
export default async function AuthGroupLayout({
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

  return <AuthShell>{children}</AuthShell>;
}
