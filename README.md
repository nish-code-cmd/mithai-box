# Mithai Box Wala — Premium Packaging & E-Commerce Platform

<div align="center">

<img src="./public/images/brand/logo-badge.webp" alt="Mithai Box Wala Logo" width="120" style="border-radius: 24px; box-shadow: 0 8px 32px rgba(104,28,45,0.3);" />

### *"Every Sweet Deserves a Beautiful Beginning."*
**"The Perfection of Your Sweets, Paired with Our Ultimate Packaging."**

[![CI Status](https://github.com/nish-code-cmd/mithai-box/actions/workflows/ci.yml/badge.svg)](https://github.com/nish-code-cmd/mithai-box/actions)
[![Next.js](https://img.shields.io/badge/Next.js-16.5.0-black?style=flat&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Database-Supabase_PostgreSQL-3ECF8E?style=flat&logo=supabase)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind_CSS_4-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-Proprietary-681C2D?style=flat)](#)

A full-stack, enterprise-grade e-commerce storefront, wholesale quotation CRM, and Super Administrator system engineered for **Mithai Box Wala** — backed by **Ajay Packers** with 40 years of packaging manufacturing heritage in Mirzapur, Uttar Pradesh.

[Official Reference Website](https://mithaiboxwala.com/) · [Explore Catalog](http://localhost:3000/products) · [Admin Portal](http://localhost:3000/admin/login)

---

</div>

## 🏛️ Manufacturing & Brand Identity

* **Consumer Brand:** Mithai Box Wala
* **Direct Manufacturer:** Ajay Packers (Est. 1984)
* **Manufacturing Facility:** Mirzapur, Uttar Pradesh – 231001, India
* **Representatives:** Ajay Kumar & Sanjay Kumar
* **GSTIN:** `09AMJPK3071C3Z6` (Registered Taxpayer)
* **Official Contact:** `mithaiboxwala@gmail.com`
* **Dispatch Terms:** Pan-India dispatch within 2 business days. Friday orders dispatch on Monday. 100% Advance Payment for customized orders.

---

## ✨ Platform Highlights

### 🎨 1. Luxury Indian Editorial Design System
* **Brand Color Palette:** Deep Burgundy (`#681C2D`), Dark Maroon (`#4A1420`), Muted Gold (`#B8955A`), Soft Gold (`#CBA96E`), Ivory (`#FAF7F0`), and Charcoal (`#24211F`).
* **Display Typography:** High-contrast serif headlines in *Cormorant Garamond* paired with clean sans-serif *Inter* for maximum legibility.
* **GPU-Accelerated Animations:** Zero layout-shift transitions, smooth 60fps cubic-bezier curves (`cubic-bezier(0.16, 1, 0.3, 1)`), glassmorphic headers with `backdrop-filter: blur(12px)`, and instant SSR-rendered hero section.

### 🔐 2. Customer Authentication & Profiles
* **Direct Password Authentication:** Fully integrated with Supabase Auth (`@supabase/ssr`).
* **Auto-Confirmed Registration:** Dedicated server-side registration pipeline (`/api/auth/register`) with automatic session creation.
* **Customer Dashboard (`/account`):** Live order tracking, dispatch LR lookup, address management, and persistent wishlist.
* **Security:** HttpOnly, SameSite cookies with SSL encryption and rate-limiting.

### 👑 3. Super Admin Dashboard (`/admin`)
* **Real-time Business KPIs:** Live revenue metrics, order status breakdown, active carts, and low-inventory alerts.
* **Product Management:** Full CRUD with image attachments, MOQ configuration, and tiered bulk pricing.
* **Category Engine:** Add/edit packaging collections with product count aggregation.
* **Inventory Control:** Real-time stock adjustments with mandatory reason logging and audit trail (`inventory_logs`).
* **B2B Wholesale CRM:** Pipeline for tracking quotes (`new` → `contacted` → `sample_sent` → `quoted` → `won` / `lost`).

### 🛒 4. Cart & Server-Authoritative Checkout
* **Slide-out Cart Drawer:** Instant updates powered by client-side Zustand store.
* **Dynamic Volume Tiering:** Server-verified discount calculations based on order volume.
* **Payment Gateway:** 100% advance payments with Razorpay and HMAC SHA-256 signature verification.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework** | Next.js 16.5.0 (App Router, Server Components & Route Handlers) |
| **Language** | TypeScript 6 (strict) |
| **Styling** | Tailwind CSS 4 with custom CSS design tokens & keyframes |
| **Database** | Supabase PostgreSQL (11 Relational Tables with RLS & Triggers) |
| **Auth** | Supabase Auth + `@supabase/ssr` (Cookie-based Sessions) |
| **State** | Zustand (Cart & Storefront UI drawers) |
| **Payments** | Razorpay Node.js SDK & Webhook verification |
| **Testing** | Vitest for unit & validation suites |
| **CI / CD** | GitHub Actions CI (typecheck, lint, tests, build, audit); CD via Vercel Git integration |

---

## 🗄️ Database Architecture (Supabase PostgreSQL)

The platform runs on **11 relational PostgreSQL tables** managed with Supabase Row Level Security (RLS) policies:

```mermaid
erDiagram
    users ||--o{ profiles : "1:1 profile"
    profiles ||--o{ orders : places
    profiles ||--o{ addresses : owns
    profiles ||--o{ wishlists : saves
    categories ||--o{ products : categorizes
    products ||--o{ order_items : contains
    orders ||--o{ order_items : includes
    products ||--o{ cart_items : holds
    products ||--o{ inventory_logs : tracks
    profiles ||--o{ wholesale_enquiries : submits
```

| Table Name | Description |
| :--- | :--- |
| `public.profiles` | User identity, role (`customer`, `admin`, `superadmin`), phone, GSTIN |
| `public.categories` | Packaging categories with slugs and display ordering |
| `public.products` | Products, base pricing, MOQ, bulk pricing tiers & dimensions |
| `public.orders` | Placed orders, tracking LR numbers, status pipeline, total amounts |
| `public.order_items` | Individual line items per order |
| `public.cart_items` | Active shopping carts for recovery analysis |
| `public.inventory_logs` | Audit trail of all stock additions, deductions, and reasons |
| `public.coupons` | Percentage & fixed discount coupons with minimum thresholds |
| `public.addresses` | Customer shipping and billing address book |
| `public.wishlists` | Customer saved packaging favorites |
| `public.wholesale_enquiries` | B2B quotation leads, required box quantity & status pipeline |

---

## 🚀 Getting Started

### 1. Prerequisites
* **Node.js** v20.9 or higher (CI uses Node 22)
* **pnpm** v10.x (`npm install -g pnpm`)
* A **Supabase** project (or local Supabase CLI)

### 2. Environment Setup
```bash
cp .env.example .env.local   # then fill in the values — every variable is documented inside the file
pnpm env:check               # validates your configuration without printing secrets
```
The full variable table, free-tier limits and Vercel steps are in **[DEPLOYMENT.md](./DEPLOYMENT.md)**. Real keys and passwords must live only in `.env.local` / Vercel — never in the repository.

### 3. Install Dependencies
```bash
pnpm install
```

### 4. Database, accounts & sample data
Apply the SQL files in `supabase/migrations/` in the Supabase SQL editor (order listed in DEPLOYMENT.md), then:
```bash
ADMIN_BOOTSTRAP_EMAIL=you@yourdomain.com ADMIN_BOOTSTRAP_PASSWORD='a-strong-password' pnpm bootstrap:admin
TEST_CUSTOMER_EMAIL=test.customer@example.com TEST_CUSTOMER_PASSWORD='Another-Strong-1' pnpm bootstrap:customer
pnpm seed             # optional: 13 flagged sample products with images
pnpm sample:remove    # before launch (dry run; add -- --yes to delete)
```

### 5. Start Development Server
```bash
pnpm dev
```
* Storefront: [http://localhost:3000](http://localhost:3000)
* Customer Auth: [http://localhost:3000/auth/login](http://localhost:3000/auth/login)
* Super Admin Login: [http://localhost:3000/admin/login](http://localhost:3000/admin/login)

---

## 🔑 Admin Access

There is **no default or shared admin password**. Create your Super Admin once with `pnpm bootstrap:admin` (see above), then sign in at `/admin/login`. Credentials are stored only in Supabase Auth. Use a unique password and rotate it if it is ever shared.

---

## 🗺️ Route Directory

### 🛍️ Storefront
| Route | Description |
| :--- | :--- |
| `/` | Homepage with hero visual, categories, featured boxes & heritage section |
| `/products` | Filterable catalog with search, price sorting, and MOQ indicators |
| `/products/[slug]` | Product Detail Page (PDP) with tier pricing & dimensions |
| `/categories/[slug]` | Category-specific product showcase |
| `/cart` | Server-synced shopping cart page |
| `/checkout` | 2-step shipping address and Razorpay advance payment |
| `/checkout/success` | Order confirmation receipt & dispatch timeline |
| `/wholesale` | B2B bulk quote enquiry form (MOQ 500+) |
| `/custom-packaging` | Bespoke box foil-stamping and custom sizing request |
| `/corporate-gifting` | Festive hamper and corporate gifting curation |
| `/about` | 40-year manufacturing story of Ajay Packers, Mirzapur |
| `/contact` | Contact information, map reference, and direct email |

### 🔐 Authentication & Customer Portal
| Route | Description |
| :--- | :--- |
| `/auth/login` | Unified auth with instant tab switching (Sign In / Create Account) |
| `/auth/signup` | Clean redirect to unified registration |
| `/forgot-password` | Password reset email dispatch |
| `/auth/reset-password` | Secure new password entry via token |
| `/account` | Customer account overview |
| `/account/orders` | Order history & live tracking number lookup |
| `/account/addresses` | Shipping address book manager |
| `/account/wishlist` | Saved packaging wishlist |

### 👑 Super Admin Dashboard
| Route | Description |
| :--- | :--- |
| `/admin/login` | Secure administrator authentication |
| `/admin` | Metrics overview (Revenue, Orders, Low Stock Alerts) |
| `/admin/products` | Catalog manager (add, edit, bulk pricing, visibility) |
| `/admin/products/new` | Product creation with category assignment |
| `/admin/categories` | Packaging category manager with product counts |
| `/admin/orders` | Order fulfillment pipeline & courier dispatch tracking |
| `/admin/inventory` | Real-time stock levels, adjustment modal & audit log |
| `/admin/carts` | Active carts overview for abandoned cart recovery |
| `/admin/customers` | Customer directory with lifetime spend metrics |
| `/admin/coupons` | Discount coupon manager (fixed & percentage) |
| `/admin/enquiries` | B2B wholesale quotation CRM pipeline |
| `/admin/settings` | Store tax, GSTIN, and manufacturing dispatch rules |

---

## 🧪 Testing & Verification

Run the test suite:
```bash
# Run unit & schema tests
pnpm test

# Run production build check
pnpm build
```

---

---

## 🔄 CI / CD

**CI** (`.github/workflows/ci.yml`) runs on every push and pull request to `main` and `develop`:

1. `pnpm install --frozen-lockfile` (fails if `pnpm-lock.yaml` is out of date)
2. `pnpm typecheck`, `pnpm lint` (errors fail; warnings are reported) and `pnpm test`
3. `pnpm build` with placeholder environment values only
4. `pnpm audit --audit-level=high` as a separate job

No secrets are needed or stored in GitHub for CI.

**CD** (`.github/workflows/cd.yml`): after Vercel reports a successful deployment, GitHub Actions smoke-tests the live site (`/api/health`, home, products, about, contact, sign-in, admin login, robots, sitemap, security headers) and fails the check if a page is down. It needs no secrets. If Vercel Deployment Protection blocks preview URLs, add an optional repository secret `VERCEL_AUTOMATION_BYPASS_SECRET`.

Deploys themselves use Vercel's Git integration: connect the repository in Vercel, add the environment variables from [DEPLOYMENT.md](./DEPLOYMENT.md) in the Vercel dashboard, and every push to `main` deploys to production while pull requests get preview URLs. Keep production deploys gated behind a green CI check (Vercel → Settings → Git).

## 🩺 Troubleshooting

* `pnpm diagnose` checks your Supabase keys, the `profiles` table and the admin account. A "fetch failed" error usually means the free Supabase project is paused: restore it from the dashboard.
* Dev server shows an old Next.js version: run `pnpm install`, delete `.next`, restart.

---

## 📦 Brand Image Assets Reference

Official brand assets located in `/public/images/editorial/`:
* **Main Brand Logo:** `public/images/brand/logo-badge.webp (also logo-mark, logo-lockup)`
* **Signature Luxury Box Showcase:** `public/images/brand/hero-showcase.webp; hero slides in public/images/slides/; category tiles in public/images/categories/<slug>.webp (replace with your own photos, about 720x900)`

---

## ⚖️ License & Proprietary Notice

Copyright © 1984–2026 **Mithai Box Wala** / **Ajay Packers**. All rights reserved.  
Proprietary software developed exclusively for Mithai Box Wala wholesale and retail operations. 

