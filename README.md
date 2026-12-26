# 2027 Bloom

React, TypeScript, Tailwind CSS and Vite. Icons by Lucide. Charts and the vision wheel are hand-drawn SVG/CSS.

## Run locally (Node 20+)

    npm install
    npm run dev        # development server
    npm run build      # type-check and build dist/index.html
    python3 publish.py # make dist/bloom.html, the hosted version
    python3 make_web.py # make docs/, the phone version (needs: pip install pillow)

Local runs save to IndexedDB in your browser. There is no sign-in in local mode.
Hosted on claude.ai, records are saved in a private per-user store and photos in the app's file storage.

## Layout

    src/store.ts     storage (both backends) and backup
    src/lib.ts       dates and all calculated figures
    src/ui.tsx       shared components and forms
    src/forms.ts     shared form fields
    src/seed.ts      starter categories and editable examples
    src/pages/       screens

## Not included

- Supabase / PostgreSQL. To add it, replace `persist()` and `init()` in `src/store.ts`,
  and add row-level security so each user can only read their own rows.
- Push notifications. Habit reminders appear only while the app is open.
- A test suite.

## Phone version (GitHub Pages)

Repository Settings > Pages > Deploy from a branch > `main`, folder `/docs`.
Open the address on your phone, then "Add to Home Screen" (iPhone, Safari) or "Install app" (Android, Chrome).
Records are saved on the phone only.

(c) 2026 N.Bobo. All rights reserved. See LICENSE.
