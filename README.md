# BORROW

Mobile-first South African peer-to-peer borrowing marketplace.

## Current build status
This commit replaces the Fedemic AI front end with the BORROW marketplace interface. The current interface is a **local demo**, not a production marketplace: demo listings and requests are stored in the current browser only. No real accounts, payments, security deposits, identity checks, email/SMS reminders, or refunds are processed.

## Product rules
- Lenders: one-time $5 lifetime membership (payment provider required before collection).
- Borrowers: free membership.
- Every approved borrowing requires a security deposit (payment provider and compliant deposit handling required).
- Borrower residential address is private, never shown on public profiles/listings, and must only be handled by a secure server with strict access controls. This demo does not persist or transmit home addresses.

## Run
```sh
npm install
npm run dev
npm run build
```

## Production blockers
1. Connect a secure backend/database (Cloudflare D1 or equivalent) with authentication and server-side authorization.
2. Add private address encryption/access controls; do not store addresses in browser storage or public listing data.
3. Integrate a supported payment provider and legally appropriate deposit authorization, holding, release, refunds and disputes.
4. Add identity/phone verification, notifications, moderation, audit logs, abuse reporting and tested return/dispute workflows.
5. Configure production domain, backups, monitoring, privacy notice, terms and POPIA-aligned processes.

Never represent demo actions as real payments, verified identities, or production-ready transactions.