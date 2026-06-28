# Setup Guide — Math Study Guide Generator

Follow these steps **in order**. Each section ends with a ✅ checkpoint.

> **Architecture overview (new, simpler):**  
> Study guides are rendered as web pages (React + KaTeX + Mermaid) — no LaTeX, no PDF compiler, no Render.com needed. Claude generates structured JSON; the browser renders it. Students print to PDF from the browser.

---

## 1. Supabase — Create your project

Supabase handles auth, the database, file storage, and the edge functions (backend).  
**The free tier is plenty for development.**

1. Go to **https://supabase.com** → **Start your project** → sign up with GitHub or email.
2. Click **New project**.
   - Organization: your name or "Basecamp Academics"
   - Project name: `math-study-guide`
   - Database password: generate a strong one and **save it** (rarely needed but unrecoverable)
   - Region: closest to you (US East is fine)
3. Click **Create new project** — takes ~2 minutes.

✅ **Checkpoint:** You see a project dashboard with "Project is healthy."

---

## 2. Supabase — Run the database migration

1. In your Supabase project, click **SQL Editor** in the left sidebar.
2. Click **New query**.
3. Open `supabase/migrations/20240101000000_initial.sql` from this project folder.
4. Copy its entire contents and paste into the SQL editor.
5. Click **Run** (or Cmd+Enter).

You should see:
```
Success. No rows returned.
```

If you see an error about a table already existing, that's fine — add `if not exists` to the relevant line or skip it.

✅ **Checkpoint:** Left sidebar → **Table Editor** — you see `jobs` and `profiles` tables.

---

## 3. Supabase — Get your API keys

1. Left sidebar → **Settings** (gear icon) → **API**.
2. Copy two values:
   - **Project URL** — `https://abcdefghij.supabase.co`
   - **anon public** key — a long JWT string

Keep this page open.

✅ **Checkpoint:** Both values visible.

---

## 4. Frontend — Create your `.env` file

In the `frontend/` folder, create a file called `.env`:

```bash
cd frontend
cp .env.example .env   # if .env.example exists, otherwise create it manually
```

Paste your values:
```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
VITE_DEV_PREVIEW=false
```

> **Note:** `VITE_DEV_PREVIEW=true` bypasses all auth and Supabase calls for local previewing. Leave it `false` for real use. See the **Local Development** section below.

✅ **Checkpoint:** `frontend/.env` exists with your real values.

---

## 5. Frontend — Install and run locally

You need **Node.js v18+**. Check with `node -v`.

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. You should see the sign-in page.

Create an account → sign in → you'll see the upload form.

✅ **Checkpoint:** Site loads, you can sign up and see the upload page.

---

## 6. Supabase — Deploy Edge Functions

The edge function runs the AI pipeline (extract → classify → generate → verify) when a student submits a homework PDF.

### 6a. Install the Supabase CLI

```bash
npm install -g supabase
```

### 6b. Log in and link your project

```bash
supabase login
supabase link --project-ref your-project-id
```

Find your **project-ref** in: Supabase dashboard → Settings → General → Reference ID.

### 6c. Set secrets

```bash
# Your Anthropic API key (get one at console.anthropic.com)
supabase secrets set ANTHROPIC_API_KEY=sk-ant-your-key-here

# Your Supabase service-role key (Settings → API → service_role SECRET key)
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

> The `ANTHROPIC_API_KEY` is optional at this stage — without it, jobs will fail with a clear error message saying the key is missing. You can add it later.

### 6d. Deploy

```bash
supabase functions deploy process-job
```

✅ **Checkpoint:** Supabase dashboard → **Edge Functions** — you see `process-job` listed.

---

## 7. Get your Anthropic API key

1. Go to **https://console.anthropic.com** → **API Keys** → **Create Key**.
2. Copy the key (starts with `sk-ant-...`).
3. Run:
   ```bash
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-your-key-here
   supabase functions deploy process-job
   ```

✅ **Checkpoint:** Submit a test homework PDF. The job should reach "complete" and show a "View Study Guide" button.

---

## 8. Firebase — Deploy the frontend

### 8a. Create a Firebase project

1. Go to **https://console.firebase.google.com** → **Add project** → follow the steps (disable Analytics if you want to keep it simple).
2. Copy your **Project ID** (shown on the project dashboard).

### 8b. Update `.firebaserc`

Edit `.firebaserc` in the project root:
```json
{
  "projects": {
    "default": "your-actual-firebase-project-id"
  }
}
```

### 8c. Build and deploy

```bash
npm install -g firebase-tools
firebase login

