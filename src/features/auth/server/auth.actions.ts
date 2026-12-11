"use server";

import { headers } from "next/headers";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { auth } from "@/lib/auth";

/**
 * Signs out the active user session and redirects to the localized sign-in page.
 */
export async function signOutAction(locale: AppLocale): Promise<never> {
  await auth.api.signOut({
    headers: await headers(),
  });

  return redirect({ href: "/sign-in", locale });
}
