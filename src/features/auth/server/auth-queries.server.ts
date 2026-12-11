import "server-only";

import { headers } from "next/headers";
import { cache } from "react";
import type { AuthSessionDTO } from "@/features/auth/auth.schemas";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { auth } from "@/lib/auth";

/**
 * Reads and normalizes the current Better Auth session for the active request.
 */
export const getCurrentSession = cache(
  async (): Promise<AuthSessionDTO | null> => {
    const result = await auth.api.getSession({
      headers: await headers(),
    });

    if (!result?.user || !result?.session) {
      return null;
    }

    return {
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        emailVerified: result.user.emailVerified,
        image: result.user.image ?? null,
      },
      session: {
        id: result.session.id,
        expiresAt:
          result.session.expiresAt instanceof Date
            ? result.session.expiresAt
            : new Date(result.session.expiresAt),
      },
    };
  },
);

/**
 * Enforces an authenticated session in Server Components, redirecting unauthenticated callers to sign-in.
 */
export async function requireAuthenticatedSession(
  locale: AppLocale,
): Promise<AuthSessionDTO> {
  const currentSession = await getCurrentSession();
  if (!currentSession) {
    return redirect({ href: "/sign-in", locale });
  }

  return currentSession;
}
