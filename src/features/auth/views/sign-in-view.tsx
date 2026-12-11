import { SignInForm } from "@/features/auth/components/sign-in-form";
import { getCurrentSession } from "@/features/auth/server/auth-queries.server";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

interface SignInViewProps {
  locale: AppLocale;
  callbackUrl?: string;
  resetSuccess?: boolean;
}

/**
 * Server view for sign-in that redirects authenticated sessions to the dashboard.
 */
export async function SignInView({
  locale,
  callbackUrl,
  resetSuccess = false,
}: SignInViewProps) {
  const session = await getCurrentSession();
  if (session) {
    redirect({ href: "/dashboard", locale });
  }

  return <SignInForm callbackUrl={callbackUrl} resetSuccess={resetSuccess} />;
}
