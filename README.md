# Vakratund Plaza CHS — Secretary Command Center & Inventory Portal

Production-ready web application for **वक्रतुंड प्लाझा सहकारी गृहनिर्माण संस्था मर्यादित** (*Vakratund Plaza Co-operative Housing Society Ltd.*), built with **Next.js (App Router + TypeScript) + Tailwind CSS + Supabase (PostgreSQL, Auth, Storage, RLS)**.

---

## Verified Master Data Reconciliation (30 Sep 2026)

Authoritative source sheets:
- **`./data/outstanding list.xlsx`** → sheet **`जुनी यादी`** (units, FY 2022–26 arrears, H1 2026–27 billing, current-year collections, remarks, passbook inflow `C94`)
- **`./data/Vakratund_Plaza_Arrears_CREDIT RECORD.xlsx`** → sheet **`Sheet1`** (FY 2022–26 paid/credit history only)
- **Strictly ignored:** `थकबाकीची यादी (संपूर्ण)` (retired sheet containing confirmed errors)

All 15 reconciliation assertions are verified automatically by `npm run seed:dry`:
- **83 Units** (32 Flats + 33 Shops `दु/01–34` + 18 Shops `दु/35–52`)
- **51 Distinct Owner Strings**
- **Gross Billed:** `₹21,16,500` (`83 × ₹25,500`)
- **FY 2022–26 Arrears (`जुनी यादी`):** `₹9,84,600`
- **FY 2022–26 Paid/Credit (`Sheet1`):** `₹8,82,900` (`Arrears + Credit = Demand` verified across every unit & FY!)
- **Current-Year Collections (`Col I`):** `₹67,000` (`₹49,000` Flats + `₹12,000` Shops 01–34 + `₹6,000` Shops 35–52)
- **Net Outstanding (30 Sep 2026):** **`₹11,66,600`** (`₹2,96,000` + `₹4,86,000` + `₹3,84,600`)
- **Status Counts:** `78` pending · `1` clear (`105 F`) · `4` advance (`१०१`, `२०४`, `२०५`, `दु/२१`)
- **Zero-Paid FY 2022–26:** `32` units (`₹8,10,000`) — `31` paid ₹0 ever (`₹7,90,500`) + `२१५` paid ₹6,000 in H1 26–27 (`₹19,500`)
- **Passbook Inflow (`पासबुक आवक`):** `₹9,10,963` (`+₹28,063` vs Mar 2026 credits / `-₹38,937` vs Total incl. curr yr)

> **Privacy Note:** `data/*.xlsx`, `.env.local`, and `scripts/seed-dry-run.json` are strictly excluded in `.gitignore` so personal member records are never pushed to GitHub.

---

## Quick Start (Local Excel Verification Mode)

```bash
npm install
npm run seed:dry      # Verify all 15 reconciliation assertions against ./data/*.xlsx
npm run dev           # Launch http://localhost:3000
```

When `.env.local` is not configured, the portal automatically runs in **Live Excel Verification Mode**, reading `./data/*.xlsx` on the server so all KPIs, charts, Master Arrears Sheet, Owner-Wise Consolidated view, Unit Drawer, and Exports show exact reconciled figures immediately.

---

## Connecting Live Supabase (PostgreSQL + Auth + Storage + RLS)

### Step 1: Create Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project (choose **Mumbai `ap-south-1`** region).
2. Note your **Project URL**, **anon public key**, and **service_role secret key** from **Settings → API**.

### Step 2: Run SQL Migrations
In the Supabase Dashboard **SQL Editor**, run these files **in order**:
1. [`supabase/migrations/001_schema.sql`](supabase/migrations/001_schema.sql) — Core tables, audit trigger & Phase-2 AppSociety tables
2. [`supabase/migrations/002_views.sql`](supabase/migrations/002_views.sql) — Authoritative views (`v_unit_arrears_matrix`, `v_owner_exposure`, `v_section_totals`, `v_zero_paid_summary`)
3. [`supabase/migrations/003_rls.sql`](supabase/migrations/003_rls.sql) — Strict Row Level Security & `society-documents` Storage bucket

### Step 3: Create Secretary Account
1. In **Authentication → Users**, create your Secretary login (e.g., `secretary@vakratundplaza.chs`).
2. Assign the `SECRETARY` role in `profiles`:
   ```sql
   insert into public.profiles (id, email, full_name, role, preferred_lang)
   select id, email, 'Society Secretary', 'SECRETARY', 'mr'
   from auth.users
   where email = 'secretary@vakratundplaza.chs'
   on conflict (id) do update set role = 'SECRETARY';
   ```

### Step 4: Configure `.env.local`
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```
```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Step 5: Run Live Idempotent Seed
```bash
npm run seed
```
This upserts all 83 units, 51+ owners, 415 billing-period charges, opening payment history, verification flags (`२०७`, `२१७`, `२०१`, `दु/४२`), and the `₹9,10,963` passbook snapshot — refusing to commit if any reconciliation assertion fails.

---

## Deploying to GitHub & Vercel

1. Confirm `git status` does **NOT** show `.env.local` or `data/*.xlsx`.
2. Push to GitHub:
   ```bash
   git init
   git add .
   git commit -m "feat: Vakratund Plaza CHS Secretary Command Center"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/vakratund-plaza-chs.git
   git push -u origin main
   ```
3. Import the repo into **Vercel**, add the 4 environment variables from `.env.local` under **Project Settings → Environment Variables**, and deploy!

---

## Verification Commands

```bash
npm run seed:dry      # 15/15 Excel reconciliation assertions
npm run typecheck     # TypeScript strict check
npm run lint          # ESLint check
npm run build         # Production Next.js build
```
