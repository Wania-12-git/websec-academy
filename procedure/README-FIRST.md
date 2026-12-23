# WebSec Academy — delivery package and installation order

This package contains the current corrected application snapshot, the registration validator, the proposed database migration, and the procedure/checklist files. It is a staged delivery, **not yet the final teacher-assignment/admin/no-modules redesign**.

## Critical database warning

**Do not run `database/migrations/001-platform-redesign.sql` yet.** The current application snapshot still contains routes/controllers/UI that reference the old modules, class-code and enrollment model. Running the migration before the matching application-code redesign is complete would break those features. The migration is included for the later coordinated cutover only.

Your existing backup is essential. Keep it unchanged and do not reset, reseed, or delete existing records.

## What's included

- `server/` and `public/`: complete current application snapshot.
- `server/middleware/validateRegistration.js`: registration validation; password minimum remains 8; teacher registration remains supported; public registration cannot create admins.
- `database/migrations/001-platform-redesign.sql`: proposed schema migration; staged only, not for execution yet.
- `FIXES-AND-TESTING.md`: existing application-fix notes.
- `procedure/README-FIRST.md`: this installation and sequencing guide.
- `procedure/POST-MIGRATION-VERIFICATION.sql`: verification queries to run only after the coordinated migration.

## Step 1 — Preserve your local project

1. Stop the server with `Ctrl+C`.
2. Make a second copy of `C:\Users\user\websec-academy` as a rollback copy.
3. Extract this ZIP into a separate temporary folder first.
4. Do not replace your local `.env` file. This package intentionally contains no database URL, session secret, or private credentials.

## Step 2 — Install this current application snapshot

Copy the extracted project files into your project folder, but preserve your `.env` file and any local-only files. If prompted, replace the project files with the package versions.

In PowerShell:

```powershell
cd C:\Users\user\websec-academy
npm.cmd install
npm.cmd run check
npm.cmd test
```

If either check fails, stop and keep the output. Do not continue to the database migration.

## Step 3 — Registration check

Start the app:

```powershell
npm.cmd run dev
```

Verify:
- A valid student registration succeeds.
- A valid teacher registration succeeds if the registration UI offers that choice.
- Passwords shorter than 8 characters are rejected.
- An attempted public `admin` role is rejected.
- Duplicate email handling still works through the existing auth/database layer.

Stop the server after testing with `Ctrl+C`.

## Step 4 — Wait for the coordinated redesign files

The next implementation batch must update the application code as a coordinated set before the SQL migration is run. It must replace class-code/enrollment access with teacher-to-student assignment, remove module dependencies from lesson routes and UI, add admin-only management, enforce student visibility on the server, and preserve answer/grade history. Do not run the migration until that complete matching code batch and its tests are delivered.

## Step 5 — After the coordinated migration is delivered

Only then:
1. Confirm a fresh database backup exists and is restorable.
2. Review the migration against the live schema.
3. Run it once using the project's configured PostgreSQL connection.
4. Run `procedure/POST-MIGRATION-VERIFICATION.sql`.
5. Run the full automated and manual regression suite supplied with that implementation batch.

## Git checkpoint

After the current application snapshot passes its checks, review changes before committing:

```powershell
git status
git add .
git commit -m "Apply WebSec Academy application fixes"
```

Do not commit `.env`, database credentials, backups, or other secrets.
