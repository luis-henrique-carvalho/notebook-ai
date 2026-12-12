# 02: Stripe Checkout & Customer Portal Server Functions + /billing Page

**What to build:** Replace the unauthenticated `/api/checkout/stripe` stub with `"use server"` Server Functions (`createCheckoutAction` and `openBillingPortalAction`) that enforce an active `Session`, create/reuse the user's Stripe Customer, apply `STRIPE_TRIAL_DAYS` only when the `User` has never used a trial (`!trialUsed`), and build the localized protected `/[locale]/billing` page (registered in `proxy.ts`, `AppSidebar`, and `NavUser`) displaying current `Plan` status, upgrade options, and Customer Portal access.

**Blocked by:** 01: Billing Schema, Server Plan Catalog & Entitlement Queries

**Status:** ready-for-agent

- [ ] Unauthenticated `/api/checkout/stripe` stub is retired in favor of authenticated `createCheckoutAction` and `openBillingPortalAction` Server Functions
- [ ] `createCheckoutAction` grants Free Trial (`trial_period_days`) only when `STRIPE_TRIAL_DAYS > 0` and the `User` has `!trialUsed`, using localized `/${locale}/billing` success/cancel return URLs
- [ ] `openBillingPortalAction` opens a Stripe Billing Portal session for users with an existing `stripeCustomerId` and handles users without a customer record cleanly
- [ ] `/[locale]/billing` is protected by `proxy.ts` + `(app)` layout, linked from `AppSidebar` and `NavUser`, and fully localized in `en` and `pt-BR`
- [ ] Server Action tests (with mocked Stripe), component tests, and Playwright E2E redirect/render tests pass
