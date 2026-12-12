# 01: Local VersityGW S3 Emulator & Reusable StorageObject Helpers

**What to build:** Add a local S3-compatible VersityGW service to the development Docker Compose setup (with auto-created bucket, CORS, and WebUI), document optional S3 environment variables, and build generic server-only `StorageObject` helpers supporting upload, read, delete, presigned upload/download URLs, user-scoped object key sanitization, magic-byte image buffer validation, and optional S3 readiness reporting in `/api/health`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Development Docker Compose configuration includes a healthy S3-compatible VersityGW service with pre-created bucket and CORS enabled, while the test Docker Compose stays PostgreSQL-only
- [ ] Server-only `StorageObject` helpers upload, read, delete, generate presigned upload/download URLs, check bucket health, and enforce safe user-scoped keys (`users/<userId>/...`) blocking path traversal
- [ ] Image validation rejects unsupported MIME types, empty payloads, oversized buffers, and spoofed headers whose magic bytes do not match PNG, JPEG, or WebP
- [ ] `/api/health` includes storage health when S3 environment variables are configured and skips gracefully when unconfigured
- [ ] Unit and mocked-S3 integration tests pass with ESLint and TypeScript typecheck green
