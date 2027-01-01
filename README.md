# 🤖 AI Hub — Find the Right AI Tool

**Live site: https://ai-marketplace-orcin.vercel.app/**

AI Hub is a marketplace/directory of **100 famous and useful AI tools** — chat assistants, coding copilots, image and video generators, writing tools, audio/music tools, productivity apps, and more. Search by what you want to do (for example *"make a logo"* or *"write code"*), compare tools side by side, and see real pricing, specifications, and reviews from the web before you choose.

## ✨ Features

- **100 published AI tools** across 13 categories (Chat, Coding, Image Generation, Video, Audio, Music, Writing, Productivity, Design, Presentations, Research, Translation, Data Analysis)
- **Task-based search** with intent detection — describe the job, get relevant tools ranked by AI Score
- **Real pricing & plans** on every tool page (free tiers, paid plan names and prices)
- **Specifications** — best for, platform, model/tech, free-plan limits
- **Reviews from the web** — summarised from sources like G2, TechRadar, Tom's Guide and Product Hunt, with links to the originals
- **Compare up to 3 tools** side by side
- **Save tools** to your personal list (guest local storage, synced to your account when logged in)
- **Admin AI Discovery** — an admin-only system that discovers new AI tools from GitHub, queues them as candidates, and publishes approved ones to the catalogue
- **Neo-brutalist design** — white background, black borders, hard blue box shadows

## 🛠️ Tech Stack

- **Frontend:** React 19 + TypeScript + Vite, React Router
- **Backend:** Supabase (Postgres, Auth, Edge Functions, Row Level Security)
- **Hosting:** Vercel (SPA fallback via `vercel.json`)
- **Styling:** Hand-written CSS design system, no CSS framework

## 🚀 Run Locally

```bash
git clone https://github.com/Absar-21/ai-marketplace.git
cd ai-marketplace
npm install
```

Create a `.env` file with your Supabase project values:

```env
VITE_SUPABASE_URL=your-supabase-project-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

Then start the dev server:

```bash
npm run dev
```

Database schema, RLS policies, seed data (100 tools + reviews) and the discovery Edge Function live in `supabase/`. See **[PROJECT.md](PROJECT.md)** for the full developer documentation: architecture, routes, database tables, admin discovery flow, deployment steps, and troubleshooting.

## 📂 Project Structure

```
src/
  components/   Header, Hero, tool cards, Featured/Recommended, categories
  pages/        Home, Categories, ToolDetails, Compare, MyTools, auth, admin
  lib/          Supabase client, search intent, discovery utilities
  styles/       Admin discovery styles
supabase/
  migrations/   Database schema, RLS policies, seed data
  functions/    discover-ai-tools Edge Function
```

## 🤝 Contributing

Issues and pull requests are welcome — especially new AI tools to add to the catalogue, pricing corrections, and review sources. If you find AI Hub useful, a ⭐ star helps other people discover it.

## 📄 License

See the repository for license details.
