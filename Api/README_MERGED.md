# BookBazar API - Merged Version

This API was merged from two independently modified API copies.

## Merge strategy
- Preserved the database-backed implementations where one version had replaced them with in-memory/mock data.
- Preserved password-reset, profile-email verification, username validation, OTP lockout/cooldown, community approval, Supabase community-image upload, and SMTP delivery verification.
- Preserved the newer subscription plan IDs/names (`plan-basic`, `plan-premium`) and simplified subscription UX with no per-plan book selection.
- Subscription access is active + non-expired and applies to all books; individual confirmed purchases continue to grant access independently.
- Razorpay verification activates the selected subscription only after signature and amount verification.
- Secrets/config files from the source archive were not modified.

## Important
Review `.env` and `config/firebase-service-account.json` before sharing this archive with anyone else. Rotate credentials if either file contains credentials that have been exposed outside your trusted environment.
