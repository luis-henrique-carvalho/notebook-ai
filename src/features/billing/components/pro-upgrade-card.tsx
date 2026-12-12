"use client";

import { CreditCardIcon, SparklesIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Typography } from "@/components/ui/typography";
import type {
  BillingInterval,
  EntitlementDTO,
} from "@/features/billing/billing.schemas";

interface ProUpgradeCardProps {
  entitlement: EntitlementDTO;
  interval: BillingInterval;
  isPending: boolean;
  onIntervalChange: (interval: BillingInterval) => void;
  onUpgrade: () => void;
}

/**
 * Interactive Pro Plan upgrade card with Monthly/Annual selector and trial eligibility note.
 */
export function ProUpgradeCard({
  entitlement,
  interval,
  isPending,
  onIntervalChange,
  onUpgrade,
}: ProUpgradeCardProps) {
  const t = useTranslations("Billing");

  const proPrice =
    interval === "month"
      ? t("plans.pro.priceMonthly")
      : t("plans.pro.priceAnnual");
  const proPeriod =
    interval === "month"
      ? t("plans.pro.periodMonth")
      : t("plans.pro.periodYear");

  return (
    <Card className="flex flex-col border-primary/40 lg:col-span-6">
      <CardHeader>
        <CardTitle>{t("plans.pro.name")}</CardTitle>
        <CardAction>
          <Tabs
            value={interval}
            onValueChange={(value) => {
              if (value === "month" || value === "year") {
                onIntervalChange(value);
              }
            }}
          >
            <TabsList>
              <TabsTrigger value="month">
                {t("billingToggle.monthly")}
              </TabsTrigger>
              <TabsTrigger value="year">
                {t("billingToggle.annual")}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardAction>
        <CardDescription>{t("plans.pro.description")}</CardDescription>
      </CardHeader>
      <Separator />
      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-semibold tabular-nums">
            {proPrice}
          </span>
          <span className="text-sm text-muted-foreground">{proPeriod}</span>
        </div>

        {entitlement.trialEligible ? (
          <Typography variant="muted" className="text-sm">
            {t("plans.pro.trialEligibleNote", {
              days: entitlement.trialDays,
            })}
          </Typography>
        ) : entitlement.trialDays > 0 ? (
          <Typography variant="muted" className="text-xs">
            {t("plans.pro.trialUsedNote")}
          </Typography>
        ) : null}
      </CardContent>
      <CardFooter className="mt-auto">
        <Button className="w-full" disabled={isPending} onClick={onUpgrade}>
          {isPending ? (
            <Spinner aria-hidden="true" />
          ) : entitlement.trialEligible ? (
            <SparklesIcon data-icon="inline-start" aria-hidden="true" />
          ) : (
            <CreditCardIcon data-icon="inline-start" aria-hidden="true" />
          )}
          {isPending
            ? t("plans.pro.redirecting")
            : entitlement.trialEligible
              ? t("plans.pro.ctaStartTrial", {
                  days: entitlement.trialDays,
                })
              : t("plans.pro.ctaUpgrade")}
        </Button>
      </CardFooter>
    </Card>
  );
}
