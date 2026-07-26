# 🔍 BiasLens

> **Balanced news coverage, powered by AI.**  
> BiasLens is an open-source, production-ready news aggregation and media analysis platform. It automatically ingests news articles from diverse global publishers, performs multi-dimensional AI bias and framing analysis, computes vector embeddings for similarity matching, and displays reader-friendly insights.

---

## ✨ Features

- **🤖 Multi-Dimensional AI Bias Analysis**:
  - **Left / Center / Right Bias Distribution**: AI-calculated percentage split of political framing.
  - **Sentiment Scoring**: Quantitative sentiment index (`-1.0` to `+1.0`) with qualitative sentiment labels (`positive`, `neutral`, `negative`).
  - **Loaded Language Detection**: Identifies emotionally charged or partisan terminology within the text.
  - **Framing & Stance Summary**: Detailed breakdowns explaining *how* stories are framed across different political stances.

- **🌐 Automated News Scraping & Scheduling Pipeline**:
  - Integrated scraping engine using **Oxylabs Web Scraping API (WSA)** and **Cheerio** for custom HTML extraction.
  - **Oxylabs Scheduler Integration**: Automates recurring hourly homepage scraping with 64-bit integer precision ID handling and orphan schedule cleanup.
  - Flexible publisher parser strategies for RSS feeds, custom HTML selectors, and structured metadata.

- **⏰ Automatic Hourly Processing with Vercel Cron**:
  - **Vercel Cron Integration**: Triggers `/api/cron/pipeline` automatically at 15 minutes past every hour (`15 * * * *`).
  - **Sequential Chaining**: Processes completed scheduled scraper job results, extracts article links, dedupes, scrapes detail pages, and immediately runs AI analysis on all pending articles.

- **⚡ Vector Similarity & Contextual Related Stories**:
  - Uses **Supabase `pgvector`** with 1536-dimensional vector embeddings (`text-embedding-3-small`).
  - Enables sub-second cosine distance RPC matching to surface related coverage across different news outlets.

- **🎨 Modern Design System**:
  - Built with **Next.js 16 (App Router)**, **React 19**, and **Tailwind CSS v4**.
  - Sleek utility navigation, responsive media cards, interactive bias spectrum meters, and high-contrast typography.

- **🔒 Enterprise Auth & Secure Administration**:
  - **Clerk Authentication** integration for user sessions and bookmarks.
  - Admin-secret protected API endpoints (`/api/scrape`, `/api/analyze`, `/api/oxylabs/schedules`) for automated cron triggers and workflow management.

---

## 🛠️ Tech Stack

