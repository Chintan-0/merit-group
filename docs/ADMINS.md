# Admin screens

Each admin lives in its own folder, so one can be removed without touching another.

| Admin | Page | Frontend | Backend |
| --- | --- | --- | --- |
| Demo workspace (sample data) | `/admin-demo/` | `src/components/Admin.tsx` | none |
| Admin 1 | `/admin-1/` | `src/app/admin-1/`, `src/admins/admin-1/` | `backend/src/admins/admin-1.ts` |
| Admin 2 (design preview, sample data) | `/admin-2/` | `src/app/admin-2/`, `src/admins/admin-2/` | none yet |
| Admin 3, hiring board (concept, sample data) | `/admin-3/` | `src/app/admin-3/`, `src/admins/admin-3/` | none |
| Admin 4, focus desk (concept, sample data) | `/admin-4/` | `src/app/admin-4/`, `src/admins/admin-4/` | none |
| Admin 5, Merit Flow (staff workspace) | `/admin/` (`/admin-5/` redirects) | `src/app/admin/`, `src/admins/admin-5/` | `/api/admin-5/`, `admin` schema |

Rules for a new admin: its own folders and `/api/admin-N/` routes, no imports from another admin,
and any tables only it needs in their own database schema. Do not rename or drop the shared tables.

To remove Admin 2, 3, 4 or 5: delete its two folders. Admin 2, 3 and 4 have no backend or database parts.

To remove Admin 1: delete its three paths above, its line in `backend/src/create-app.ts`, its test in
`backend/test/api.test.ts` and its path in `src/lib/loader-script.ts`. It has no database tables.

The switcher at the bottom of each `/admin-*` page is `src/components/AdminSwitcher.tsx`. When an
admin is removed, delete its line there. When one design is chosen, delete the switcher.

Admin 1's job list is off unless the API has `ADMIN1_OPEN=1`, because it has no sign-in.

## Admin 5 sign-in

Sign-in turns on only when the website has `BACKEND_URL`, `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Without them Admin 5 stays an open preview on demo data.

To turn it on:

1. Apply the database migrations (`npm run db:migrate` in `backend/`), after a backup.
2. In Supabase: turn off public sign-ups, set the Site URL, and add `<site>/admin/` to the redirect URLs.
3. Create your own user under Authentication > Users, then run `npm run staff:add -- <email> "<name>"` in `backend/`.
4. Set `SITE_URL` on the API and the two `NEXT_PUBLIC_` values on the website, then redeploy both.

Signed in, Overview, Applications, Candidates, Jobs, Pipeline, Inquiries, Team and Settings use real records.
Interviews and Offers are not connected yet. Apply the migrations before deploying this backend code: a
website application cannot be saved without them.

Tests that need a database run with `TEST_DATABASE_URL` set to a local one.