cd frontend
npm run build
cd ..
firebase deploy --only hosting
```

Your site will be live at `https://your-project-id.web.app`.

✅ **Checkpoint:** Visit the Firebase URL — the full site works end-to-end.

---

## Architecture Summary

```
Browser (Firebase Hosting — static SPA)
  ↕  auth, file upload, realtime subscription, study guide rendering
Supabase
  ├── Auth (email/password)
  ├── PostgreSQL (jobs + profiles tables)
  ├── Storage (homework-uploads bucket — PDF files only)
  └── Edge Function: process-job
        Stage 1 — Extracting:   Claude reads the homework PDF
        Stage 2 — Classifying:  Claude matches problems to methods
        Stage 3 — Generating:   Claude writes the full study guide as JSON
        Stage 4 — Verifying:    Firewall check + structure validation
        → stores study_guide_data (JSON) in the jobs table
        → Supabase Realtime notifies the browser

Browser renders the study guide:
  ├── React components (Classification, Method, Example, Hint, FindYourGap, Insight, Error boxes)
  ├── KaTeX (math rendering — replaces pdflatex)
  ├── Mermaid (method selection flowchart — replaces TikZ)
  └── Print stylesheet (browser-print-to-PDF — replaces the PDF compiler)
```

**What is NOT needed** (eliminated from the original plan):
- ~~Render.com PDF microservice~~
- ~~Docker / TeX Live~~
- ~~pdflatex compilation~~
- ~~Supabase Storage for PDF output~~

---

## Local Development (DEV_PREVIEW mode)

To preview the full UI locally without a real Supabase project or API key:

1. Set `VITE_DEV_PREVIEW=true` in `frontend/.env`.
2. Run `npm run dev` inside `frontend/`.
3. The app loads with a mock user. Navigate to `/job/anything` to see a fully-rendered AP Calculus study guide.
4. The `/guide/anything` route shows the complete study guide renderer (KaTeX math, Mermaid flowchart, all box components, progressive hints).
5. Set `VITE_DEV_PREVIEW=false` when connecting to real Supabase credentials.

---

## Secrets cheat sheet

| Secret | Where to get it | Where it lives |
|--------|----------------|----------------|
| `VITE_SUPABASE_URL` | Supabase → Settings → API → Project URL | `frontend/.env` |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Settings → API → anon public | `frontend/.env` |
| `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys | Supabase Edge Function secret |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → service_role | Supabase Edge Function secret |

---

## Phase 2 — What's already built in the UI

The Solutions Manual and Answer Sheet cards appear on every job page with a "Phase 2" lock badge. To activate them:

1. Add generation logic in `supabase/functions/process-job/index.ts` — build `solutionsData` and `answersData` JSON using the same JSON schema pattern as the study guide.
2. Store them in the `solutions_ref` and `answers_ref` columns (or add new JSONB columns like `solutions_data` / `answers_data`).
3. Update `ArtifactSection.tsx` — the `isPhase2` check is already there, change it to check a real condition.
4. **Answer Firewall** (already enforced for Phase 1): the Solutions and Answer Sheet routes must remain structurally separated from the Study Guide route. The guide route must never import solutions data. See `site-templates.md` → Answer Firewall section for the full web-specific threat model.
