import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { getCurrentSession } from "@/features/auth/server/auth-queries.server";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

interface SignUpViewProps {
  locale: AppLocale;
}

/**
 * Server view for registration that redirects authenticated sessions to the dashboard.
 */
export async function SignUpView({ locale }: SignUpViewProps) {
  const session = await getCurrentSession();
  if (session) {
    redirect({ href: "/dashboard", locale });
  }

  return <SignUpForm />;
}
