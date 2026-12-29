---
"@eventcatalog/core": patch
---

Fix authentication for catalogs with a non-root `base`: the sign-in routes are public again, redirects and links keep the base path, and Auth.js (including OAuth callback URLs) runs under it. If your OAuth provider has a callback URL without the base path, update it to `<base>/api/auth/callback/<provider>`.
