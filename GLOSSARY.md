# NotebookAi Domain Glossary

Canonical terms for authentication, session lifecycle, and localization across the codebase.

## Language

**User**:
A verified or pending person identity persisted in the auth database with a unique email address.
_Avoid_: Account (reserved for auth provider links), Member, Profile

**Account**:
An authentication provider credential or OAuth link (such as email/password or Google) attached to a **User**.
_Avoid_: User, Tenant, Workspace

**Session**:
An active, revocable authentication grant issued to a **User** and tracked by cookie and database token.
_Avoid_: Login state, Auth cookie alone

**Verification**:
A time-bounded single-use token record used to confirm email ownership or authorize password reset for a **User**.
_Avoid_: OTP code (when link-based), Confirmation object

**Locale**:
An active application language identifier (`en` or `pt-BR`) carried in the URL path prefix and user preference cookie.
_Avoid_: Lang, Language code, Region
