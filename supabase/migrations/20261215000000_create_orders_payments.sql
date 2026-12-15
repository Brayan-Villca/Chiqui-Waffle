create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','confirmed','preparing','ready','delivered','cancelled')),
  subtotal numeric(10,2) not null check (subtotal >= 0),
  total numeric(10,2) not null check (total >= 0),
  payment_status text not null default 'pending_review' check (payment_status in ('pending_receipt','pending_review','approved','rejected')),
  delivery_latitude double precision,
  delivery_longitude double precision,
  delivery_address text,
  delivery_notes text,
  location_status text not null default 'pending' check (location_status in ('pending','provided','manual')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0),
  total numeric(10,2) not null check (total >= 0)
);

create table if not exists public.payment_receipts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(10,2) not null check (amount >= 0),
  storage_path text not null,
  status text not null default 'pending_review' check (status in ('pending_review','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  review_note text
);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_receipts enable row level security;

create policy "orders_select_own" on public.orders for select to authenticated using (auth.uid() = user_id);
create policy "orders_insert_own" on public.orders for insert to authenticated with check (auth.uid() = user_id);
create policy "orders_update_own" on public.orders for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "order_items_select_own" on public.order_items for select to authenticated using (exists (select 1 from public.orders where orders.id = order_items.order_id and orders.user_id = auth.uid()));
create policy "order_items_insert_own" on public.order_items for insert to authenticated with check (exists (select 1 from public.orders where orders.id = order_items.order_id and orders.user_id = auth.uid()));
create policy "payment_receipts_select_own" on public.payment_receipts for select to authenticated using (auth.uid() = user_id);
create policy "payment_receipts_insert_own" on public.payment_receipts for insert to authenticated with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public) values ('payment-receipts', 'payment-receipts', false) on conflict (id) do nothing;
create policy "payment_receipts_upload_own" on storage.objects for insert to authenticated with check (bucket_id = 'payment-receipts' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "payment_receipts_read_own" on storage.objects for select to authenticated using (bucket_id = 'payment-receipts' and (storage.foldername(name))[1] = (select auth.uid()::text));
