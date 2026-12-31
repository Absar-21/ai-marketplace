# AI Hub — Developer Documentation

> Complete handover documentation for a new developer taking over this project.
> Last updated: **31 December 2026**, based on GitHub `main` at commit `678bfc2`.
> Repository: **Absar-21/ai-marketplace**
> Live site: **https://ai-marketplace-orcin.vercel.app/**

---

## Table of contents

1. [What the project is](#1-what-the-project-is)
2. [Tech stack](#2-tech-stack)
3. [Quick start for a new developer](#3-quick-start-for-a-new-developer)
4. [Environment variables and secrets](#4-environment-variables-and-secrets)
5. [Project structure](#5-project-structure)
6. [Pages and routes](#6-pages-and-routes)
7. [How each feature works](#7-how-each-feature-works)
8. [Database (Supabase)](#8-database-supabase)
9. [Admin AI tool discovery](#9-admin-ai-tool-discovery)
10. [Deployment](#10-deployment)
11. [Current status: real, partial, placeholder](#11-current-status-real-partial-placeholder)
12. [Known issues and troubleshooting](#12-known-issues-and-troubleshooting)
13. [Project history](#13-project-history)
14. [Suggested next steps](#14-suggested-next-steps)
15. [Handover checklist](#15-handover-checklist)

---

## 1. What the project is

**AI Hub** is a web marketplace / directory for discovering AI tools.
Its tagline, used as the page title, is:

> "AI-Hub — Find the Right AI for What You Want to Do"

Visitors can:

- Browse published AI tools stored in Supabase (50 tools were live on 31 Dec 2026).
- Search by what they want to do (for example "make a logo" or "write an essay"),
  with intent-based ranking rather than plain keyword matching.
- Browse tools by category, with real tool counts per category.
- Open a detail page for each tool (direct links and page refresh work).
- Save tools to a personal list.
- Compare tools side by side.
- Create an account and log in.
- Submit a tool through a "List Your Tool" form (UI only for now — see §11).

An administrator can additionally:

- Open an **AI Tool Discovery** admin page (`/admin/ai-discovery`).
- Run an automated discovery job that finds established AI products on GitHub.
- Review discovered candidates and approve, reject, or mark them as duplicates.
- Approving a candidate publishes it into the main tools catalogue.

### The three systems you need access to

| System | What it holds | Notes |
|---|---|---|
| GitHub (`Absar-21/ai-marketplace`) | All source code | Pushing to `main` triggers a Vercel redeploy |
| Vercel | Hosting for the live site | Project serves `ai-marketplace-orcin.vercel.app` |
| Supabase | Database, Auth, Edge Functions | **GitHub pushes do NOT apply database migrations or deploy Edge Functions** — those are separate manual steps (§9, §10) |

---

## 2. Tech stack

| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript ~6, Vite 8 |
| Routing | React Router DOM 7 (client-side SPA routing) |
| Backend / database | Supabase (Postgres, Auth, Edge Functions) |
| Supabase client | `@supabase/supabase-js` 2 |
| Styling | Hand-written CSS (`src/App.css`, `src/index.css`, `src/styles/admin-discovery.css`) — no CSS framework |
| Linting | ESLint 10 with React Hooks and React Refresh plugins, typescript-eslint |
| Package manager | npm (`package-lock.json` is committed) |
| Hosting | Vercel; `vercel.json` provides the SPA fallback rewrite |
| Editor used by the owner | VS Code |

There are **no automated tests** in the repository yet.

---

## 3. Quick start for a new developer

```bash
# 1. Clone and install
git clone https://github.com/Absar-21/ai-marketplace.git
cd ai-marketplace
npm install

# 2. Create a .env file in the project root (see §4 — never commit it)

# 3. Run locally
npm run dev       # Vite dev server (usually http://localhost:5173)
npm run build     # type-check (tsc -b) and build for production
npm run lint      # ESLint
npm run preview   # preview the production build locally
```

Important expectations:

- Without valid Supabase environment variables the site shell loads but
  **no tools appear**, because every tool list is loaded from Supabase.
- Only tools with `status = 'published'` (exactly, lowercase) in the
  `ai_tools` table are shown anywhere on the public site.
- The admin page requires a Supabase user whose metadata marks them as
  admin (see §7.5) **and** a fresh login token after that metadata is set.

---

## 4. Environment variables and secrets

### Frontend (`.env` in project root, and in Vercel project settings)

```bash
VITE_SUPABASE_URL=<Supabase project URL>
VITE_SUPABASE_PUBLISHABLE_KEY=<Supabase publishable/anon key>
# VITE_SUPABASE_ANON_KEY is also accepted as a fallback name
```

`src/lib/supabase.ts` reads these, trims whitespace, strips a trailing
`/rest/v1` from the URL if present, and creates the Supabase client.
The publishable/anon key is safe to expose in the frontend because
Row Level Security controls what it can access.

### Edge Function (server-side only)

The `discover-ai-tools` Edge Function uses variables Supabase provides
automatically in the function environment:

```bash
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY   # SERVER ONLY — bypasses RLS.
                            # Never put it in frontend code, .env files
                            # shipped to the browser, GitHub, or chat.
```

---

## 5. Project structure

```text
ai-marketplace/
├── index.html                  # Page title, favicon, root element
├── package.json                # Scripts and dependencies
├── package-lock.json
├── vite.config.ts              # Vite + React plugin
├── eslint.config.js            # ESLint configuration
├── tsconfig*.json              # TypeScript configuration
├── vercel.json                 # SPA fallback: all routes -> /index.html
├── public/
│   └── favicon.svg
├── src/
│   ├── main.tsx                # App entry: Router + AuthProvider
│   ├── App.tsx                 # Route definitions, Header/Footer layout
│   ├── App.css                 # Main stylesheet (~2,500 lines)
│   ├── index.css               # Base styles
│   ├── types.ts                # Shared TypeScript types
│   ├── vite-env.d.ts           # Vite + env variable types
│   ├── components/
│   │   ├── Header.tsx          # Top nav, saved/compare counts, Admin link (admins only)
│   │   ├── Footer.tsx
│   │   ├── Hero.tsx            # Home hero + search box
│   │   ├── SupabaseTools.tsx   # Main searchable tool grid ("Explore AI Tools")
│   │   ├── RecommendedTools.tsx# Personalised recommendations (max 4)
│   │   ├── FeaturedTools.tsx   # Top 6 published tools by ai_score, from Supabase
│   │   ├── Categories.tsx      # "Popular Categories" — real counts, links to category pages
│   │   ├── ToolCard.tsx        # Card used across all tool lists
│   │   ├── ProtectedRoute.tsx  # Login-required route guard
│   │   └── AdminRoute.tsx      # Admin-only route guard
│   ├── context/
│   │   └── AuthContext.tsx     # Supabase auth state + saved-tools sync
│   ├── lib/
│   │   ├── supabase.ts         # Supabase client creation from env vars
│   │   ├── searchIntent.ts     # Intent detection + relevance scoring
│   │   ├── toolLogo.ts         # Logo URL resolution / fallbacks
│   │   └── discoveryUtils.ts   # Discovery helpers (not yet wired into UI)
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── CategoriesPage.tsx
│   │   ├── ToolDetails.tsx
│   │   ├── Compare.tsx
│   │   ├── MyTools.tsx
│   │   ├── ListYourTool.tsx
│   │   ├── Login.tsx
│   │   ├── Signup.tsx
│   │   └── admin/
│   │       └── AIDiscovery.tsx # Admin discovery review dashboard
│   └── styles/
│       └── admin-discovery.css
└── supabase/
    ├── functions/
    │   └── discover-ai-tools/
    │       └── index.ts        # Edge Function: automated tool discovery
    └── migrations/
        ├── 20261006_create_discovery_tables.sql
        ├── 20261006_create_discovery_tables_v2.sql
        ├── 20261006_insert_discovery_sources.sql
        ├── 20261007_fix_discovery_rls_policies.sql
        └── 20261231_fix_admin_candidates.sql   # Latest, idempotent — run this one
```

Notes:

- The repository also contains `.obsidian/` editor files and two empty
  files, `Untitled.md` and `Untitled 1.md`, which are not part of the app.
  The owner decided **not** to clean these up for now; a branch named
  `cleanup/remove-unused` exists and was left as-is.
- The `README.md` in the repo is still the default Vite template text.
  This document is the real project documentation.

---

## 6. Pages and routes

| Route | Page | Access | What it does |
|---|---|---|---|
| `/` | Home | Public | Hero search, Explore grid, Recommended, Featured, Popular Categories |
| `/categories` | CategoriesPage | Public | Browse by category with live counts; `?category=Name` selects a category |
| `/tools/:slug` | ToolDetails | Public | Tool details, features, save/compare actions, reviews section (demo data) |
| `/compare` | Compare | Public | Side-by-side comparison of picked tools |
| `/my-tools` | MyTools | Login required | Saved tools; remove one or clear all |
| `/list-your-tool` | ListYourTool | Public | Submission form (not yet connected to the database) |
| `/login` | Login | Public | Email/password login, supports redirect back after login |
| `/signup` | Signup | Public | Email/password account creation |
| `/admin/ai-discovery` | AIDiscovery | Admin only | Run discovery, review candidates, approve/reject/mark duplicate |

Routing notes:

- This is a single-page app. `vercel.json` rewrites every path to
  `/index.html`, which is what makes direct links and refresh on
  `/categories` or `/tools/cursor` work. **Do not delete `vercel.json`** —
  without it those URLs return Vercel 404 (this bug was fixed on 31 Dec 2026).
- The header shows an **Admin** link only when the logged-in user is an
  admin. Logged-out visitors who open `/admin/ai-discovery` are
  redirected to `/login`.

---

## 7. How each feature works

### 7.1 Browsing, categories, and featured/recommended tools

- Published tools are loaded from the Supabase `ai_tools` table with
  `.eq('status', 'published')`, ordered by `ai_score` descending.
- **Explore AI Tools** (`SupabaseTools.tsx`) is the full catalogue grid
  with category filter buttons derived from the data itself. The badge
  shows "Loading…" while fetching, then the real count.
- **Featured AI Tools** (`FeaturedTools.tsx`) loads the top 6 published
  tools by `ai_score` directly from Supabase, so its cards, scores, and
  View Details links always match the real catalogue. (It used to be a
  hardcoded list with fake IDs whose detail links were broken.)
- **Recommended AI Tools** (`RecommendedTools.tsx`) shows up to 4 tools
  based on browsing behaviour (§7.3), falling back to top-rated tools.
- **Popular Categories** (`Categories.tsx`) computes real counts from
  published tools and each card links to `/categories?category=<name>`.
  (It used to show invented counts and dead `#` links.)
- The Categories page lists the known categories plus **any extra
  category present in the data**, so a tool can never hide under an
  unlisted category. Category matching is exact, so keep category names
  consistent (for example `Image Generation`, not `Image`; `Chat`, not
  `Chatbot` — discovery now uses the site's names).
- `ToolCard.tsx` renders every tool object it receives and links to
  `/tools/<slug or id>`. If a card is "missing", the cause is almost
  always filtering before the card: unpublished status, category
  mismatch, search relevance of 0, or RLS hiding rows.
- Tool logos come from the stored `logo_url`, with a website-derived
  fallback handled by `src/lib/toolLogo.ts`.
- Tool queries currently have no pagination. Supabase/PostgREST returns
  at most 1,000 rows by default, so add pagination before the catalogue
  grows past that.

### 7.2 Search

- The home search understands **intent**: `src/lib/searchIntent.ts` maps
  phrases to categories such as Design, Image Generation, Video, Writing,
  Coding, Research, Audio, Music, Chat, Productivity, Resume, Translation,
  and Social Media, then scores each tool's relevance to the detected intent.
- Tools scoring 0 relevance are removed from search results, so a tool
  can be in the catalogue but not appear for a particular search phrase.
  Example verified live: searching "image" returned 8 tools
  (6 Image Generation tools plus Canva AI and Kling AI, whose
  descriptions mention images).

### 7.3 Recommendations and localStorage keys

Viewing a tool records the tool and its category in `localStorage`.
Keys used by the app:

| Key | Contents |
|---|---|
| `ai_marketplace_saved_tools` | Guest saved tool IDs |
| `ai_marketplace_compare_tools` | Tools picked for comparison (all users) |
| `ai_marketplace_viewed_tools` | Recently viewed tools |
| `ai_marketplace_interacted_categories` | Categories the user interacted with |

### 7.4 Saving tools ("My Tools") and comparing

- Logged-out users: saved tool IDs stay in `localStorage`.
- Logged-in users: saved tools are stored in the Supabase
  `user_saved_tools` table.
- On login, locally saved tools are migrated into Supabase and the
  local copy is cleared (`AuthContext.tsx`).
- The header shows live saved/compare counts.
- Comparison selections stay in `localStorage` for everyone; the
  Compare page loads those tools from Supabase and shows them side by side.

### 7.5 Authentication and admin access

- Supabase Auth with email and password (`signInWithPassword`, `signUp`).
- `AuthContext` exposes user, session, loading state,
  sign-in/sign-up/sign-out, and the saved-tools count.
- `ProtectedRoute` redirects logged-out visitors to `/login`.
- A user is an **admin** if any of these is true (checked consistently in
  `AdminRoute.tsx`, `Header.tsx`, the RLS policies, and the Edge Function):
  - `user_metadata.role === 'admin'`, or
  - `app_metadata.role === 'admin'`, or
  - `user_metadata.is_admin === true`, or
  - `app_metadata.is_admin === true`.
- To make someone admin, set that metadata on their user in the Supabase
  dashboard (Authentication → Users), then have them **sign out and sign
  in again** so their login token (JWT) contains the admin claim. RLS
  policies read the role from the JWT, so an old token will still be
  treated as non-admin and admin tables will look empty.

---

## 8. Database (Supabase)

| Table | Purpose | Defined in repo migrations? |
|---|---|---|
| `ai_tools` | Published catalogue: name, slug, description, category, pricing, `ai_score`, logo/website URLs, features, status | No — created outside the migrations in this repo |
| `user_saved_tools` | Which tools each logged-in user saved | No — created outside the migrations in this repo |
| `ai_tool_candidates` | Discovered tools awaiting review: source, source_url, source_id, domain, popularity_evidence, status (`pending`/`approved`/`rejected`/`duplicate`), rejection_reason, discovered_at, approved_at, approved_by | Yes |
| `ai_discovery_runs` | Discovery run history: started_at, finished_at, source, items_found/new/duplicate/rejected/pending, status (`running`/`completed`/`failed`), error_message | Yes |
| `ai_discovery_sources` | Discovery sources: source_type (`github`/`huggingface`/`rss`), name, config (JSONB), enabled, last_run_at | Yes |

Database functions:

- `normalize_domain(url)` — normalises a URL to its domain for duplicate checks.
- `check_duplicate_tool(name, domain)` — returns whether a candidate
  duplicates an existing tool or candidate. Its `existing_id` return
  column is **TEXT** (the original UUID version broke if `ai_tools.id`
  was not a UUID; changing it requires dropping the old function first,
  which the latest migration does).

Row Level Security:

- RLS is enabled on the three discovery tables. Only admins (role read
  from the JWT, §7.5) can read/write them. The original policies queried
  `auth.users` directly and could fail with permission errors; the
  current policies use `auth.jwt()` instead.
- The latest migration also adds an "Admins can insert tools" policy on
  `ai_tools` so approving a candidate can publish it. Public read of
  published tools is untouched.
- If RLS hides rows, queries return **empty results with no error**.
  "No pending candidates" + "No discovery runs yet" therefore means
  either discovery never ran, or the policies/grants are not applied,
  or the login token has no admin claim.

Shared TypeScript types live in `src/types.ts`: `AIToolData`,
`ToolCandidate`, `DiscoveryRun`, `DiscoverySource`
(and an unused `SavedTool` interface).

### Applying database changes

Migrations in `supabase/migrations/` do **not** apply themselves.
Either run them in the Supabase dashboard SQL Editor, or use the
Supabase CLI (`supabase db push`) with the project linked.
The current one to run is:

```text
supabase/migrations/20261231_fix_admin_candidates.sql
```

It is idempotent (safe to run multiple times, deletes no data): it
creates the discovery tables if missing, grants access, replaces the
RLS policies, recreates the helper functions, and seeds the GitHub
discovery source if absent.

---

## 9. Admin AI tool discovery

This is the largest subsystem. **Pending candidates only exist after a
discovery run** — nothing populates them automatically.

### Flow

1. An admin opens `/admin/ai-discovery` and clicks **Run Discovery**.
2. The frontend invokes the Supabase Edge Function `discover-ai-tools`
   (`supabase.functions.invoke`), which automatically attaches the
   admin's auth token.
3. The function verifies the caller is an admin (§7.5), creates a row in
   `ai_discovery_runs` with status `running`, and reads enabled sources
   from `ai_discovery_sources`. If none are configured, it falls back to
   a default GitHub source.
4. For GitHub, it searches repositories across AI categories
   (assistant, productivity, image generation, code assistant, writing,
   video), sorted by stars, 20 results per query. The same repository
   matching several queries is processed only once.
5. A repository becomes a candidate only if it looks like an established
   product: at least **5,000 stars**, a homepage, a real description,
   updated within the last year, and product-like wording.
6. Candidates are categorised automatically using the site's category
   names (`Image Generation`, `Chat`, `Video`, `Coding`, `Writing`,
   `Audio`, `Research`, `Productivity`, or `Other`), checked for
   duplicates via `check_duplicate_tool` (with a fallback name check if
   the RPC fails), and inserted into `ai_tool_candidates` as `pending`.
7. The run row is updated to `completed` (or `failed` with an error
   message) with counts: found, new, duplicate, rejected, pending.
   The admin page shows these counts, per-status candidate counts on
   the filter tabs, and clear error messages if loading fails.
8. In the dashboard, **Approve** inserts the tool into `ai_tools` with
   `status = 'published'` and a slug generated from its name, then marks
   the candidate `approved`. **Reject** stores an optional reason.
   Candidates can also be marked `duplicate`.
9. Hugging Face and RSS exist as source types and seeded sources, but
   their implementations currently return no candidates — placeholders.

### Deploying the Edge Function (required, manual)

Pushing code to GitHub does **not** deploy the Edge Function.
From the project folder in a terminal (for example VS Code's terminal):

```powershell
supabase functions deploy discover-ai-tools
```

- Type the command only — do not prefix it with the word "run"
  (PowerShell will error: *"The term 'run' is not recognized…"*).
- If `supabase` itself is not recognized, the CLI is not installed;
  use `npx supabase functions deploy discover-ai-tools` instead.
- If prompted, log in (`supabase login`) and link the project
  (`supabase link --project-ref <your-project-ref>`) first.
- Pull the latest code from GitHub before deploying, so you deploy the
  current function version.

### Making pending candidates appear (checklist)

1. Run `supabase/migrations/20261231_fix_admin_candidates.sql` in the
   Supabase SQL Editor.
2. Deploy the Edge Function (above).
3. Sign out and sign in again on the site (fresh admin JWT).
4. Admin → **Run Discovery**, wait for the "Discovery completed" alert.
5. Review the Pending tab and approve/reject candidates.

---

## 10. Deployment

- **Frontend:** Vercel. Pushing to GitHub `main` triggers a redeploy of
  https://ai-marketplace-orcin.vercel.app/ (takes a couple of minutes;
  hard-refresh if you still see the old version).
- `vercel.json` must stay in the repo root — it provides the SPA
  fallback rewrite (§6).
- Frontend env vars (§4) must be set in the Vercel project settings as
  well as in local `.env`.
- **Database migrations and Edge Functions are deployed separately**
  (§8, §9). A GitHub push alone changes neither.
- Open draft PR #1, "Setup Vercel Web Analytics integration" (by the
  Vercel bot), adds `@vercel/analytics` and an `<Analytics />`
  component. It has not been merged.

---

## 11. Current status: real, partial, placeholder

**Working against Supabase (verified live 31 Dec 2026 where noted):**

- Tool catalogue browsing — 50 published tools in Explore, category
  counts summing to 50, search and in-app View Details verified
- Direct links and refresh on `/categories` and `/tools/<slug>`
- Category browsing with real counts and working category cards
- Featured tools from the database (top 6 by `ai_score`)
- Intent-based search and relevance ranking
- Recommendations from browsing behaviour
- Email/password signup, login, logout, protected routes
- Saved tools (local for guests, synced for users, migrated on login)
- Tool comparison
- Admin discovery code: GitHub source, duplicate checks, candidate
  review, approve-to-publish, reject, run history, status counts
  (requires the §9 checklist to be completed in Supabase)

**Partial / placeholder:**

- **List Your Tool** form validates and shows success after a simulated
  delay, but saves nothing yet.
- **Reviews** on tool detail pages are mock/demo data (the same canned
  reviews on every tool); submitting a review stores nothing. Cards
  show "No ratings yet".
- Tool detail "Key Features" text is generic boilerplate.
- **Hugging Face and RSS discovery** return no candidates yet.
- `src/lib/discoveryUtils.ts` helpers are not imported by the UI
  (the Edge Function has its own copies).
- Categories **Translation** and **Data Analysis** exist on the
  Categories page with 0 tools.
- No automated tests. No migrations in the repo for `ai_tools` and
  `user_saved_tools`, so the database cannot yet be fully recreated
  from the repo alone.
- Repo `README.md` is still the Vite template.

---

## 12. Known issues and troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| No tools on the site at all | Missing/wrong Supabase env vars, or no `published` tools, or RLS hiding rows | Check `.env` / Vercel env vars; check `ai_tools.status` values; check RLS select policy |
| A specific tool card is missing | Status not exactly `published`, category name mismatch, or search relevance 0 | Fix the row's status/category in Supabase; remember Featured shows top 6 and Recommended max 4 by design |
| `/categories` or `/tools/...` gives Vercel 404 on refresh/direct link | `vercel.json` SPA fallback missing | Restore `vercel.json` with the `/(.*)` → `/index.html` rewrite |
| Admin page: "No pending candidates" + "No discovery runs yet" | Discovery never ran, Edge Function not deployed, migration not applied, or stale login token without admin claim | Follow the §9 checklist in order |
| SQL error `42P13: cannot change return type of existing function` | Old `check_duplicate_tool` exists with UUID return type | Run the latest migration — it drops the old function first |
| PowerShell: "The term 'run' is not recognized…" | Typed the word "run" before the command | Type only `supabase functions deploy discover-ai-tools` |
| PowerShell: "'supabase' is not recognized…" | Supabase CLI not installed | Use `npx supabase functions deploy discover-ai-tools` |
| Admin link not visible after login | User metadata has no admin role, or token is stale | Set admin metadata in Supabase (§7.5), sign out/in |
| Approving a candidate fails | No insert policy on `ai_tools` for admins | Run the latest migration (adds "Admins can insert tools") |
| Site shows old version after a push | Vercel still deploying / browser cache | Wait ~2 minutes, hard-refresh |

Useful SQL checks in the Supabase SQL Editor:

```sql
SELECT status, count(*) FROM ai_tool_candidates GROUP BY status;
SELECT * FROM ai_discovery_runs ORDER BY started_at DESC LIMIT 5;
SELECT name, status, category, ai_score, slug FROM ai_tools ORDER BY ai_score DESC;
```

---

## 13. Project history

| Date | Commit | What happened |
|---|---|---|
| 24 Sep 2026 | `6b5b09d` | Initial project setup |
| 24 Sep 2026 | `38a7cfb` | Save latest project progress |
| 25 Sep 2026 | `492f163` | Update AI-Hub UI and branding |
| 1 Oct 2026 | `8c495fc` | Update AI Hub UI |
| 5 Oct 2026 | `f630320` | Update AI Hub UI and logos |
| 31 Dec 2026 | `b0aec35` | Admin AI discovery system added (admin page, route guard, Edge Function, migrations) |
| 31 Dec 2026 | `498dd70` | Tool-card fixes: SPA fallback (`vercel.json`), Featured from database, real Popular Categories counts/links, extra categories shown, discovery category names aligned, loading badge/grammar |
| 31 Dec 2026 | `65a96b5` | Admin candidates fixes: consistent admin check, status counts, clearer errors, discovery dedupe/stats, idempotent RLS migration |
| 31 Dec 2026 | `678bfc2` | Migration drops old `check_duplicate_tool` before recreating it with TEXT `existing_id` |

A branch named `cleanup/remove-unused` exists on GitHub and was
deliberately left as-is by the owner; do not apply that cleanup without
the owner's explicit instruction.

---

## 14. Suggested next steps

1. Complete the §9 checklist so pending candidates actually appear,
   then approve the first batch.
2. Connect **List Your Tool** to Supabase (for example, insert into
   `ai_tool_candidates` as a pending manual submission) so submissions
   reach the admin review queue.
3. Implement real **reviews** with a `tool_reviews` table and moderation.
4. Implement **Hugging Face / RSS** discovery, or remove the placeholder
   sources until they are ready.
5. Add migrations for `ai_tools` and `user_saved_tools` so the whole
   database can be recreated from the repo.
6. Add pagination to tool queries before the catalogue exceeds
   Supabase's 1,000-row default response limit.
7. Replace the template `README.md` with real documentation
   (this file can be the starting point; commit it as `PROJECT.md`
   or `README.md` if the owner agrees).
8. Decide on the Vercel Analytics draft PR.
9. Add basic tests for search intent, discovery filtering, and auth flows.

---

## 15. Handover checklist

A new developer needs:

- [ ] GitHub access to `Absar-21/ai-marketplace`
- [ ] Vercel project access (hosting + frontend env vars)
- [ ] Supabase project access (database, Auth users, Edge Functions, SQL Editor)
- [ ] Local `.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`
- [ ] An admin Supabase user (metadata per §7.5) for `/admin/ai-discovery`
- [ ] Supabase CLI installed or `npx supabase` available, project linked
- [ ] Confirmation of whether the §9 checklist (SQL migration +
      Edge Function deploy + first discovery run) has been completed
- [ ] This document, kept up to date as the project changes

Never share or commit: the Supabase **service-role key**, database
passwords, or personal login passwords. The frontend publishable/anon
key is the only Supabase key that belongs in frontend configuration.

---

*Document created 31 December 2026 from the GitHub repository at commit
`678bfc2` and live-site verification of the public pages. Admin-only
behaviour is documented from the code; completing the §9 checklist in
Supabase is still required for pending candidates to appear.*
