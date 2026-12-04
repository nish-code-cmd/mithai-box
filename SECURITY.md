# Security

Mithai Box Wala (Ajay Packers) handles customer accounts, addresses and orders. This file explains how the site is protected, how to check it, and what to do if something goes wrong.

## Reporting a problem
Email **ajaypackers@gmail.com** (or the owner directly). Please do not post vulnerabilities publicly. We aim to reply within 2 working days.

## How access is controlled
| Who | Can open | How it is enforced |
|---|---|---|
| Visitor | Storefront, product pages | Public read-only data (RLS) |
| Customer | Their own account, orders, addresses, wishlist | Supabase Auth session + row-level security (`user_id = auth.uid()`); every API route also filters by the signed-in user |
| Admin | `/admin` and `/api/admin/*` | Separate admin login. A customer account **cannot** sign in there: the account must have role `admin`/`superadmin` and `is_active` in the database |

Admin session details:
- Signed (HMAC-SHA256) httpOnly, Secure, SameSite=Lax cookie; 8-hour expiry (`ADMIN_SESSION_TTL_SECONDS`).
- Role and active status are re-read from the database on **every** request, so removing an admin takes effect immediately.
- "Sign out other devices" (Admin → Security) and every admin password change revoke all older sessions.
- Sign-in is rate-limited per IP+email and per account; failures are written to the activity log.
- Every state-changing request must come from the site's own origin (CSRF protection).

Customers choose passwords of at least 10 characters (admins 12 with mixed case and a symbol); common passwords and passwords containing the email name are refused. Changing a password signs other devices out.

## Secrets: never in code, never in Git
All keys are read from environment variables (Vercel project settings in production, `.env.local` on a developer machine). `.env*` files are git-ignored.
- `pnpm security:scan` fails if a tracked file contains a database URL with a password, a Supabase secret key, a JWT, a Resend or Razorpay live key, a GitHub token or a private key. It runs in CI.
- Only `NEXT_PUBLIC_*` values reach the browser, and they are designed to be public. `SUPABASE_SECRET_KEY`, `ADMIN_SESSION_SECRET`, `RESEND_API_KEY`, `RAZORPAY_KEY_SECRET` and `DIRECT_URL` are server-only.
- Generate the admin session secret with `openssl rand -base64 48`.

## Checking the live database
1. Run `supabase/migrations/20261205_security_hardening.sql` in the Supabase SQL editor (safe to re-run).
2. Run `pnpm security:audit`. It uses only the public key, exactly like an attacker, and must print "All checks passed".
3. Admin → Security shows the health check, admin accounts and recent sign-ins.

## Data protection and recovery
- **Backups:** Supabase takes daily backups on paid plans; on the free plan export regularly (Dashboard → Database → Backups, or `pg_dump` with `DIRECT_URL`). Admin → Dashboard → Export Orders (CSV) gives a business copy of orders.
- **Restore:** create a new Supabase project, run the migrations in `supabase/migrations/` in date order, then import the backup.
- **Lost admin password:** run `pnpm bootstrap:admin` on a trusted computer with the server `.env.local` to set a new one.
- **Customer forgot password:** "Forgot password" on the sign-in page sends a time-limited reset link.
- **Lost phone/laptop with an admin session:** change the admin password (this signs out every device) or use Admin → Security → Sign out other devices.

## If a key leaks
1. Rotate it at the provider first (Supabase → Project Settings → API / Database; Resend; Razorpay; GitHub token).
2. Update the value in Vercel and redeploy.
3. Rotate `ADMIN_SESSION_SECRET` too if the leak could include server memory or logs; all admins must sign in again.
4. Removing a secret from a file does **not** remove it from Git history. Treat anything that was ever committed as public and rotate it.

## Payments
Card data never touches this site: Razorpay handles it. Payment signatures and webhook signatures are verified with constant-time comparison, amounts are recalculated on the server from database prices, and webhook events are processed idempotently.
