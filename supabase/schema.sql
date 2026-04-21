create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  email text not null,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, email)
  values (
    new.id,
    lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1))),
    new.email
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  role text not null,
  created_at timestamptz not null default now()
);

alter table if exists public.people
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists name text,
  add column if not exists role text,
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.transaction_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  code text not null,
  created_at timestamptz not null default now()
);

alter table if exists public.transaction_categories
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists name text,
  add column if not exists code text,
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  source text not null default 'rojmel',
  asset_type text not null check (asset_type in ('cash', 'gold')),
  direction text not null check (direction in ('in', 'out')),
  amount numeric,
  grams numeric,
  purity_label text,
  purity_value numeric,
  fine_weight_995 numeric,
  note text,
  person_id uuid references public.people(id) on delete set null,
  person_role text,
  category_id uuid references public.transaction_categories(id) on delete set null,
  category_name text not null,
  category_code text not null,
  display_name text,
  affects_trade_balance boolean not null default false,
  created_at timestamptz not null default now()
);

alter table if exists public.ledger_entries
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists entry_date date,
  add column if not exists source text default 'rojmel',
  add column if not exists asset_type text,
  add column if not exists direction text,
  add column if not exists amount numeric,
  add column if not exists grams numeric,
  add column if not exists purity_label text,
  add column if not exists purity_value numeric,
  add column if not exists fine_weight_995 numeric,
  add column if not exists note text,
  add column if not exists person_id uuid references public.people(id) on delete set null,
  add column if not exists person_role text,
  add column if not exists category_id uuid references public.transaction_categories(id) on delete set null,
  add column if not exists category_name text,
  add column if not exists category_code text,
  add column if not exists display_name text,
  add column if not exists affects_trade_balance boolean not null default false,
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_person_id uuid not null references public.people(id) on delete cascade,
  assigned_person_id uuid references public.people(id) on delete set null,
  phone_number text,
  address text,
  ring_size text,
  purity text,
  weight_from text,
  weight_to text,
  bangle_size text,
  chain_length_inches text,
  padar text,
  advance_taken text,
  due_date date,
  labels text[] not null default '{}',
  notes text,
  image_data_url text,
  status text not null default 'Latest Order',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table if exists public.orders
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists customer_person_id uuid references public.people(id) on delete cascade,
  add column if not exists assigned_person_id uuid references public.people(id) on delete set null,
  add column if not exists phone_number text,
  add column if not exists address text,
  add column if not exists ring_size text,
  add column if not exists purity text,
  add column if not exists weight_from text,
  add column if not exists weight_to text,
  add column if not exists bangle_size text,
  add column if not exists chain_length_inches text,
  add column if not exists padar text,
  add column if not exists advance_taken text,
  add column if not exists due_date date,
  add column if not exists labels text[] not null default '{}',
  add column if not exists notes text,
  add column if not exists image_data_url text,
  add column if not exists status text not null default 'Latest Order',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.old_gold_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  customer_name text not null,
  phone_number text,
  address text,
  weight numeric not null,
  purity text not null,
  amount_given numeric not null,
  linked_ledger_entry_id uuid not null references public.ledger_entries(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table if exists public.old_gold_transactions
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists entry_date date,
  add column if not exists customer_name text,
  add column if not exists phone_number text,
  add column if not exists address text,
  add column if not exists weight numeric,
  add column if not exists purity text,
  add column if not exists amount_given numeric,
  add column if not exists linked_ledger_entry_id uuid references public.ledger_entries(id) on delete cascade,
  add column if not exists created_at timestamptz not null default now();

alter table public.profiles enable row level security;
alter table public.people enable row level security;
alter table public.transaction_categories enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.orders enable row level security;
alter table public.old_gold_transactions enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  using (auth.uid() = id);

drop policy if exists "people_own_rows" on public.people;
create policy "people_own_rows"
  on public.people
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "transaction_categories_own_rows" on public.transaction_categories;
create policy "transaction_categories_own_rows"
  on public.transaction_categories
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "ledger_entries_own_rows" on public.ledger_entries;
create policy "ledger_entries_own_rows"
  on public.ledger_entries
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "orders_own_rows" on public.orders;
create policy "orders_own_rows"
  on public.orders
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "old_gold_transactions_own_rows" on public.old_gold_transactions;
create policy "old_gold_transactions_own_rows"
  on public.old_gold_transactions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
