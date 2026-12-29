# Admin screens

Each admin lives in its own folder, so one can be removed without touching another.

| Admin | Page | Frontend | Backend |
| --- | --- | --- | --- |
| Merit Flow (staff workspace) | `/admin/` (`/admin-5/` redirects) | `src/app/admin/`, `src/admins/admin-5/` | `/api/admin-5/`, `admin` schema |

The older designs (the demo workspace and Admin 1 to 4) are no longer on the live site. They are in
the `website-ref` repository under `old-admins/`.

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
