# BookBazar API — merged from Api(1).zip and Api 3.zip

## Merge decisions

- Base: `Api(1).zip`, retaining its hardened Firebase Admin configuration, Firebase configuration test, README guidance, and `.gitignore` behavior.
- Preserved `Api 3.zip` backward compatibility for batch book status updates: accepts both `ids` and `bookIds`.
- Preserved `Api 3.zip` notification image support: accepts `image` or `imageUrl`, stores the resolved image URL under both fields, and defines both fields in the Notification model.
- Kept the existing common API routes, models, controllers, scripts, and other files from the base archive.

## Files with functional changes merged

- `controllers/bookController.js`
- `controllers/notificationController.js`
- `models/Notification.js`

## Other differences resolved

- Firebase setup: kept the stronger validation and environment-specific credential handling from `Api(1).zip`.
- `.env.example` and `README.md`: kept the Firebase instructions consistent with the selected Firebase implementation.
- `.gitignore`: kept the broader service-account JSON ignore rule from `Api(1).zip`.
- Test coverage: kept `test/firebaseConfig.test.js`, present only in `Api(1).zip`.

## Security and setup

- The source `.env` file is deliberately excluded because it may contain secrets. Create `.env` from `.env.example` and enter your own credentials.
- Firebase service-account JSON files are not included. Configure `FIREBASE_SERVICE_ACCOUNT_JSON` in Render; for local development, use the documented ignored file path.
- `node_modules` is not included. Run `npm install` before starting the API.

## Validation

Syntax checks should be run with `node --check` on changed JavaScript files. Full integration behavior still depends on the configured MongoDB, Firebase, Supabase, payment, email, and SMS services.
