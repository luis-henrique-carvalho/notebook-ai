# 02: Active Sessions & Connected OAuth Accounts Management

**What to build:** Add self-service security management cards on `/[locale]/profile` allowing an authenticated `User` to inspect their active `Session`s (distinguishing the current session from other devices), revoke individual or all other sessions, and view, link, or safely unlink connected OAuth `Account`s (such as Google) while preventing account lock-out if no password credential fallback exists.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Authenticated `User`s see a localized list of active `Session`s with device/IP metadata and can revoke a single other session or all other sessions
- [ ] Revoking another session invalidates that `Session` in PostgreSQL immediately without logging out the current session
- [ ] Authenticated `User`s see connected authentication `Account`s (credential and Google OAuth) and can link Google or unlink an OAuth provider safely
- [ ] Unlinking the sole sign-in method is blocked with a clear localized warning so a `User` cannot lock themselves out
- [ ] All UI copy is localized in `en` and `pt-BR` with zero horizontal overflow, and component + integration tests pass
