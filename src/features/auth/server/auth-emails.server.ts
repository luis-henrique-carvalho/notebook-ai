import "server-only";

import { createTranslator } from "next-intl";
import { loadMessages } from "@/i18n/messages";
import { type AppLocale, isAppLocale, routing } from "@/i18n/routing";
import { resend } from "@/lib/resend";

const DEFAULT_FROM_EMAIL = "NotebookAi <onboarding@resend.dev>";

type AuthEmailKind = "verification" | "passwordReset";

interface AuthEmailRecipient {
  name: string;
  email: string;
}

export interface SendAuthEmailParams {
  user: AuthEmailRecipient;
  url: string;
  request?: Request;
}

function matchSupportedLocale(candidate: string): AppLocale | null {
  const trimmed = candidate.trim();
  if (!trimmed) {
    return null;
  }

  if (isAppLocale(trimmed)) {
    return trimmed;
  }

  const lower = trimmed.toLowerCase();
  const exactInsensitive = routing.locales.find(
    (locale) => locale.toLowerCase() === lower,
  );
  if (exactInsensitive) {
    return exactInsensitive;
  }

  const primary = lower.split("-")[0];
  if (!primary) {
    return null;
  }

  return (
    routing.locales.find((locale) => {
      const localeLower = locale.toLowerCase();
      return localeLower === primary || localeLower.startsWith(`${primary}-`);
    }) ?? null
  );
}

function extractLocaleFromReferer(referer: string | null): AppLocale | null {
  if (!referer) {
    return null;
  }

  try {
    const { pathname } = new URL(referer);
    const firstSegment = pathname.split("/")[1];
    return firstSegment && isAppLocale(firstSegment) ? firstSegment : null;
  } catch {
    return null;
  }
}

function extractLocaleFromCookie(
  cookieHeader: string | null,
): AppLocale | null {
  if (!cookieHeader) {
    return null;
  }

  for (const part of cookieHeader.split(";")) {
    const [rawName, ...rawValueParts] = part.trim().split("=");
    if (rawName !== "NEXT_LOCALE") {
      continue;
    }

    const decoded = decodeURIComponent(rawValueParts.join("="));
    if (isAppLocale(decoded)) {
      return decoded;
    }
  }

  return null;
}

function extractLocaleFromAcceptLanguage(
  header: string | null,
): AppLocale | null {
  if (!header) {
    return null;
  }

  const candidates = header
    .split(",")
    .map((entry) => {
      const [tag, ...params] = entry.trim().split(";");
      const qParam = params.find((param) => param.trim().startsWith("q="));
      const qValue = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1;
      return {
        tag: tag ?? "",
        q: Number.isFinite(qValue) ? qValue : 0,
      };
    })
    .sort((a, b) => b.q - a.q);

  for (const candidate of candidates) {
    const matched = matchSupportedLocale(candidate.tag);
    if (matched) {
      return matched;
    }
  }

  return null;
}

/**
 * Resolves the active application locale from request referer, `NEXT_LOCALE` cookie, or `Accept-Language`.
 */
export function resolveLocaleFromRequest(request?: Request): AppLocale {
  if (!request) {
    return routing.defaultLocale;
  }

  return (
    extractLocaleFromReferer(request.headers.get("referer")) ??
    extractLocaleFromCookie(request.headers.get("cookie")) ??
    extractLocaleFromAcceptLanguage(request.headers.get("accept-language")) ??
    routing.defaultLocale
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function buildEmailContent(
  kind: AuthEmailKind,
  locale: AppLocale,
  recipientName: string,
  url: string,
) {
  const messages = await loadMessages(locale);
  const t = createTranslator({
    locale,
    messages,
    namespace: "Auth.emails",
  });

  const displayName = recipientName.trim() || t("fallbackRecipient");
  const subject = t(`${kind}.subject`);
  const heading = t(`${kind}.heading`);
  const greeting = t(`${kind}.greeting`, { name: displayName });
  const body = t(`${kind}.body`);
  const ctaLabel = t(`${kind}.ctaLabel`);
  const fallbackLabel = t(`${kind}.fallbackLabel`);
  const footer = t(`${kind}.footer`);
  const safeUrl = escapeHtml(url);

  const html = [
    `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #18181b;">`,
    `  <h1 style="font-size: 20px; margin: 0 0 16px;">${escapeHtml(heading)}</h1>`,
    `  <p style="margin: 0 0 12px;">${escapeHtml(greeting)}</p>`,
    `  <p style="margin: 0 0 24px; line-height: 1.5;">${escapeHtml(body)}</p>`,
    `  <p style="margin: 0 0 24px;">`,
    `    <a href="${safeUrl}" style="display: inline-block; padding: 10px 18px; background: #18181b; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 500;">${escapeHtml(ctaLabel)}</a>`,
    `  </p>`,
    `  <p style="margin: 0 0 8px; font-size: 13px; color: #52525b;">${escapeHtml(fallbackLabel)}</p>`,
    `  <p style="margin: 0 0 24px; font-size: 13px; word-break: break-all; color: #27272a;">${safeUrl}</p>`,
    `  <hr style="border: 0; border-top: 1px solid #e4e4e7; margin: 24px 0;" />`,
    `  <p style="margin: 0; font-size: 12px; color: #71717a;">${escapeHtml(footer)}</p>`,
    `</div>`,
  ].join("\n");

  const text = [
    heading,
    "",
    greeting,
    "",
    body,
    "",
    `${ctaLabel}: ${url}`,
    "",
    footer,
  ].join("\n");

  return { subject, html, text };
}

function hasLiveResendKey(): boolean {
  const key = process.env.RESEND_API_KEY?.trim();
  return Boolean(
    key && key !== "re_your_api_key_here" && key !== "re_placeholder",
  );
}

function isLocalhostUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return (
      hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1"
    );
  } catch {
    return false;
  }
}

async function deliverAuthEmail(
  kind: AuthEmailKind,
  { user, url, request }: SendAuthEmailParams,
): Promise<void> {
  const locale = resolveLocaleFromRequest(request);
  const { subject, html, text } = await buildEmailContent(
    kind,
    locale,
    user.name,
    url,
  );

  if (!hasLiveResendKey()) {
    const isProduction = process.env.NODE_ENV === "production";
    if (isProduction && !isLocalhostUrl(url)) {
      throw new Error("RESEND_API_KEY must be configured in production");
    }

    console.info("[auth-email]", {
      type: kind,
      to: user.email,
      locale,
      subject,
      ...(isProduction ? {} : { url }),
    });
    return;
  }

  const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;
  const { error } = await resend.emails.send({
    from,
    to: user.email,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(`Failed to send ${kind} email: ${error.message}`);
  }
}

/**
 * Sends a localized email verification link via Resend (or logs in non-production without a live key).
 */
export async function sendVerificationEmailMessage(
  params: SendAuthEmailParams,
): Promise<void> {
  await deliverAuthEmail("verification", params);
}

/**
 * Sends a localized password reset link via Resend (or logs in non-production without a live key).
 */
export async function sendPasswordResetEmailMessage(
  params: SendAuthEmailParams,
): Promise<void> {
  await deliverAuthEmail("passwordReset", params);
}