| Domain | Technology |
| :--- | :--- |
| **Framework** | [Next.js 16 (App Router)](https://nextjs.org/) |
| **UI Library** | [React 19](https://react.dev/) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) |
| **Language** | [TypeScript](https://www.typescriptlang.org/) |
| **Database & Vector** | [Supabase PostgreSQL](https://supabase.com/) + [`pgvector`](https://github.com/pgvector/pgvector) |
| **AI Framework** | [Vercel AI SDK](https://sdk.vercel.ai/) (`@ai-sdk/google`, `@ai-sdk/openai`, `ai`) |
| **Scraping & Scheduling** | [Oxylabs WSA & Scheduler](https://oxylabs.io/) + [Cheerio](https://cheerio.js.org/) |
| **Automation** | [Vercel Cron Jobs](https://vercel.com/docs/cron-jobs) |
| **Auth** | [Clerk Auth](https://clerk.com/) |

---

## 🏗️ Architecture & Data Flow

```text
 ┌────────────────┐      ┌─────────────────────────┐      ┌──────────────────────┐
 │  News Sources  │ ───> │ Oxylabs Scheduler & WSA │ ───> │  Supabase Postgres   │
 │ (Global News)  │      │ Scraping Engine & Jobs  │      │   (raw_text, title)  │
 └────────────────┘      └─────────────────────────┘      └──────────────────────┘
                                      │                              │
                                      ▼                              │
 ┌────────────────┐      ┌─────────────────────────┐                 │
 │ Vercel Cron    │ ───> │   /api/cron/pipeline    │                 │
 │ (15 * * * *)   │      │ Scrape -> Analyze Flow  │                 │
 └────────────────┘      └─────────────────────────┘                 │
                                                                     ▼
 ┌────────────────┐      ┌─────────────────────────┐      ┌──────────────────────┐
 │  Next.js App   │ <─── │      pgvector RPC       │ <─── │ Vercel AI SDK & LLM  │
 │ (BiasLens UI)  │      │ Vector Match Similarity │      │ (Framing + Embedding)│
 └────────────────┘      └─────────────────────────┘      └──────────────────────┘
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18.0.0 or later
- **npm**, **pnpm**, or **bun** package manager
- A **Supabase** project instance with the `vector` extension enabled
- API keys for **Google Gemini** or **OpenAI** (for LLM analysis & vector embeddings)
- Credentials for **Oxylabs Web Scraper API** (`OXY_WSA_USERNAME`, `OXY_WSA_PASSWORD`)

---

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/ayush-343/BiasLens.git
   cd BiasLens/my-app
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up Environment Variables**:
   Copy `.env.example` (or create `.env.local`):
   ```bash
   cp .env.example .env.local
   ```

4. **Configure your keys in `.env.local`**:
   ```env
   # Clerk Authentication
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_SECRET_KEY=sk_test_...

   # Supabase Database
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

   # Oxylabs Scraping API & Scheduler Auth
   OXY_WSA_USERNAME=your_username
   OXY_WSA_PASSWORD=your_password

   # Admin Secret for Action Endpoints
   BIASLENS_ADMIN_SECRET=your_admin_secret_token

   # AI LLM Provider Keys
   GEMINI_API_KEY=your_gemini_api_key
   OPENAI_API_KEY=your_openai_api_key

   # Vercel Cron Secret (Injected automatically by Vercel in production)
   CRON_SECRET=your_cron_secret
   ```

---

### Database Setup

1. **Execute Schema SQL**:
   Run the statements in `supabase/schema.sql` inside your Supabase SQL Editor. This initializes the `sources`, `articles`, `article_analyses`, `logs`, `oxylabs_schedules`, `oxylabs_schedule_runs`, `bookmarks`, and `newsletter_subscribers` tables.

2. **Enable Vector Extension & RPC**:
   Ensure `pgvector` is enabled and run vector similarity functions:
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```
   Apply the vector matching function defined in `supabase/migrations/20260721000000_init.sql`.

---

### Running Locally

Start the Next.js development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📡 API Reference & Automation

BiasLens provides protected REST endpoints to manage scraping, scheduling, and AI analysis tasks:

### 1. Sync Oxylabs Schedules
Creates Oxylabs hourly schedules for active sources and deactivates orphan schedules.
```bash
curl -X POST http://localhost:3000/api/oxylabs/schedules \
  -H "Content-Type: application/json" \
  -H "x-biaslens-admin-secret: YOUR_ADMIN_SECRET"
```

### 2. List Stored Schedules
```bash
curl -X GET http://localhost:3000/api/oxylabs/schedules
```

### 3. Process Scheduled Scraper Results
Processes completed Oxylabs job results, dedupes URLs, scrapes detail pages, and inserts valid articles.
```bash
curl -X POST http://localhost:3000/api/oxylabs/scheduled-results/process \
  -H "Content-Type: application/json" \
  -H "x-biaslens-admin-secret: YOUR_ADMIN_SECRET"
```

### 4. Manual Scrape Trigger (Live Fetch)
```bash
curl -X POST http://localhost:3000/api/scrape \
  -H "Content-Type: application/json" \
  -H "x-biaslens-admin-secret: YOUR_ADMIN_SECRET" \
  -d '{
    "limit": 5
  }'
```

### 5. Trigger AI Analysis Pipeline
```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -H "x-biaslens-admin-secret: YOUR_ADMIN_SECRET" \
  -d '{
    "limit": 10
  }'
```

### 6. Automatic Vercel Cron Route
Chains scheduled results processing followed by AI article analysis. Triggered automatically by Vercel Cron at `:15` past the hour (`15 * * * *`).
```bash
curl -X GET http://localhost:3000/api/cron/pipeline
```

---

## 🧪 Development Commands

- `npm run dev` — Starts the local Next.js development server.
- `npm run build` — Builds the application for production deployment.
- `npm run typecheck` — Validates TypeScript types across the project.
- `npm run lint` — Runs ESLint for code formatting and quality checks.

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.
