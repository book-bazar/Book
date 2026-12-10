# BookBazar Common API (Admin Web + Customer App + Author Web)

This is one shared backend for the independently developed Admin Web, Customer App, and Author Web. Keep all clients pointed at this same API base URL so they share MongoDB data and authentication.

## Included
- Admin, customer, author, and vendor endpoints
- Persistent cart, orders, wishlist, subscriptions, and payment endpoints
- Book upload/access and Supabase storage integration
- Community posts, private-account visibility, follows, personal chat requests, chat unread counts, and push notification services
- Email/SMS OTP, password reset, login lockout, and FCM token registration
- Render deployment configuration and tests

## Setup
1. Copy `.env.example` to `.env` and fill in real values locally or in your hosting provider's environment settings.
2. Configure MongoDB, JWT, Supabase, Firebase Admin, email/SMS, and payment credentials as needed.
3. Run `npm install`.
4. Run `npm test` to execute the included tests.
5. Run `npm start` to start the API (default local port 5004).

## Firebase Admin credentials
For local development, save the Firebase service-account JSON as `Api/config/firebase-service-account.json`; the path is resolved from the API project, independent of the terminal's working directory. This file is Git-ignored. In production, set `NODE_ENV=production` and configure `FIREBASE_SERVICE_ACCOUNT_JSON` with the complete service-account JSON in the hosting provider's secret environment settings. The environment value is preferred in production, while the local file is preferred in development. Invalid or missing credentials disable push notifications and produce a credential-safe diagnostic.

## Supabase Storage credentials
Set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in the API host's environment. If `SUPABASE_SECRET_KEY` is a new-format `sb_secret_...` API key, also set `SUPABASE_SERVICE_ROLE_KEY` to the same project's legacy `service_role` JWT. The API key is sent as `apikey`; the service-role JWT is sent only in the server-side Storage `Authorization` header. Never put either secret in a client app or commit it to source control.

Admin notifications scheduled through `/api/notifications/send` are persisted with their execution time. The API checks for due notifications every 10 seconds after MongoDB connects, sends them through Firebase Cloud Messaging, and records the delivery result. The API process must remain running for scheduled delivery.

Scheduled discount codes are re-evaluated against their start and expiry timestamps and persisted as active or expired by the API's 10-second discount scheduler. The customer app refreshes banners while the Home screen is focused so newly activated offers appear without restarting the app.

Admins can review and moderate real customer book reviews through the authenticated `/api/admin/reviews` endpoints. New reviews are pending moderation; only approved reviews (and legacy reviews without a status) are shown by the customer review endpoint.

Customer support requests and conversation messages are saved to the support-ticket record. Customers can list their tickets and read/reply through authenticated `/api/customer/support-tickets` endpoints; admins can list tickets and read/reply through authenticated `/api/admin/support-tickets` endpoints. Ticket IDs use a short sequential `BB-H01` format; existing longer IDs are migrated when tickets are next listed or created. The allowed status flow is `open` → `In Progress` → `Resolved`, or `open` → `rejected`; rejected tickets remain in the database and Rejected history. Stored `open` tickets are displayed as “Request” in the Admin UI. Ticket conversations are read-only unless the ticket is In Progress.

Books retain MongoDB `_id` values for internal relationships and also receive a unique sequential `bookId` such as `BB-B01`. Before rolling out this change, run `npm run migrate:book-ids` to audit existing records, then `npm run migrate:book-ids:apply` to assign IDs and create the unique index. The apply command is idempotent and preserves existing book records and IDs.

Communities retain MongoDB `_id` values for internal relationships and also receive a unique sequential `communityId` such as `BB-BC01`. Run `npm run migrate:community-ids` to audit existing records, then `npm run migrate:community-ids:apply` to assign IDs and create the unique index. Community IDs use a separate counter document in the shared sequential counter collection; the apply command preserves existing community records and already assigned IDs.

Vendors, author records (including legacy author-role user profiles), and customer-role users receive independent sequential `vendorId` (`BB-V01`), `authorId` (`BB-A01`), and `customerId` (`BB-CU01`) values. Run `npm run migrate:account-ids` to audit existing accounts, then `npm run migrate:account-ids:apply` to backfill missing IDs and create unique indexes. Each type uses a separate key in the shared counter collection; MongoDB `_id` values remain the internal relationship identifiers.

## Security
The local `.env` and Firebase service-account JSON are intentionally excluded. Do not commit credentials or upload them in shared archives. Configure secrets through local environment variables or Render Environment settings.

## Deployment
The server binds to `0.0.0.0` for hosted deployment. Review `render.yaml` and set all required environment variables in Render before deploying.
