# Deployment guide — Vercel + Supabase (free tier)

## 1. Architecture

| Layer | Service | Why | Free-tier limits (verify on the pricing pages, they change) |
|---|---|---|---|
| Frontend + API routes | **Vercel Hobby** | Native Next.js hosting; API routes run as serverless functions | Non-commercial use only per Vercel's terms; function time limits (~10–60 s), bandwidth cap |
| Database + Auth | **Supabase Free** | Already used (Postgres, Auth, RLS) | 500 MB DB, 50k monthly active users, projects **pause after ~1 week of inactivity** |
| Image storage | **Supabase Storage** (buckets `product-images`, `category-images`, private `custom-designs`) | Persistent, CDN-served; Vercel's filesystem is read-only/ephemeral so it is never used for uploads | 1 GB storage, 5 GB egress / month, 50 MB max file (the app caps at 10 MB) |
| Payments | **Razorpay** | Needed for checkout | No monthly fee; per-transaction fees apply. Needs KYC for live mode |
| Email (optional) | Resend free or any SMTP | Order / reset emails | ~3,000 emails/month on Resend free; needs a verified domain |

**Needs billing details / may cost money:** none required to launch. Watch for: Vercel Hobby is *non-commercial* — a business store is expected to use **Vercel Pro (~$20/user/month)**; Supabase Pro ($25/month) once you pass the limits or need no-pause and backups; Razorpay transaction fees.
Free tiers are not unlimited: the Supabase project pausing after inactivity is the most common surprise (restore it from the dashboard).

Sample product images ship with the app as static files in `public/sample/` (no storage needed). Real uploads go to Supabase Storage.

## 2. Environment variables

| Variable | Exposed to browser? | Purpose | Where to get it | Required |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase API URL | Supabase → Project Settings → API | **Yes** |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Public client key (RLS-protected) | Supabase → Settings → API Keys | **Yes** |
| `SUPABASE_SECRET_KEY` | **no** | Admin DB/storage access (bypasses RLS) | Supabase → Settings → API Keys (secret / service_role) | **Yes** |
| `ADMIN_SESSION_SECRET` | **no** | Signs the admin session cookie | `openssl rand -base64 48` | **Yes in production** |
| `NEXT_PUBLIC_APP_URL` | yes | Canonical URL, auth redirects, CSRF origin | Your Vercel/custom domain, no trailing slash | **Yes in production** |
| `ADMIN_SESSION_TTL_SECONDS` | no | Admin session length | Default 28800 | No |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | no | Take payments | Razorpay Dashboard → API Keys (test keys first) | For real orders |
| `RAZORPAY_WEBHOOK_SECRET` | no | Verify payment webhooks | Razorpay Dashboard → Webhooks (URL: `https://YOUR-SITE/api/webhooks/razorpay`) | For real orders |
| `EMAIL_PROVIDER`, `EMAIL_FROM`, `EMAIL_FROM_NAME`, `RESEND_API_KEY` / `SMTP_*` | no | Transactional email | resend.com → API Keys, or your SMTP provider | Optional |
| `MOCK_EMAIL` | no | Log instead of sending | — | Never `true` in production |
| `DATABASE_URL`, `DIRECT_URL` | no | Local DB scripts only | Supabase → Settings → Database | **Not needed on Vercel** |
| `ADMIN_BOOTSTRAP_*`, `TEST_CUSTOMER_*` | no | One-time local scripts | You choose | **Never add to Vercel** |

Run `pnpm env:check -- --production` to validate. If Supabase variables are missing the site answers 503 with a readable message instead of crashing.

## 3. One-time Supabase setup

1. Create a project at supabase.com.
2. SQL Editor → run, in order: `supabase/migrations/20261114_complete_schema.sql` (if not already applied), `20261114_production_master.sql`, `20261203_storefront_admin_upgrade.sql`, `20261204_sample_data_flag.sql`. (The upgrade migration also creates the storage buckets.)
3. Authentication → URL Configuration: set **Site URL** to your production URL and add `https://YOUR-SITE/auth/callback` to **Redirect URLs** (needed for password-reset links).
4. Authentication → Providers → Email: keep enabled. Leave "Confirm email" on if you have email configured, otherwise turn it off for testing.

## 4. Create the accounts and sample data (from your own machine)

```bash
cp .env.example .env.local        # fill in the Supabase values + ADMIN_SESSION_SECRET
pnpm install
ADMIN_BOOTSTRAP_EMAIL=you@yourdomain.com ADMIN_BOOTSTRAP_PASSWORD='choose-a-strong-one' pnpm bootstrap:admin
TEST_CUSTOMER_EMAIL=test.customer@example.com TEST_CUSTOMER_PASSWORD='Choose-Another-1' pnpm bootstrap:customer
pnpm seed                          # 13 sample products, categories, banners, variants (all flagged is_sample)
pnpm dev                           # http://localhost:3000  ·  admin at /admin/login
```

Passwords exist only in your shell/environment — they are never written to the repo.

**Before launch:** `pnpm sample:remove` (dry run) then `pnpm sample:remove -- --yes`, delete `public/sample/`, delete the test customer in Supabase → Authentication → Users, and change/replace the admin password.

## 5. Push to GitHub

```bash
git status                         # confirm no .env* files are listed (only .env.example)
git add -A && git commit -m "Upgrade storefront and admin"
git push origin main
```
Authenticate with the GitHub CLI or Git Credential Manager — **do not put a token in the remote URL** (`git remote set-url origin https://github.com/OWNER/REPO.git`).

## 6. Deploy on Vercel

1. vercel.com → **Add New → Project** → import the GitHub repository (framework auto-detected as Next.js; build command `pnpm build` is already defined in `package.json`).
2. **Settings → Environment Variables**: add every *Required* row above for **Production** (and Preview if you use previews). Mark secrets as *Sensitive*.
3. Click **Deploy**.
4. Set `NEXT_PUBLIC_APP_URL` to the final URL, update Supabase Redirect URLs (step 3.3), then **Redeploy**.

## 7. Verify the live site

- `/` and `/products` show products with images; open a product → gallery thumbnails switch images; the out-of-stock sample cannot be added to cart.
- `/auth/signup` creates an account; `/auth/login` signs in; `/account` loads; the forgot-password link arrives and lands on the reset form.
- `/admin` while logged out redirects to `/admin/login`; a customer account is refused at `/admin/login`.
- Admin: log in → Products → New → drag in several images → Save → refresh storefront; edit and delete the product.
- In Vercel → Logs there should be no 5xx after these steps.
