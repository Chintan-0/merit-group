# Merit Group Inc. website

Next.js (App Router), React, TypeScript and Tailwind CSS. Live at https://merit-group.vercel.app

## Run it

Needs Node.js 20.9 or newer.

    git clone https://github.com/Chintan-0/merit-group.git
    cd merit-group
    npm ci
    npm run dev        # http://localhost:3000

Before you push: `npm run build` must finish without errors.

## Work on it

1. Make a branch from `main`.
2. Open a pull request. Vercel builds a preview address for it.
3. Merge when it is reviewed. **`main` is the live site.**

## Where things are

| Path | What it holds |
| --- | --- |
| `src/app/` | one folder per page; `api/` for server endpoints |
| `src/components/` | header, menu, footer, careers, portal, recruiter workspace, forms, sign in screens |
| `src/lib/store.ts` | the demo data, kept in the browser. The backend replaces this |
| `src/styles/` | the approved design's stylesheets; Tailwind is available for new parts |
| `public/assets/` | photos and logo files |
| `docs/BACKEND.md` | what the backend has to do, and where it plugs in |
| `docs/HANDOVER.md` | setting up on another computer, current state, what is still open |

## Not real yet

Forms send nothing, sign in does not sign anyone in, and the candidate portal and recruiter
workspace are demos that anyone can open.

## Before launch

- Replace the contact placeholders (`[company email]`, `[phone number]`, `[office address]`).
- Build the backend (`docs/BACKEND.md`), or hide the parts that need it.
- Have the legal pages reviewed.
- Set the real domain in `src/lib/site.ts`, then allow search engines (`src/app/layout.tsx`, `vercel.json`).
