# Admin screens

Each admin lives in its own folder, so one can be removed without touching another.

| Admin | Page | Frontend | Backend |
| --- | --- | --- | --- |
| Demo workspace (sample data) | `/admin/` | `src/components/Admin.tsx` | none |
| Admin 1 | `/admin-1/` | `src/app/admin-1/`, `src/admins/admin-1/` | `backend/src/admins/admin-1.ts` |
| Admin 2 (design preview, sample data) | `/admin-2/` | `src/app/admin-2/`, `src/admins/admin-2/` | none yet |
| Admin 3, hiring board (concept, sample data) | `/admin-3/` | `src/app/admin-3/`, `src/admins/admin-3/` | none |
| Admin 4, focus desk (concept, sample data) | `/admin-4/` | `src/app/admin-4/`, `src/admins/admin-4/` | none |
| Admin 5, Merit Flow (UI design, demo data) | `/admin-5/` | `src/app/admin-5/`, `src/admins/admin-5/` | none |

Rules for a new admin: its own folders and `/api/admin-N/` routes, no imports from another admin,
and any tables only it needs in their own database schema. Do not rename or drop the shared tables.

To remove Admin 2, 3, 4 or 5: delete its two folders. They have no backend or database parts yet.

To remove Admin 1: delete its three paths above, its line in `backend/src/create-app.ts`, its test in
`backend/test/api.test.ts` and its path in `src/lib/loader-script.ts`. It has no database tables.

The switcher at the bottom of each `/admin-*` page is `src/components/AdminSwitcher.tsx`. When an
admin is removed, delete its line there. When one design is chosen, delete the switcher.

Admin 1's job list is off unless the API has `ADMIN1_OPEN=1`, because it has no sign-in.
