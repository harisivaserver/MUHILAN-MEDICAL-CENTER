-- =============================================================================
-- MUHILAN MEDICAL CENTER — Supabase PostgreSQL schema
-- Run in the Supabase SQL Editor (service-role context) before starting the API.
-- This script is additive/idempotent: it does not drop existing tables or data.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Role helpers (SECURITY DEFINER avoids RLS recursion)
-- -----------------------------------------------------------------------------
create or replace function public.mmc_is_staff()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'pharmacist')
  );
$$;

create or replace function public.mmc_is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.mmc_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- TABLE 1: profiles  (id = Supabase Auth user id)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  role text not null default 'customer'
    check (role in ('customer', 'admin', 'pharmacist')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_email_key on public.profiles (lower(email));

-- A customer may never elevate their own role or change their profile id.
create or replace function public.mmc_protect_profile()
returns trigger
language plpgsql
as $$
begin
  new.id := old.id;
  new.role := old.role;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists mmc_profiles_protect on public.profiles;
create trigger mmc_profiles_protect
  before update on public.profiles
  for each row execute function public.mmc_protect_profile();

drop trigger if exists mmc_profiles_touch on public.profiles;
create trigger mmc_profiles_touch
  before update on public.profiles
  for each row execute function public.mmc_touch_updated_at();

-- Create a customer profile automatically for every new Supabase Auth user.
create or replace function public.mmc_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists mmc_auth_user_created on auth.users;
create trigger mmc_auth_user_created
  after insert on auth.users
  for each row execute function public.mmc_handle_new_user();

-- -----------------------------------------------------------------------------
-- TABLE 2: categories
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  category_name text not null,
  slug text not null unique,
  short_name text,
  icon text,
  condition text,
  description text not null default '',
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- TABLE 3: products
-- -----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  product_name text not null,
  generic_name text not null default '',
  brand_name text not null default '',
  slug text not null unique,
  description text not null default '',
  product_image text,
  dosage_form text not null default '',
  strength text not null default '',
  pack_size text not null default '',
  manufacturer text not null default '',
  price numeric(12, 2) not null check (price >= 0),
  mrp numeric(12, 2) not null default 0 check (mrp >= 0),
  discount_price numeric(12, 2),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  requires_prescription boolean not null default false,
  rx_status text not null default 'OTC'
    check (rx_status in ('OTC', 'RX', 'RESTRICTED')),
  sale_status text not null default 'Pending Review'
    check (sale_status in ('Pending Review', 'Active', 'Inactive', 'Restricted')),
  shop_type text not null default 'Healthcare Products',
  condition text not null default '',
  popularity integer not null default 0,
  featured boolean not null default false,
  warnings text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_restricted_need_rx check (
    rx_status <> 'RESTRICTED' or requires_prescription = true
  )
);

create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_sale_status_idx on public.products (sale_status);
create index if not exists products_rx_status_idx on public.products (rx_status);
create index if not exists products_price_idx on public.products (price);
create index if not exists products_featured_idx on public.products (featured) where featured;

drop trigger if exists mmc_products_touch on public.products;
create trigger mmc_products_touch
  before update on public.products
  for each row execute function public.mmc_touch_updated_at();

