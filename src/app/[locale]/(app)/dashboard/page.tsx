import type { Metadata } from "next";
import { BookOpenIcon, CheckCircle2Icon, ClockIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChartAreaInteractive } from "@/components/chart-area-interactive";
import { DataTable } from "@/components/data-table";
import { SectionCards } from "@/components/section-cards";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { Typography } from "@/components/ui/typography";
import dashboardData from "@/features/dashboard/data/dashboard-data.json";
import { resolveAppLocale, routing } from "@/i18n/routing";
import { requireAuthenticatedSession } from "@/lib/session.server";

/**
 * Resolves localized metadata for the protected dashboard route.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: resolveAppLocale(locale),
    namespace: "Dashboard.metadata",
  });

  return {
    title: t("title"),
    description: t("description"),
  };
}

/**
 * Localized protected dashboard page backed by the global server session DAL.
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

  const session = await requireAuthenticatedSession(locale);
  const [tDashboard, tCommon] = await Promise.all([
    getTranslations("Dashboard"),
    getTranslations("Common"),
  ]);

  return (
    <main className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6">
      <section className="flex flex-col gap-2 px-4 lg:px-6">
        <Typography variant="h1" className="text-2xl font-semibold sm:text-3xl">
          {tDashboard("welcome", { name: session.user.name })}
        </Typography>
        <Typography variant="muted" className="max-w-2xl text-sm sm:text-base">
          {tDashboard("subtitle")}
        </Typography>
      </section>

      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <SectionCards />
        <div className="px-4 lg:px-6">
          <ChartAreaInteractive />
        </div>
        <DataTable data={dashboardData} />
      </div>

      <div className="grid grid-cols-1 gap-6 px-4 lg:grid-cols-12 lg:px-6">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>{tDashboard("sessionSectionTitle")}</CardTitle>
            <CardDescription>{tDashboard("title")}</CardDescription>
          </CardHeader>
          <Separator />
          <CardContent>
            <dl className="flex flex-col gap-4 text-sm">
              <div className="flex flex-col gap-1">
                <dt className="text-xs font-medium text-muted-foreground">
                  {tDashboard("identityLabel")}
                </dt>
                <dd className="font-medium break-words text-foreground">
                  {session.user.name}
                </dd>
              </div>

              <div className="flex flex-col gap-1">
                <dt className="text-xs font-medium text-muted-foreground">
                  {tDashboard("emailLabel")}
                </dt>
                <dd className="font-medium break-all text-foreground">
                  {session.user.email}
                </dd>
              </div>

              <div className="flex flex-col gap-1.5">
                <dt className="text-xs font-medium text-muted-foreground">
                  {tDashboard("verificationStatusLabel")}
                </dt>
                <dd>
                  <Badge
                    variant={
                      session.user.emailVerified ? "secondary" : "outline"
                    }
                  >
                    {session.user.emailVerified ? (
                      <CheckCircle2Icon
                        data-icon="inline-start"
                        aria-hidden="true"
                      />
                    ) : (
                      <ClockIcon data-icon="inline-start" aria-hidden="true" />
                    )}
                    {session.user.emailVerified
                      ? tDashboard("verifiedBadge")
                      : tDashboard("unverifiedBadge")}
                  </Badge>
                </dd>
              </div>

              <div className="flex flex-col gap-1">
                <dt className="text-xs font-medium text-muted-foreground">
                  {tDashboard("languagePreference")}
                </dt>
                <dd className="font-medium text-foreground">
                  {tCommon(`locales.${locale}`)}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className="flex flex-col lg:col-span-7">
          <CardHeader>
            <CardTitle>{tDashboard("quickActionsTitle")}</CardTitle>
            <CardDescription>{tDashboard("subtitle")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1">
            <Empty className="border bg-muted/20">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BookOpenIcon aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{tDashboard("emptyTitle")}</EmptyTitle>
                <EmptyDescription>
                  {tDashboard("emptyDescription")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
