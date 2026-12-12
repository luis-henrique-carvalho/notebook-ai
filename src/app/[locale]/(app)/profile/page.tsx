import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/shared/page-header";
import { ChangePasswordForm } from "@/features/profile/components/change-password-form";
import { ProfileDetailsForm } from "@/features/profile/components/profile-details-form";
import { ProfileOverviewCard } from "@/features/profile/components/profile-overview-card";
import { resolveAppLocale, routing } from "@/i18n/routing";
import { requireAuthenticatedSession } from "@/lib/session.server";

/**
 * Resolves localized metadata for the protected user profile route.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: resolveAppLocale(locale),
    namespace: "Profile.metadata",
  });

  return {
    title: t("title"),
    description: t("description"),
  };
}

/**
 * Protected user profile page for managing display name, avatar, and password security.
 */
export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const session = await requireAuthenticatedSession(locale);
  const tProfile = await getTranslations("Profile");

  return (
    <main className="flex flex-1 flex-col gap-6 px-4 py-6 lg:px-6">
      <PageHeader
        title={tProfile("title")}
        description={tProfile("subtitle")}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ProfileOverviewCard user={session.user} locale={locale} />
        </div>
        <div className="flex flex-col gap-6 lg:col-span-7">
          <ProfileDetailsForm user={session.user} />
          <ChangePasswordForm />
        </div>
      </div>
    </main>
  );
}
