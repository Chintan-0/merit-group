# Merit Group Inc. website

Next.js, React, TypeScript and Tailwind CSS.

    npm install
    npm run dev      # http://localhost:3000
    npm run build    # static files in out/

- `src/app/` one folder per page
- `src/components/` header, menu, footer, careers, portal, recruiter workspace, forms
- `src/lib/store.ts` demo data kept in the browser; a real backend replaces this file
- `src/styles/` the approved design's stylesheets. Tailwind is available for new components.
- `public/assets/` photos and logo files

Pushing to `main` deploys to Vercel.

## Before launch

- Replace the contact placeholders (`[company email]`, `[phone number]`, `[office address]`).
- Connect the forms; they send nothing yet.
- Build a real backend for the portal and recruiter workspace, or hide them.
- Have the legal pages reviewed.
- Set the real domain in `src/lib/site.ts`, then allow search engines (`src/app/layout.tsx`, `vercel.json`).
