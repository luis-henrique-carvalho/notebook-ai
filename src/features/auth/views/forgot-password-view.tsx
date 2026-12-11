import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { getCurrentSession } from "@/features/auth/server/auth-queries.server";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

interface ForgotPasswordViewProps {
  locale: AppLocale;
}

/**
 * Server view for password reset requests that redirects authenticated sessions to the dashboard.
 */
export async function ForgotPasswordView({ locale }: ForgotPasswordViewProps) {
  const session = await getCurrentSession();
  if (session) {
    redirect({ href: "/dashboard", locale });
  }

  return <ForgotPasswordForm />;
}
