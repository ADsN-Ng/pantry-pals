# Pantry Pals

A shared grocery list I built so my friends and I can edit the same list live while someone is already in the shop.

**Live demo:** [pantry-pals-nine.vercel.app](https://pantry-pals-nine.vercel.app)

It works as a phone-friendly PWA, sorts items into supermarket sections for you, keeps working offline in the shop, and shows who added or bought each thing. You can try it with zero setup in demo mode, then plug in Supabase when you want real accounts and sync across devices.

<p>
  <img src="docs/screenshots/list-light.png" alt="A shared list grouped by category with a progress bar and usuals" width="260" />
  <img src="docs/screenshots/list-dark.png" alt="The same list in dark mode" width="260" />
  <img src="docs/screenshots/activity-light.png" alt="Activity feed showing who added and ticked items" width="260" />
</p>

## Features

**Shopping together**

- Shared lists with invite links and live updates for everyone on the list
- Activity feed showing who added, ticked or removed what, newest first
- See who added each item and who bought it

**Fast to use in the shop**

- Auto-categorise: type "frozen peas" or "Tim Tams" and the category is picked for you (common Australian grocery terms, plurals and quantities handled). You can still change it.
- Items grouped by supermarket section with emoji headers
- Swipe right to tick, swipe left to remove, with an Undo toast for both
- Your usuals: one-tap chips to re-add things you buy often
- Progress bar (x of y ticked) and a Clear ticked button
- Quantity stepper that keeps units, so "3 tins" becomes "4 tins"

**Works anywhere**

- Offline mode: changes made without signal are saved on the device, shown straight away, and synced in order when you reconnect, with an online/offline indicator
- Installable PWA with a sticky add bar and big tap targets
- Dark mode that follows your system setting
- Accessible: labelled controls, visible focus rings, a keyboard path for every gesture, and reduced motion respected

**Backends**

- Demo mode that stores data in your browser (no backend needed)
- Optional Supabase backend with magic link auth, Postgres, row-level security and Realtime

## Stack

- Vite + React + TypeScript
- Tailwind CSS
- Supabase JS (auth, Postgres, Realtime) or localStorage demo backend
- Vitest + React Testing Library
- ESLint + Prettier
- GitHub Actions CI
- PWA via `vite-plugin-pwa`

## Run in demo mode

```bash
npm install
npm run dev
```

Open the URL Vite prints. No `.env` file needed. Data stays in `localStorage` and syncs across tabs on the same browser.

Useful scripts:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Set up Supabase (optional)

1. Create a free project at [supabase.com](https://supabase.com).
2. In the SQL editor, paste and run `supabase/migrations/0001_init.sql`, then `supabase/migrations/0002_activity.sql` (the activity feed).
3. Enable Email auth under Authentication > Providers (magic link).
4. Copy Project URL and anon public key from Project Settings > API.
5. Create a `.env` file:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

6. Restart `npm run dev`. The app switches to Supabase automatically when both values are set.

Add your production URL to Supabase Auth > URL configuration so magic links redirect correctly.

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import the project in Vercel.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel env vars (or leave them empty for demo mode).
4. Deploy. The included `vercel.json` rewrites routes to `index.html` for the SPA.

## How offline sync works

The Supabase store is wrapped in `src/data/offlineStore.ts`. Reads are cached on the device. When you're offline, or a request fails with a network error, item changes go into a queue saved in `localStorage` and are applied on top of the cached list so the UI updates straight away. When the browser comes back online the queue replays in order. Items created offline get a temporary id, and later edits to them are pointed at the real id once the server creates the item. If the server rejects a change (for example, you were removed from the list), that change is dropped so it can't block the rest.

## Roadmap

- Receipt cost splitting after a shop
- Push notifications when a friend adds something
- Aisle order per store

## License

MIT. Copyright (c) 2026 Adison Ng.
