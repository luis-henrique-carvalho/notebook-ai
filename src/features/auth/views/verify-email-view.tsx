import { VerifyEmailCard } from "@/features/auth/components/verify-email-card";

interface VerifyEmailViewProps {
  email?: string;
  verified?: boolean;
  token?: string;
  errorCode?: string;
}

/**
 * Server view for email verification status and resend prompts, preserving access after auto-sign-in.
 */
export async function VerifyEmailView({
  email,
  verified = false,
  token,
  errorCode,
}: VerifyEmailViewProps) {
  return (
    <VerifyEmailCard
      email={email}
      verified={verified}
      token={token}
      errorCode={errorCode}
    />
  );
}
