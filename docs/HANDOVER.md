# Handover: continuing on another computer

Written 25 December 2026. For the owner, and for Claude on the new computer.

## 1. Set up

Install Git, Node.js 20.9 or newer (the old computer used 22.12), and the GitHub CLI. Then:

```powershell
git clone https://github.com/Chintan-0/merit-group.git Merit
cd Merit
git clone https://github.com/Chintan-0/website-ref.git local-only
npm ci
npm run dev
```

The site opens at http://localhost:3000. To push, sign in with `gh auth login` using an account
with write access to both repositories, and set your Git name and email.

### What Git does not carry

| Item | What to do |
| --- | --- |
| `local-only/history-backup.bundle` (about 63 MB, the Git history from before it was erased) | Copy it by hand if you want to keep it |
| Claude skill `design-taste-frontend` (optional, used for design work) | `npx skills add Leonxlnx/taste-skill` |
| Earlier Claude chats | They stay on the old computer. This file replaces them |
| `AGENTS.md`, `node_modules/`, `.next/`, `.vercel/` | Nothing: recreated when needed |

No secrets or `.env` files are needed today.

## 2. The project

A website for **Merit Group Inc.**, a staffing company covering Information Technology, Non-IT &
Professional Services, Agriculture & Agritech, and Biomedical & Life Sciences. US audience.

It is a **front end only review build**: forms send nothing, sign in does nothing, jobs and people
are samples, contact details are placeholders, and search engines are blocked.

| What | Where |
| --- | --- |
| Live site | https://merit-group.vercel.app |
| Code (`main` = live) | https://github.com/Chintan-0/merit-group (public) |
| Design options and extras | https://github.com/Chintan-0/website-ref (public), cloned as `local-only/` |
| Hosting | Vercel, deploys by itself on every push to `main` |
| Client's brief | `local-only/Merit_Group_Inc_Master_Plan.pdf` |
| Code map and launch checklist | [README.md](../README.md) |
| Backend work | [BACKEND.md](BACKEND.md) |

Stack: Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind 4 (styling is mostly
hand-written CSS in `src/styles/`).

## 3. Current state

- **Home page order:** title section with job search, Employers / Candidates cards, industry
  panels, About, Services, Why choose us, Featured jobs, journey, call to action, contact form.
- **Featured jobs:** spotlight layout (option B) on royal blue. The other layouts and colours are
  in `local-only/featured-options/`.
- **Header:** the M symbol only. The recruiter workspace is linked from the phone menu and the
  home page journey section, not the desktop header.
- **Job seeker profile:** one screen (name, email, phone, optional city, state and LinkedIn,
  resume, consent). Employers have three steps.
- **Tagline:** the site says "Excellence across industries" (as in the logo). The brief says
  "Experience Across All Industries".
- The brief's content has been added across the pages.
- A backend is in `backend/` (see its README). The site uses it only when `BACKEND_URL` is set;
  unset, it runs as the demo. It is not hosted or tested against a real database yet.

## 4. How the owner likes to work

- For a design change, offer a few options first, on a local page that can be clicked through,
  then build the chosen one.
- Professional, US corporate look. Sections should differ in colour; plain white next to white
  reads as dull.
- Title sections: not crowded with text, but keep their height.
- Use the real logo files as they are.
- Check desktop and phone widths: no overlapping, no sideways scroll, menus must fit.
- "Put it live" means commit, push to `main`, and confirm the live page.
- The live site and main repository stay clean. Old designs and options go in `local-only/`
  (the `website-ref` repository).
- Keep answers short and in plain words.

## 5. Working notes

- Before pushing, `npm run build` must finish without errors.
- Elements with the `rv` class fade in through an observer that runs once when the page loads.
  Do not put `rv` on content that appears later, such as job cards from `useStore()`.
- Pages use `trailingSlash: true`.
- Full page screenshots can show faded sections and unloaded lazy images. Scroll to the section
  before judging it.
- Nothing has been tested on a real iPhone.

## 6. Still open

Needed from the client:

- Company email, phone, office address and domain (placeholders today).
- Team names, roles and photos (`src/components/Team.tsx`).
- Which tagline: "Excellence" or "Experience".
- Approval of the Insights and Cookie Policy text (drafted, not from the brief), and a legal
  review of the legal pages.

Still to build: the backend ([BACKEND.md](BACKEND.md)). The launch checklist is in
[README.md](../README.md).

## 7. First message for Claude on the new computer

> Read CLAUDE.md and docs/HANDOVER.md, check that the site builds, and tell me where we are.
