# BORRO API (prepared, not deployed)

This isolated Worker package is intended to replace the current inline Worker only after review and deployment testing. It targets the existing Cloudflare D1 database `fedemic-cloud` through the existing `DB` binding and preserves the marketplace listing/request endpoints.

## Authentication
- Better Auth email/password endpoints: `/api/auth/*`
- D1 tables for Better Auth are in `migrations/0001_auth.sql`.
- Existing `BETTER_AUTH_SECRET` Worker secret is reused; never commit its value.
- Set `FRONTEND_URL` as a Worker variable to the exact BORRO frontend origin before enabling browser sign-in.
- The browser client must use credentialed requests and the frontend/API cookie policy must be tested before treating login as production-ready.

## Existing marketplace schema
The existing `borrow_listings.deposit` column is still NOT NULL. This API writes zero to that legacy column for compatibility and never returns it or asks for a deposit. No D1 table is dropped or rebuilt.

## Deploy only after review
From this directory:
```sh
npm install
npm run typecheck
npx wrangler d1 migrations apply fedemic-cloud --remote
npm run deploy
```

Do not deploy until the migration has been reviewed and the exact BORRO frontend origin is configured. This package is preparation, not proof that authentication or payments are live.
## Free image hosting (Cloudinary)
- Create a Cloudinary account and create an **unsigned upload preset** for image uploads.
- Restrict preset to JPEG, PNG and WebP and set a size limit of 3 MB if available.
- Set Worker variables: `CLOUDINARY_CLOUD_NAME` and `CLOUDINARY_UPLOAD_PRESET` (preset name).
- No R2 binding is required. The API proxies uploads so the marketplace doesn't expose the upload configuration in frontend code.
- Uploads are public product/listing images; don't upload sensitive/private photos.
