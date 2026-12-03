-- Marks demo rows so they can be told apart from real catalogue data and removed in one command
-- (pnpm sample:remove). Additive and idempotent.
alter table public.products   add column if not exists is_sample boolean not null default false;
alter table public.categories add column if not exists is_sample boolean not null default false;
alter table public.banners    add column if not exists is_sample boolean not null default false;
create index if not exists products_is_sample_idx on public.products (is_sample) where is_sample;
