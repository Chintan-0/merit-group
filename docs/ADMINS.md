# Admin screens

Each admin lives in its own folder, so one can be removed without touching another.

| Admin | Page | Frontend | Backend |
| --- | --- | --- | --- |
| Demo workspace (sample data) | `/admin/` | `src/components/Admin.tsx` | none |
| Admin 1 | `/admin-1/` | `src/app/admin-1/`, `src/admins/admin-1/` | `backend/src/admins/admin-1.ts` |

Rules for a new admin: its own folders and `/api/admin-N/` routes, no imports from another admin,
and any tables only it needs in their own database schema. Do not rename or drop the shared tables.

To remove Admin 1: delete its three paths above, its line in `backend/src/create-app.ts`, its test in
`backend/test/api.test.ts` and its path in `src/lib/loader-script.ts`. It has no database tables.
