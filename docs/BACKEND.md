# Backend handover

Today everything runs in the browser. This is what needs a server.

## Where each screen plugs in

| Screen | File | Today | Needed |
| --- | --- | --- | --- |
| Enquiry form | `src/components/EnquiryForm.tsx` | checks fields, sends nothing | save the enquiry, email the team |
| Job application | `src/components/Careers.tsx` (`JobPanel`) | saves name and file name in the browser | upload and store the resume, create the application |
| Sign in, register, reset | `src/components/Auth.tsx` | checks fields only | real accounts, Google and Apple sign in, reset emails |
| Profile form | `src/components/Profile.tsx`, questions in `src/lib/profile-fields.ts` | checks fields, keeps nothing | save candidate profile or employer requirement; store resume and cover letter |
| Account area | `src/components/Account.tsx` | sample person; settings do nothing | the signed in user, saved jobs, notifications, alert settings, password change, account deletion |
| Candidate portal | `src/components/Portal.tsx` | any sample person can be picked | show only the signed in candidate |
| Recruiter workspace | `src/components/Admin.tsx` | open to everyone | recruiters only |
| Job lists | `IndustryJobs.tsx`, `Careers.tsx` | sample roles | roles from the database |

The new password screen (`/reset-password/`) is built; the server has to check the emailed link's token before saving.
The layout around the four sign in screens is `src/components/Journey.tsx`.

## Data

The types in `src/lib/store.ts` are a starting point: `Job`, `Person` (an application), `Message`.
Stages: Applied, Screening, Interview, Selected, Onboarding.

Pages read data with `useStore()` and change it through `actions`. Replacing those two with calls
to your API keeps most components as they are, but they will also need loading and error states.

## Endpoints

Add them in `src/app/api/<name>/route.ts`; `api/health` is an example. A suggested set:

- `POST /api/enquiries/`
- `GET /api/jobs/`, `POST /api/jobs/`, `PATCH /api/jobs/[id]/` (writes: recruiters)
- `POST /api/applications/`, `PATCH /api/applications/[id]/` (stage and interview: recruiters)
- `GET /api/me/` (the signed in candidate's applications and messages)

## Rules that must not be skipped

- Check who is signed in, and their role, on the server for every request. Hiding a button is not enough.
- Validate everything again on the server.
- Never store passwords in plain text; prefer an established auth library or service.
- Resumes are personal data: private storage, type and size checks, and a retention period.
- Rate limit sign in, reset and the public forms.
- Secrets go in environment variables (see `.env.example`), never in the repository.
