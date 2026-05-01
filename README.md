# ResumeForge AI

An AI-powered PDF resume editor. Upload your resume, edit text and shapes directly on the PDF, and use AI to rewrite bullet points, fix grammar, and optimize for ATS — all in the browser.

---

## What You Need Before Starting

- [Node.js 18+](https://nodejs.org) — download the LTS version
- [Git](https://git-scm.com) — for cloning the repo
- A free account on each service below (all have free tiers):
  - [Supabase](https://supabase.com) — database + auth + file storage
  - [Stripe](https://stripe.com) — payments
  - [Resend](https://resend.com) — emails
  - [Upstash](https://upstash.com) — rate limiting (Redis)
  - [Google AI Studio](https://aistudio.google.com) — Gemini AI (primary AI model)

---

## Step 1 — Clone and Install

```bash
git clone https://github.com/YOUR_USERNAME/resumeforge.git
cd resumeforge
npm install
```

---

## Step 2 — Set Up Supabase

1. Go to [supabase.com](https://supabase.com) → **New project**
2. Give it a name (e.g. `resumeforge`) and choose a region close to you
3. Wait ~2 minutes for the project to be created

**Get your API keys:**
- Go to **Settings → API**
- Copy **Project URL** → paste as `NEXT_PUBLIC_SUPABASE_URL`
- Copy **anon public** key → paste as `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Copy **service_role** key → paste as `SUPABASE_SERVICE_ROLE_KEY`

**Create the database tables:**
- Go to **SQL Editor** → click **New query** → paste the SQL below → click **Run**

```sql
-- Users table (extends Supabase auth)
create table public.users (
  id uuid references auth.users(id) on delete cascade primary key,
  email text not null,
  full_name text,
  avatar_url text,
  plan text not null default 'free',
  credits_remaining integer not null default 10,
  credits_reset_at timestamptz,
  created_at timestamptz default now()
);

-- Documents table
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade not null,
  file_name text not null,
  storage_path text not null,
  page_count integer not null default 1,
  thumbnail_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Edits table (saves canvas state per page)
create table public.edits (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade not null,
  page_num integer not null,
  canvas_json jsonb not null default '{}',
  updated_at timestamptz default now(),
  unique(document_id, page_num)
);

-- AI chat sessions
create table public.ai_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade not null,
  document_id uuid references public.documents(id) on delete cascade not null,
  prompt text not null,
  response text not null,
  model_used text not null,
  tokens_used integer not null default 0,
  created_at timestamptz default now()
);

-- Subscriptions table
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade not null,
  stripe_subscription_id text not null unique,
  stripe_customer_id text not null,
  plan text not null,
  status text not null,
  current_period_end timestamptz,
  created_at timestamptz default now()
);

-- Auto-create user profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.users (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row Level Security
alter table public.users enable row level security;
alter table public.documents enable row level security;
alter table public.edits enable row level security;
alter table public.ai_sessions enable row level security;
alter table public.subscriptions enable row level security;

create policy "Users can read own profile" on public.users for select using (auth.uid() = id);
create policy "Users can update own profile" on public.users for update using (auth.uid() = id);
create policy "Users can read own documents" on public.documents for select using (auth.uid() = user_id);
create policy "Users can insert own documents" on public.documents for insert with check (auth.uid() = user_id);
create policy "Users can delete own documents" on public.documents for delete using (auth.uid() = user_id);
create policy "Users can read own edits" on public.edits for select using (
  auth.uid() = (select user_id from public.documents where id = document_id)
);
create policy "Users can upsert own edits" on public.edits for all using (
  auth.uid() = (select user_id from public.documents where id = document_id)
);
create policy "Users can read own AI sessions" on public.ai_sessions for select using (auth.uid() = user_id);
create policy "Users can insert own AI sessions" on public.ai_sessions for insert with check (auth.uid() = user_id);
create policy "Users can read own subscriptions" on public.subscriptions for select using (auth.uid() = user_id);
```

**Create storage bucket:**
- Go to **Storage** → **New bucket**
- Name it `documents`
- Uncheck "Public bucket" (keep it private)
- Click **Save**
- Go to **Storage → Policies** → Add policy for the `documents` bucket:

```sql
-- Allow users to upload their own files
create policy "Users can upload own documents" on storage.objects
  for insert with check (
    bucket_id = 'documents' and auth.uid()::text = (storage.foldername(name))[1]
  );

-- Allow users to read their own files
create policy "Users can read own documents" on storage.objects
  for select using (
    bucket_id = 'documents' and auth.uid()::text = (storage.foldername(name))[1]
  );

-- Allow users to delete their own files
create policy "Users can delete own documents" on storage.objects
  for delete using (
    bucket_id = 'documents' and auth.uid()::text = (storage.foldername(name))[1]
  );
```

**Enable Email auth:**
- Go to **Authentication → Providers → Email** — make sure it's enabled

---

## Step 3 — Set Up Stripe

1. Go to [stripe.com](https://stripe.com) → create an account
2. Go to **Developers → API keys**
   - Copy **Publishable key** → paste as `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   - Copy **Secret key** → paste as `STRIPE_SECRET_KEY`

**Create subscription products:**
- Go to **Products → Add product**
- Create 3 products with monthly prices:

| Product Name | Monthly Price | Notes |
|---|---|---|
| Starter | $9.00 | Copy the Price ID (starts with `price_`) |
| Pro | $19.00 | Copy the Price ID |
| Team | $49.00 | Copy the Price ID |

- Open `app/(marketing)/pricing/page.tsx` and replace the placeholder `price_...` IDs with your actual Price IDs.

**Set up webhook (for subscriptions to work):**
- Go to **Developers → Webhooks → Add endpoint**
- Endpoint URL: `https://YOUR_DOMAIN/api/stripe/webhook`
  - For local testing use [Stripe CLI](https://stripe.com/docs/stripe-cli): `stripe listen --forward-to localhost:3000/api/stripe/webhook`
- Select events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_succeeded`
- Copy **Signing secret** → paste as `STRIPE_WEBHOOK_SECRET`

---

## Step 4 — Set Up Resend (Email)

1. Go to [resend.com](https://resend.com) → create an account
2. Go to **API Keys → Create API Key**
3. Copy the key → paste as `RESEND_API_KEY`
4. (Optional) Add and verify your domain in Resend to send from a custom address

---

## Step 5 — Set Up Upstash Redis (Rate Limiting)

1. Go to [upstash.com](https://upstash.com) → create an account
2. Go to **Redis → Create database**
3. Give it a name, choose the free plan, pick a region
4. Open the database → scroll to **REST API**
   - Copy `UPSTASH_REDIS_REST_URL` → paste as `UPSTASH_REDIS_REST_URL`
   - Copy `UPSTASH_REDIS_REST_TOKEN` → paste as `UPSTASH_REDIS_REST_TOKEN`

---

## Step 6 — Get a Gemini API Key (AI)

1. Go to [aistudio.google.com](https://aistudio.google.com)
2. Click **Get API key → Create API key**
3. Copy the key → paste as `GEMINI_API_KEY`

> Optional fallbacks: [Groq](https://console.groq.com) for `GROQ_API_KEY` and [Cerebras](https://cloud.cerebras.ai) for `CEREBRAS_API_KEY`. The app automatically falls back to these if Gemini fails.

---

## Step 7 — Configure Your Environment

Copy all values into `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJh...
SUPABASE_SERVICE_ROLE_KEY=eyJh...

GEMINI_API_KEY=AIza...
GROQ_API_KEY=gsk_...          # optional
CEREBRAS_API_KEY=csk-...      # optional

STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

RESEND_API_KEY=re_...

UPSTASH_REDIS_REST_URL=https://...upstash.io
UPSTASH_REDIS_REST_TOKEN=AX...

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Step 8 — Run the App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you should see the landing page. Sign up for an account and upload a PDF to start editing.

---

## Minimum to Get Started

If you just want to try the editor without setting everything up:

| Service | Required for |
|---|---|
| Supabase | Everything (auth, files, saving edits) |
| Gemini API key | AI chat panel |
| Everything else | Payments, emails, rate limiting — can add later |

---

## Deploying to Production

The easiest option is [Vercel](https://vercel.com):

1. Push your code to GitHub (see below)
2. Go to vercel.com → **New Project** → import your GitHub repo
3. Add all your `.env.local` values as Environment Variables in Vercel
4. Change `NEXT_PUBLIC_APP_URL` to your Vercel domain
5. Update your Stripe webhook endpoint URL to your Vercel domain

---

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database & Auth**: Supabase
- **PDF Rendering**: pdfjs-dist v5
- **PDF Generation**: pdf-lib
- **Canvas Editor**: Fabric.js v7
- **AI**: Gemini 2.5 Flash (with Groq + Cerebras fallbacks)
- **Payments**: Stripe
- **Email**: Resend
- **Rate Limiting**: Upstash Redis
- **Styling**: Tailwind CSS v4 + CSS variables
