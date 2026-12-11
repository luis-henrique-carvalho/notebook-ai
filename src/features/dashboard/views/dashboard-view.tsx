import { BookOpenIcon, CheckCircle2Icon, ClockIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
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
import { requireAuthenticatedSession } from "@/features/auth/server/auth-queries.server";
import { SignOutButton } from "@/features/dashboard/components/sign-out-button";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

interface DashboardViewProps {
  locale: AppLocale;
}

/**
 * Authenticated workspace dashboard enforcing session verification via the auth DAL.
 */
export async function DashboardView({ locale }: DashboardViewProps) {
  const session = await requireAuthenticatedSession(locale);
  const [tDashboard, tCommon] = await Promise.all([
    getTranslations("Dashboard"),
    getTranslations("Common"),
  ]);

  return (
    <div className="flex min-h-dvh flex-col bg-muted/30 text-foreground">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex min-h-11 shrink-0 items-center gap-2 font-semibold tracking-tight text-foreground sm:min-h-9"
          >
            <BookOpenIcon className="size-5 text-primary" aria-hidden="true" />
            <span>{tCommon("brandName")}</span>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <LocaleSwitcher />
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
        <section className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
            {tDashboard("welcome", { name: session.user.name })}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            {tDashboard("subtitle")}
          </p>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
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
                        <ClockIcon
                          data-icon="inline-start"
                          aria-hidden="true"
                        />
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
    </div>
  );
}
