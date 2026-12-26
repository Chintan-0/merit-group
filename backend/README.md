# Merit Group API

Express and TypeScript backend for the Next.js website. Prisma 6 manages PostgreSQL, including Supabase Postgres. Supabase Storage holds resumes.

## Setup

From `backend`, using Node.js 22 or later

1. Run `npm ci`.
2. Copy `.env.example` to `.env`.
3. Set `DATABASE_URL` to the Supabase database connection string and `DIRECT_URL` to the direct connection string for migrations. For local development, `docker compose up -d` starts PostgreSQL using the example values.
4. Set the Supabase project URL, backend service role key and resume bucket name in `.env`. Create the bucket in the Supabase project.
5. Run `npm run build`, `npm run db:migrate` and then `npm run dev`.

The API listens on port 4000 by default. Run `npm run build` to generate Prisma Client and compile TypeScript. Run `npm start` to start the compiled API.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check database connectivity |
| GET | `/api/jobs` | List open jobs |
| GET | `/api/jobs/:id` | Get an open job |
| POST | `/api/jobs/:id/applications` | Submit application and resume |
| POST | `/api/resumes` | Submit a general resume |
| POST | `/api/inquiries` | Save an employer inquiry |

Jobs accept `q`, `industry`, `location`, `type`, `mode`, `level`, `limit` and `offset`. The response uses the job field names in the Next.js demo store.

Applications and general resumes use multipart form data with `name`, `email`, `consent=true` and `resume` (PDF, DOC or DOCX, up to 5 MB). Optional fields include `phone`, `location`, `targetRole`, `skills` (comma separated), `experience`, `linkedinUrl` and `workAuthorization`.

Inquiries use JSON with `name`, `company`, `email`, `industry`, `service` and `message`. Optional fields include `phone`, `role`, `employmentType`, `experience`, `location` and `source`.

Import draft jobs with `npm run jobs:import -- examples/jobs.json`. Publish only verified vacancies.

## Verification and remaining work

Run `npm test` for API tests with simulated dependencies. Live database migrations and storage uploads require configured services.

The Next.js app still uses its demo store. Connect the forms and careers pages to this API in a subsequent step. Recruiter management, candidate tracking, interviews, offers and notifications remain to be implemented. Consent is recorded as `draft-v1` until approved wording is available.