-- -----------------------------------------------------------------------------
-- TABLE 4: product_details (verified clinical information only)
-- -----------------------------------------------------------------------------
create table if not exists public.product_details (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null unique references public.products(id) on delete cascade,
  ingredients text,
  uses text,
  storage_instructions text,
  warnings text,
  side_effects text,
  manufacturer_information text,
  verified_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists mmc_product_details_touch on public.product_details;
create trigger mmc_product_details_touch
  before update on public.product_details
  for each row execute function public.mmc_touch_updated_at();

-- -----------------------------------------------------------------------------
-- TABLE 5: addresses
-- -----------------------------------------------------------------------------
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  address_line_1 text not null,
  address_line_2 text,
  city text not null,
  state text not null,
  postal_code text not null,
  address_type text not null default 'Home',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists addresses_user_idx on public.addresses (user_id);

-- -----------------------------------------------------------------------------
-- TABLE 6: prescriptions
-- -----------------------------------------------------------------------------
create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  file_url text not null,              -- private Supabase Storage object path
  file_name text not null default '',  -- original customer filename for display
  file_type text not null,
  doctor_name text not null default '',
  customer_notes text,
  verification_status text not null default 'Pending'
    check (verification_status in ('Pending', 'Under Review', 'Approved', 'Rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  review_notes text,
  uploaded_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists prescriptions_user_idx on public.prescriptions (user_id);
create index if not exists prescriptions_status_idx on public.prescriptions (verification_status);

-- -----------------------------------------------------------------------------
-- TABLE 7: orders
-- -----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references auth.users(id) on delete restrict,
  address_id uuid references public.addresses(id) on delete set null,
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  delivery_charge numeric(12, 2) not null default 0,
  discount_amount numeric(12, 2) not null default 0,
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  payment_method text not null
    check (payment_method in ('COD', 'Online Payment', 'Direct UPI')),
  payment_status text not null default 'Pending'
    check (payment_status in ('Pending', 'Pending Verification', 'Paid', 'Failed', 'Refunded')),
  order_status text not null default 'Pending'
    check (order_status in ('Pending', 'Confirmed', 'Processing', 'Ready for Dispatch',
                            'Shipped', 'Delivered', 'Cancelled')),
  prescription_status text not null default 'Not Required',
  notes text,
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists orders_status_idx on public.orders (order_status);
create index if not exists orders_payment_status_idx on public.orders (payment_status);

drop trigger if exists mmc_orders_touch on public.orders;
create trigger mmc_orders_touch
  before update on public.orders
  for each row execute function public.mmc_touch_updated_at();

-- -----------------------------------------------------------------------------
-- TABLE 8: order_items (price snapshots)
-- -----------------------------------------------------------------------------
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  product_name text not null,
  brand_name text,
  strength text,
  pack_size text,
  product_image text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null,
  total_price numeric(12, 2) not null,
  prescription_required boolean not null default false
);

create index if not exists order_items_order_idx on public.order_items (order_id);

-- -----------------------------------------------------------------------------
-- TABLE 9: payments
-- -----------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  payment_method text not null
    check (payment_method in ('COD', 'Online Payment', 'Direct UPI')),
  transaction_id text,
  upi_payment_reference text,          -- merchant-generated reference for the order
  upi_reference_id text,               -- customer-submitted UTR (unverified)
  amount numeric(12, 2) not null,
  payment_status text not null default 'Pending'
    check (payment_status in ('Pending', 'Pending Verification', 'Paid', 'Failed', 'Refunded')),
  payment_gateway text,
  gateway_order_id text,
  verification_notes text,
  verified_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payments_order_idx on public.payments (order_id);
create index if not exists payments_user_idx on public.payments (user_id);
create index if not exists payments_status_idx on public.payments (payment_status);

drop trigger if exists mmc_payments_touch on public.payments;
create trigger mmc_payments_touch
  before update on public.payments
  for each row execute function public.mmc_touch_updated_at();

-- -----------------------------------------------------------------------------
-- TABLE 10: wishlist
-- -----------------------------------------------------------------------------
create table if not exists public.wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists wishlist_user_idx on public.wishlist (user_id);

-- -----------------------------------------------------------------------------
-- TABLE 11: cart_items
-- -----------------------------------------------------------------------------
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null default 1 check (quantity between 1 and 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists cart_items_user_idx on public.cart_items (user_id);

drop trigger if exists mmc_cart_touch on public.cart_items;
create trigger mmc_cart_touch
  before update on public.cart_items
  for each row execute function public.mmc_touch_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY
-- The backend uses the service role (which bypasses RLS) but still enforces
-- ownership in code. These policies protect any direct anon-key access.
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_details enable row level security;
alter table public.addresses enable row level security;
alter table public.prescriptions enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.wishlist enable row level security;
alter table public.cart_items enable row level security;

-- profiles
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.mmc_is_staff());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- categories / products: public read of active records, staff read all
drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories
  for select using (is_active or public.mmc_is_staff());

drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products
  for select using (sale_status = 'Active' or public.mmc_is_staff());

drop policy if exists product_details_public_read on public.product_details;
create policy product_details_public_read on public.product_details
  for select using (
    public.mmc_is_staff() or exists (
      select 1 from public.products p
      where p.id = product_id and p.sale_status = 'Active'
    )
  );

-- addresses
drop policy if exists addresses_all_own on public.addresses;
create policy addresses_all_own on public.addresses
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- prescriptions: customers manage their own; staff may read and update
drop policy if exists prescriptions_select on public.prescriptions;
create policy prescriptions_select on public.prescriptions
  for select to authenticated
  using (user_id = auth.uid() or public.mmc_is_staff());

drop policy if exists prescriptions_insert_own on public.prescriptions;
create policy prescriptions_insert_own on public.prescriptions
  for insert to authenticated
  with check (user_id = auth.uid() and verification_status = 'Pending');

drop policy if exists prescriptions_update_staff on public.prescriptions;
create policy prescriptions_update_staff on public.prescriptions
  for update to authenticated
  using (public.mmc_is_staff() and user_id <> auth.uid())
  with check (public.mmc_is_staff() and user_id <> auth.uid());

-- orders / items
drop policy if exists orders_select_own on public.orders;
create policy orders_select_own on public.orders
  for select to authenticated
  using (user_id = auth.uid() or public.mmc_is_staff());

drop policy if exists order_items_select_own on public.order_items;
create policy order_items_select_own on public.order_items
  for select to authenticated
  using (
    public.mmc_is_staff() or exists (
      select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- payments
drop policy if exists payments_select_own on public.payments;
create policy payments_select_own on public.payments
  for select to authenticated
  using (user_id = auth.uid() or public.mmc_is_staff());

drop policy if exists payments_update_staff on public.payments;
create policy payments_update_staff on public.payments
  for update to authenticated
  using (public.mmc_is_staff())
  with check (public.mmc_is_staff());

-- cart / wishlist
drop policy if exists cart_all_own on public.cart_items;
create policy cart_all_own on public.cart_items
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists wishlist_all_own on public.wishlist;
create policy wishlist_all_own on public.wishlist
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- =============================================================================
-- PRIVATE PRESCRIPTION STORAGE BUCKET
-- Uploads are performed only by the backend service role. Signed URLs grant
-- short-lived, authorised access.
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'prescriptions',
  'prescriptions',
  false,
  5242880,
  array['application/pdf', 'image/jpeg', 'image/png']::text[]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists rx_files_owner_read on storage.objects;
create policy rx_files_owner_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'prescriptions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists rx_files_staff_read on storage.objects;
create policy rx_files_staff_read on storage.objects
  for select to authenticated
  using (bucket_id = 'prescriptions' and public.mmc_is_staff());

-- End of schema.
