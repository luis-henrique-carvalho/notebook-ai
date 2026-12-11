import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { getCurrentSession } from "@/features/auth/server/auth-queries.server";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

interface ResetPasswordViewProps {
  locale: AppLocale;
  token?: string;
  errorCode?: string;
}

/**
 * Server view for password reset confirmation that redirects authenticated sessions to the dashboard.
 */
export async function ResetPasswordView({
  locale,
  token,
  errorCode,
}: ResetPasswordViewProps) {
  const session = await getCurrentSession();
  if (session) {
    redirect({ href: "/dashboard", locale });
  }

  return <ResetPasswordForm token={token} errorCode={errorCode} />;
}
