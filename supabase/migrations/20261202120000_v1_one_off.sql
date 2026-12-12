-- SURPRISE tee v1: one-off orders, style profiles, catalog, artwork.
-- Does not alter the Lovable site tables (profiles, subscriptions, blog_posts, orders)
-- or the existing subscription edge functions (create-checkout, check-subscription, customer-portal).

create extension if not exists pgcrypto;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.touch_updated_at() from public, anon, authenticated;

create table public.style_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  colours text[] not null,
  vibe text not null,
  avoid text not null,
  occasion text not null,
  boldness text not null,
  fit text not null,
  title text not null,
  summary text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint style_profiles_colours_len check (cardinality(colours) between 1 and 3)
);

create trigger style_profiles_touch
  before update on public.style_profiles
  for each row execute function public.touch_updated_at();

alter table public.style_profiles enable row level security;

create policy style_profiles_select on public.style_profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy style_profiles_insert on public.style_profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy style_profiles_update on public.style_profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy style_profiles_delete on public.style_profiles
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create table public.catalog_designs (
  id text primary key,
  title text not null,
  vibes text[] not null,
  colours text[] not null,
  boldness text not null,
  occasions text[] not null,
  avoid_tags text[] not null default '{}',
  garment_color text not null,
  print_file_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.catalog_designs enable row level security;
revoke all on public.catalog_designs from anon, authenticated;

insert into public.catalog_designs
  (id, title, vibes, colours, boldness, occasions, avoid_tags, garment_color, print_file_url)
values
  ('quiet-horizon', 'Single horizon line', '{minimal}', '{black,white,sand}', 'subtle', '{any,just_because,thank_you}', '{}', 'sand', null),
  ('soft-block', 'Two soft blocks', '{minimal}', '{pink,sand,white}', 'subtle', '{any,just_because}', '{}', 'pink', null),
  ('retro-sun', 'Faded sun', '{retro}', '{yellow,red,sand}', 'loud', '{any,holiday,birthday}', '{}', 'sand', null),
  ('neon-grid', 'Neon grid', '{retro}', '{pink,black}', 'loud', '{any,just_because}', '{neon}', 'black', null),
  ('pun-club', 'Small pun', '{funny}', '{black,white}', 'balanced', '{any,birthday,just_because}', '{text}', 'white', null),
  ('birthday-burst', 'Birthday burst', '{funny}', '{red,yellow,black}', 'loud', '{birthday,holiday}', '{text}', 'black', null),
  ('animal-wink', 'Winking animal', '{funny}', '{forest,sand}', 'loud', '{any,birthday}', '{animals}', 'forest', null),
  ('sport-stripe', 'Varsity stripe', '{retro,minimal}', '{navy,white,red}', 'balanced', '{any}', '{sports}', 'navy', null),
  ('big-type', 'One huge word', '{typography}', '{black,white}', 'loud', '{any,just_because}', '{text}', 'black', null),
  ('thanks-note', 'Small thank-you', '{typography,minimal}', '{white,sand,black}', 'subtle', '{thank_you,just_because}', '{text}', 'white', null),
  ('holiday-star', 'Holiday star', '{retro}', '{red,yellow,forest}', 'balanced', '{holiday}', '{}', 'white', null),
  ('navy-line', 'Navy rule', '{minimal,typography}', '{navy,white}', 'balanced', '{any,thank_you}', '{}', 'navy', null);

create table public.tee_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  client_request_id text not null unique,
  mode text not null check (mode in ('surprise', 'custom')),
  status text not null default 'pending_payment' check (status in (
    'pending_payment', 'paid', 'submitted_to_print', 'in_production', 'shipped', 'delivered', 'cancelled', 'failed'
  )),
  currency text not null check (currency in ('eur', 'usd')),
  ship_region text not null check (ship_region in ('EU', 'US')),
  ship_country text not null,
  subtotal_cents integer not null check (subtotal_cents >= 0),
  shipping_cents integer not null check (shipping_cents >= 0),
  total_cents integer not null check (total_cents = subtotal_cents + shipping_cents),
  garment_color text,
  size text not null,
  for_whom text not null check (for_whom in ('self', 'gift')),
  recipient_name text not null,
  address_line1 text not null,
  address_line2 text,
  city text not null,
  region_code text,
  postal_code text not null,
  recipient_email text,
  occasion text,
  need_by date,
  gift_message text,
  hide_price boolean not null default false,
  quiz jsonb,
  design_id text,
  design_title text,
  artwork_path text,
  custom_text text,
  template_id text,
  stripe_session_id text,
  provider text,
  provider_order_id text,
  provider_status text,
  provider_error text,
  tracking_number text,
  tracking_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz,
  shipped_at timestamptz
);

create index tee_orders_user_created_idx on public.tee_orders (user_id, created_at desc);

create trigger tee_orders_touch
  before update on public.tee_orders
  for each row execute function public.touch_updated_at();

alter table public.tee_orders enable row level security;

revoke all on public.tee_orders from anon, authenticated;

grant select (
  id, mode, status, currency, ship_region, ship_country,
  subtotal_cents, shipping_cents, total_cents, garment_color, size, for_whom,
  recipient_name, address_line1, address_line2, city, region_code, postal_code,
  occasion, need_by, gift_message, hide_price, custom_text, template_id,
  tracking_number, tracking_url, provider, provider_status, provider_error,
  created_at, paid_at, shipped_at
) on public.tee_orders to authenticated;

create policy tee_orders_select on public.tee_orders
  for select to authenticated
  using ((select auth.uid()) = user_id);

create table public.print_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null unique,
  order_id uuid references public.tee_orders (id) on delete set null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.print_events enable row level security;
revoke all on public.print_events from anon, authenticated;

create table public.deletion_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  source text not null check (source in ('app', 'web')),
  status text not null default 'pending' check (status in ('pending', 'completed', 'rejected')),
  note text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index deletion_requests_email_created_idx on public.deletion_requests (email, created_at desc);

alter table public.deletion_requests enable row level security;
revoke all on public.deletion_requests from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('artwork', 'artwork', false, 15728640, array['image/png', 'image/jpeg', 'image/svg+xml'])
on conflict (id) do update
set file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists artwork_read_own on storage.objects;
create policy artwork_read_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'artwork'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists artwork_insert_own on storage.objects;
create policy artwork_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'artwork'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists artwork_update_own on storage.objects;
create policy artwork_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'artwork'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'artwork'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists artwork_delete_own on storage.objects;
create policy artwork_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'artwork'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
