create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  last_sign_in_at timestamptz,
  employee_code text,
  department text not null default '',
  delivery_location text not null default '',
  phone text not null default '',
  avatar_path text,
  role text not null default 'employee' check (role in ('employee', 'admin', 'operator')),
  is_active boolean not null default true,
  notification_preferences jsonb not null default '{"email":true,"inApp":true,"help":true,"reports":true,"system":true}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.profiles
  add column if not exists full_name text not null default '',
  add column if not exists email text not null default '',
  add column if not exists last_sign_in_at timestamptz,
  add column if not exists employee_code text,
  add column if not exists department text not null default '',
  add column if not exists delivery_location text not null default '',
  add column if not exists phone text not null default '',
  add column if not exists avatar_path text,
  add column if not exists role text not null default 'employee'
    check (role in ('employee', 'admin', 'operator')),
  add column if not exists is_active boolean not null default true,
  add column if not exists notification_preferences jsonb not null
    default '{"email":true,"inApp":true,"help":true,"reports":true,"system":true}'::jsonb,
  add column if not exists created_at timestamptz not null default timezone('utc', now()),
  add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.profiles
  drop constraint if exists profiles_role_check;

update public.profiles
set role = 'employee'
where role = 'karyawan';

update public.profiles
set role = 'admin'
where role = 'kitchen';

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('employee', 'admin', 'operator'));

create or replace function public.has_app_role(roles text[])
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_active
      and p.role = any(roles)
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active
  );
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_role text;
begin
  assigned_role := coalesce(new.raw_app_meta_data ->> 'role', 'employee');
  if assigned_role = 'kitchen' then
    assigned_role := 'admin';
  end if;
  if assigned_role not in ('employee', 'admin', 'operator') then
    assigned_role := 'employee';
  end if;

  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.email, ''),
    assigned_role
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_fitbite on auth.users;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created_fitbite
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

insert into public.profiles (id, full_name, email, role)
select
  id,
  coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name', ''),
  coalesce(email, ''),
  case
    when raw_app_meta_data ->> 'role' = 'kitchen' then 'admin'
    when raw_app_meta_data ->> 'role' in ('employee', 'admin', 'operator') then raw_app_meta_data ->> 'role'
    else 'employee'
  end
from auth.users
on conflict (id) do nothing;

create unique index if not exists profiles_email_lower_key
  on public.profiles (lower(email))
  where email <> '';

create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() = old.id
    and not public.has_app_role(array['operator'])
    and (new.role is distinct from old.role or new.is_active is distinct from old.is_active)
  then
    raise exception 'Only an operator may change account role or status';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_privileges on public.profiles;
create trigger guard_profile_privileges
  before update on public.profiles
  for each row execute procedure public.guard_profile_privileges();

create table if not exists public.menu_items (
  id text primary key,
  name text not null,
  category text not null check (category in ('Buah', 'Makanan', 'Minuman')),
  description text not null default '',
  image_url text not null default '',
  price numeric(12,2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  calories numeric(8,2) not null default 0 check (calories >= 0),
  protein numeric(8,2) not null default 0 check (protein >= 0),
  fat numeric(8,2) not null default 0 check (fat >= 0),
  carbs numeric(8,2) not null default 0 check (carbs >= 0),
  allergens text[] not null default '{}',
  available boolean not null default true,
  show_today boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
alter table public.menu_items
  add column if not exists is_vegetarian boolean not null default false,
  add column if not exists is_vegan boolean not null default false;

create table if not exists public.inventory_items (
  id text primary key,
  name text not null,
  category text not null check (category in ('Karbohidrat', 'Protein', 'Sayuran', 'Buah', 'Bumbu', 'Dairy')),
  quantity numeric(12,3) not null default 0 check (quantity >= 0),
  unit text not null,
  min_quantity numeric(12,3) not null default 0 check (min_quantity >= 0),
  emoji text not null default '📦',
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  inventory_item_id text references public.inventory_items(id) on delete set null,
  item_name text not null,
  quantity_delta numeric(12,3) not null check (quantity_delta <> 0),
  note text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.orders (
  id text primary key default ('FB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text not null default '',
  menu_label text not null default '',
  quantity integer not null default 1 check (quantity > 0),
  total numeric(12,2) not null default 0 check (total >= 0),
  method text not null default 'FitBite' check (method in ('FitBite', 'GoFood', 'GrabFood')),
  status text not null default 'Baru' check (status in ('Baru', 'Diproses', 'Dalam Proses', 'Siap Diantar', 'Selesai', 'Dibatalkan')),
  delivery_location text not null default '',
  note text not null default '',
  ordered_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.orders(id) on delete cascade,
  menu_item_id text references public.menu_items(id) on delete set null,
  menu_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.additional_requests (
  id text primary key default ('REQ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text not null default '',
  category text not null default 'meal' check (category in ('meal', 'snack')),
  item text not null,
  quantity numeric(10,2) not null default 1 check (quantity > 0),
  unit text not null default 'porsi',
  note text not null default '',
  status text not null default 'Menunggu Konfirmasi'
    check (status in ('Menunggu Konfirmasi', 'Diproses', 'Selesai', 'Ditolak')),
  image_url text not null default '',
  requested_for date not null default current_date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.subscription_plans (
  id text primary key,
  name text not null,
  description text not null default '',
  category text not null check (category in ('Premium', 'Regular', 'Custom')),
  price numeric(12,2) not null check (price >= 0),
  duration_days integer not null check (duration_days > 0),
  portions_per_day integer not null default 1 check (portions_per_day > 0),
  benefits text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  plan_id text references public.subscription_plans(id) on delete set null,
  plan_name text not null,
  category text not null default 'Regular' check (category in ('Premium', 'Regular', 'Custom')),
  status text not null default 'Menunggu Pembayaran'
    check (status in ('Menunggu Pembayaran', 'Aktif', 'Segera Berakhir', 'Tidak Aktif', 'Dijeda')),
  portions integer not null default 1 check (portions > 0),
  duration_days integer not null check (duration_days > 0),
  total_price numeric(12,2) not null default 0 check (total_price >= 0),
  selected_days text[] not null default '{}',
  starts_on date not null default current_date,
  ends_on date not null,
  note text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.subscription_items (
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  menu_item_id text references public.menu_items(id) on delete set null,
  menu_name text not null,
  primary key (subscription_id, menu_name)
);

create or replace function public.create_operator_custom_subscription(
  p_customer_email text,
  p_plan_name text,
  p_menu_names text[],
  p_portions integer,
  p_duration_days integer
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  customer_profile public.profiles%rowtype;
  new_subscription_id uuid;
begin
  if not public.has_app_role(array['operator']) then
    raise exception 'Role operator diperlukan';
  end if;
  if nullif(btrim(p_plan_name), '') is null
    or p_portions is null or p_portions < 1
    or p_duration_days is null or p_duration_days < 1 or p_duration_days > 365
  then
    raise exception 'Informasi paket kustom tidak valid';
  end if;

  select * into customer_profile
  from public.profiles
  where lower(email) = lower(trim(p_customer_email)) and is_active;
  if not found then
    raise exception 'Akun aktif dengan email tersebut tidak ditemukan';
  end if;

  insert into public.subscriptions (
    customer_id, plan_name, category, status, portions,
    duration_days, total_price, starts_on, ends_on
  )
  values (
    customer_profile.id,
    btrim(p_plan_name),
    'Custom',
    'Menunggu Pembayaran',
    p_portions,
    p_duration_days,
    0,
    current_date,
    current_date + p_duration_days
  )
  returning id into new_subscription_id;

  insert into public.subscription_items (subscription_id, menu_name)
  select new_subscription_id, btrim(menu_name)
  from unnest(coalesce(p_menu_names, array[]::text[])) as menu_list(menu_name)
  where nullif(btrim(menu_name), '') is not null
  on conflict do nothing;

  return new_subscription_id;
end;
$$;

create or replace function public.create_subscription_request(
  p_plan_id text,
  p_duration_months integer,
  p_selected_days text[],
  p_menu_item_ids text[]
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
  selected_plan public.subscription_plans%rowtype;
  new_subscription_id uuid;
  valid_menu_count integer;
begin
  if current_user_id is null or not public.has_app_role(array['employee']) then
    raise exception 'Login karyawan aktif diperlukan untuk berlangganan';
  end if;
  if p_duration_months is null or p_duration_months < 1 or p_duration_months > 12 then
    raise exception 'Durasi langganan harus antara 1 dan 12 bulan';
  end if;
  if p_selected_days is null or cardinality(p_selected_days) < 1
    or cardinality(p_selected_days) > 7
    or exists (
      select 1 from unnest(p_selected_days) as day_list(day_name)
      where day_name not in ('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu')
    )
  then
    raise exception 'Hari langganan tidak valid';
  end if;
  if p_menu_item_ids is null or cardinality(p_menu_item_ids) < 1 then
    raise exception 'Pilih setidaknya satu menu langganan';
  end if;

  select * into selected_plan
  from public.subscription_plans
  where id = p_plan_id and is_active;
  if not found then
    raise exception 'Paket langganan tidak tersedia';
  end if;

  select count(*) into valid_menu_count
  from public.menu_items
  where id = any(p_menu_item_ids) and available;
  if valid_menu_count <> cardinality(p_menu_item_ids) then
    raise exception 'Satu atau beberapa menu langganan tidak tersedia';
  end if;

  insert into public.subscriptions (
    customer_id, plan_id, plan_name, category, status, portions,
    duration_days, total_price, selected_days, starts_on, ends_on
  )
  values (
    current_user_id,
    selected_plan.id,
    selected_plan.name,
    selected_plan.category,
    'Menunggu Pembayaran',
    selected_plan.portions_per_day,
    30 * p_duration_months,
    selected_plan.price * p_duration_months,
    p_selected_days,
    current_date,
    current_date + (30 * p_duration_months)
  )
  returning id into new_subscription_id;

  insert into public.subscription_items (subscription_id, menu_item_id, menu_name)
  select new_subscription_id, m.id, m.name
  from public.menu_items m
  where m.id = any(p_menu_item_ids);

  return new_subscription_id;
end;
$$;

create or replace function public.set_profile_active(p_profile_id uuid, p_is_active boolean)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if not public.has_app_role(array['operator']) then
    raise exception 'Role operator diperlukan';
  end if;
  if p_profile_id = auth.uid() and not p_is_active then
    raise exception 'Operator tidak dapat menonaktifkan akunnya sendiri';
  end if;

  update public.profiles
  set is_active = p_is_active
  where id = p_profile_id;
  if not found then
    raise exception 'Profil pengguna tidak ditemukan';
  end if;
end;
$$;

create table if not exists public.nutrition_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  full_name text not null default '',
  division text not null default '',
  delivery_location text not null default '',
  photo_path text,
  diet_target text,
  allergies text[] not null default '{}',
  health_conditions text[] not null default '{}',
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.nutrition_profiles
  add column if not exists preferences jsonb not null default '{}'::jsonb;

create table if not exists public.nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null default current_date,
  calories numeric(10,2) not null default 0 check (calories >= 0),
  protein numeric(10,2) not null default 0 check (protein >= 0),
  carbohydrates numeric(10,2) not null default 0 check (carbohydrates >= 0),
  fat numeric(10,2) not null default 0 check (fat >= 0),
  water_ml integer not null default 0 check (water_ml >= 0),
  menu_entries jsonb not null default '[]'::jsonb,
  health_checks jsonb not null default '{}'::jsonb,
  weekly_healthy_meal_goal integer not null default 5 check (weekly_healthy_meal_goal > 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, log_date)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id text references public.orders(id) on delete set null,
  customer_name text not null default '',
  rating numeric(2,1) not null check (rating >= 1 and rating <= 5),
  comment text not null default '',
  photo_urls text[] not null default '{}',
  is_published boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.kitchen_evaluations (
  id uuid primary key default gen_random_uuid(),
  evaluation_date date not null default current_date,
  evaluation jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (evaluation_date)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null default '',
  category text not null default 'system',
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  conversation_id uuid not null default gen_random_uuid(),
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  recommendations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.operator_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.backup_jobs (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.profiles(id) on delete set null,
  status text not null default 'completed' check (status in ('queued', 'running', 'completed', 'failed')),
  storage_path text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.demo_fixtures (
  feature text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create or replace function public.create_order_with_items(
  p_items jsonb,
  p_delivery_location text default '',
  p_note text default ''
)
returns table(order_id text, order_total numeric, order_status text, ordered_at timestamptz)
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
  item jsonb;
  menu_record public.menu_items%rowtype;
  item_quantity integer;
  new_order_id text;
  total_amount numeric(12,2) := 0;
  total_quantity integer := 0;
  total_calories numeric(10,2) := 0;
  total_protein numeric(10,2) := 0;
  total_carbohydrates numeric(10,2) := 0;
  total_fat numeric(10,2) := 0;
  menu_summary text := '';
  order_entries jsonb := '[]'::jsonb;
begin
  if current_user_id is null or not public.has_app_role(array['employee']) then
    raise exception 'Login karyawan aktif diperlukan untuk membuat pesanan';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Format item pesanan tidak valid';
  end if;
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Pesanan harus memiliki minimal satu menu';
  end if;

  for item in select element from jsonb_array_elements(p_items) as input(element)
  loop
    if jsonb_typeof(item -> 'quantity') is distinct from 'number'
      or (item ->> 'quantity') !~ '^[1-9][0-9]*$'
    then
      raise exception 'Jumlah menu tidak valid';
    end if;
    item_quantity := (item ->> 'quantity')::integer;

    select * into menu_record
    from public.menu_items
    where id = item ->> 'menu_item_id' and available
    for update;
    if not found then
      raise exception 'Menu tidak tersedia';
    end if;
    if menu_record.stock < item_quantity then
      raise exception 'Stok menu "%" tidak mencukupi', menu_record.name;
    end if;

    total_amount := total_amount + menu_record.price * item_quantity;
    total_quantity := total_quantity + item_quantity;
    total_calories := total_calories + menu_record.calories * item_quantity;
    total_protein := total_protein + menu_record.protein * item_quantity;
    total_carbohydrates := total_carbohydrates + menu_record.carbs * item_quantity;
    total_fat := total_fat + menu_record.fat * item_quantity;
    menu_summary := concat_ws(', ', nullif(menu_summary, ''), menu_record.name);
  end loop;

  insert into public.orders (
    customer_id, customer_name, menu_label, quantity, total,
    delivery_location, note
  )
  select
    current_user_id,
    coalesce(nullif(p.full_name, ''), ''),
    menu_summary,
    total_quantity,
    total_amount,
    coalesce(p_delivery_location, ''),
    coalesce(p_note, '')
  from public.profiles p
  where p.id = current_user_id and p.is_active
  returning id into new_order_id;

  if new_order_id is null then
    raise exception 'Profil akun tidak aktif atau belum tersedia';
  end if;

  for item in select element from jsonb_array_elements(p_items) as input(element)
  loop
    item_quantity := (item ->> 'quantity')::integer;
    select * into menu_record
    from public.menu_items
    where id = item ->> 'menu_item_id' and available
    for update;

    update public.menu_items
    set stock = stock - item_quantity
    where id = menu_record.id;

    insert into public.order_items (order_id, menu_item_id, menu_name, quantity, unit_price)
    values (new_order_id, menu_record.id, menu_record.name, item_quantity, menu_record.price);
    order_entries := order_entries || jsonb_build_array(
      jsonb_build_object('itemId', menu_record.id, 'quantity', item_quantity)
    );
  end loop;

  insert into public.nutrition_logs as existing (
    user_id, log_date, calories, protein, carbohydrates, fat, menu_entries
  )
  values (
    current_user_id,
    (timezone('Asia/Jakarta', now()))::date,
    total_calories,
    total_protein,
    total_carbohydrates,
    total_fat,
    order_entries
  )
  on conflict (user_id, log_date) do update set
    calories = existing.calories + excluded.calories,
    protein = existing.protein + excluded.protein,
    carbohydrates = existing.carbohydrates + excluded.carbohydrates,
    fat = existing.fat + excluded.fat,
    menu_entries = existing.menu_entries || excluded.menu_entries,
    updated_at = timezone('utc', now());

  return query
  select o.id, o.total, o.status, o.ordered_at
  from public.orders o
  where o.id = new_order_id;
end;
$$;

revoke all on function public.has_app_role(text[]) from public, anon;
revoke all on function public.is_active_user() from public, anon;
revoke all on function public.create_order_with_items(jsonb, text, text) from public, anon;
revoke all on function public.create_subscription_request(text, integer, text[], text[]) from public, anon;
revoke all on function public.set_profile_active(uuid, boolean) from public, anon;
revoke all on function public.create_operator_custom_subscription(text, text, text[], integer, integer) from public, anon;
grant execute on function public.has_app_role(text[]) to anon, authenticated;
grant execute on function public.is_active_user() to authenticated;
grant execute on function public.create_order_with_items(jsonb, text, text) to authenticated;
grant execute on function public.create_subscription_request(text, integer, text[], text[]) to authenticated;
grant execute on function public.set_profile_active(uuid, boolean) to authenticated;
grant execute on function public.create_operator_custom_subscription(text, text, text[], integer, integer) to authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'menu_items', 'inventory_items', 'orders',
    'additional_requests', 'subscription_plans', 'subscriptions',
    'nutrition_logs', 'reviews', 'kitchen_evaluations', 'operator_settings'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute procedure public.set_updated_at()',
      table_name
    );
  end loop;
end;
$$;

alter table public.profiles enable row level security;
alter table public.menu_items enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.additional_requests enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.subscription_items enable row level security;
alter table public.nutrition_profiles enable row level security;
alter table public.nutrition_logs enable row level security;
alter table public.reviews enable row level security;
alter table public.kitchen_evaluations enable row level security;
alter table public.notifications enable row level security;
alter table public.ai_messages enable row level security;
alter table public.operator_settings enable row level security;
alter table public.backup_jobs enable row level security;
alter table public.demo_fixtures enable row level security;
alter table public.audit_logs enable row level security;

create policy "Profiles are visible to their owner and operators"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_app_role(array['operator']));
create policy "Users may update their own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "Operators manage profiles"
  on public.profiles for all to authenticated
  using (public.has_app_role(array['operator']))
  with check (public.has_app_role(array['operator']));

create policy "Available menus are public"
  on public.menu_items for select to anon, authenticated
  using (available or public.has_app_role(array['admin', 'operator']));
create policy "Admins and operators manage menus"
  on public.menu_items for all to authenticated
  using (public.has_app_role(array['admin', 'operator']))
  with check (public.has_app_role(array['admin', 'operator']));

create policy "Admins and operators manage inventory"
  on public.inventory_items for all to authenticated
  using (public.has_app_role(array['admin', 'operator']))
  with check (public.has_app_role(array['admin', 'operator']));
create policy "Admins and operators view inventory movements"
  on public.inventory_movements for select to authenticated
  using (public.has_app_role(array['admin', 'operator']));
create policy "Admins and operators record inventory movements"
  on public.inventory_movements for insert to authenticated
  with check (public.has_app_role(array['admin', 'operator']) and created_by = auth.uid());

create policy "Customers and staff view orders"
  on public.orders for select to authenticated
  using ((customer_id = auth.uid() and public.is_active_user()) or public.has_app_role(array['admin', 'operator']));
drop policy if exists "Customers create their own orders" on public.orders;
create policy "Admins and operators update orders"
  on public.orders for update to authenticated
  using (public.has_app_role(array['admin', 'operator']))
  with check (public.has_app_role(array['admin', 'operator']));
create policy "Customers and staff view order items"
  on public.order_items for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id
      and (o.customer_id = auth.uid() or public.has_app_role(array['admin', 'operator']))
  ));
drop policy if exists "Customers add items to their own orders" on public.order_items;
create policy "Customers and admins view requests"
  on public.additional_requests for select to authenticated
  using ((customer_id = auth.uid() and public.is_active_user()) or public.has_app_role(array['admin', 'operator']));
create policy "Customers create their own requests"
  on public.additional_requests for insert to authenticated
  with check (
    customer_id = auth.uid()
    and public.has_app_role(array['employee'])
    and status = 'Menunggu Konfirmasi'
  );
create policy "Admins and operators update requests"
  on public.additional_requests for update to authenticated
  using (public.has_app_role(array['admin', 'operator']))
  with check (public.has_app_role(array['admin', 'operator']));

create policy "Active plans are visible"
  on public.subscription_plans for select to anon, authenticated
  using (is_active or public.has_app_role(array['operator']));
create policy "Operators manage subscription plans"
  on public.subscription_plans for all to authenticated
  using (public.has_app_role(array['operator']))
  with check (public.has_app_role(array['operator']));
create policy "Customers and operators view subscriptions"
  on public.subscriptions for select to authenticated
  using ((customer_id = auth.uid() and public.is_active_user()) or public.has_app_role(array['operator']));
drop policy if exists "Customers create subscriptions for themselves" on public.subscriptions;
create policy "Operators manage subscriptions"
  on public.subscriptions for all to authenticated
  using (public.has_app_role(array['operator']))
  with check (public.has_app_role(array['operator']));
create policy "Customers and operators view subscription items"
  on public.subscription_items for select to authenticated
  using (exists (
    select 1 from public.subscriptions s
    where s.id = subscription_id
      and (s.customer_id = auth.uid() or public.has_app_role(array['operator']))
  ));
drop policy if exists "Customers create their own subscription items" on public.subscription_items;
create policy "Users manage their nutrition profile"
  on public.nutrition_profiles for all to authenticated
  using (user_id = auth.uid() and public.is_active_user())
  with check (user_id = auth.uid() and public.has_app_role(array['employee']));
create policy "Users manage their nutrition logs"
  on public.nutrition_logs for all to authenticated
  using (user_id = auth.uid() and public.is_active_user())
  with check (user_id = auth.uid() and public.has_app_role(array['employee']));
create policy "Published reviews are public"
  on public.reviews for select to anon, authenticated
  using (is_published or user_id = auth.uid() or public.has_app_role(array['operator']));
create policy "Users submit reviews for themselves"
  on public.reviews for insert to authenticated
  with check (user_id = auth.uid() and not is_published);
create policy "Users and operators manage reviews"
  on public.reviews for update to authenticated
  using (user_id = auth.uid() or public.has_app_role(array['operator']))
  with check (
    public.has_app_role(array['operator'])
    or (user_id = auth.uid() and not is_published)
  );
create policy "Admins and operators manage evaluations"
  on public.kitchen_evaluations for all to authenticated
  using (public.has_app_role(array['admin', 'operator']))
  with check (public.has_app_role(array['admin', 'operator']));
create policy "Users manage their notifications"
  on public.notifications for all to authenticated
  using (user_id = auth.uid() and public.is_active_user())
  with check (user_id = auth.uid() and public.is_active_user());
create policy "Operators send notifications"
  on public.notifications for insert to authenticated
  with check (public.has_app_role(array['operator']));
create policy "Users manage their AI messages"
  on public.ai_messages for all to authenticated
  using (user_id = auth.uid() and public.is_active_user())
  with check (user_id = auth.uid() and public.has_app_role(array['employee']));
create policy "Operators manage their settings"
  on public.operator_settings for all to authenticated
  using (user_id = auth.uid() and public.has_app_role(array['operator']))
  with check (user_id = auth.uid() and public.has_app_role(array['operator']));
create policy "Operators manage backups"
  on public.backup_jobs for all to authenticated
  using (public.has_app_role(array['operator']))
  with check (public.has_app_role(array['operator']) and created_by = auth.uid());
create policy "Admins and operators read demo fixtures"
  on public.demo_fixtures for select to authenticated
  using (public.has_app_role(array['admin', 'operator']));
create policy "Operators view audit logs"
  on public.audit_logs for select to authenticated
  using (public.has_app_role(array['operator']));
create policy "Authenticated users append audit logs"
  on public.audit_logs for insert to authenticated
  with check (actor_id = auth.uid() and public.is_active_user());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fitbite-avatars', 'fitbite-avatars', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "Avatar images are publicly readable"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'fitbite-avatars');
create policy "Users upload their own avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fitbite-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_active_user()
  );
create policy "Users update their own avatar"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'fitbite-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'fitbite-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_active_user()
  );
create policy "Users delete their own avatar"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'fitbite-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_active_user()
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fitbite-review-photos', 'fitbite-review-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "Review photos are publicly readable"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'fitbite-review-photos');
create policy "Users upload their own review photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fitbite-review-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_active_user()
  );
create policy "Users delete their own review photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'fitbite-review-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_active_user()
  );

grant select on public.menu_items, public.subscription_plans to anon, authenticated;
revoke insert, update, delete on public.profiles from authenticated;
revoke insert, update, delete on public.orders, public.order_items from authenticated;
grant select on public.profiles to authenticated;
grant update (
  full_name, email, last_sign_in_at, department, delivery_location,
  phone, avatar_path, notification_preferences
) on public.profiles to authenticated;
grant select, insert, update, delete on
  public.inventory_items, public.inventory_movements,
  public.additional_requests,
  public.subscription_plans, public.subscriptions, public.subscription_items,
  public.nutrition_profiles, public.nutrition_logs, public.reviews,
  public.kitchen_evaluations, public.notifications, public.ai_messages,
  public.operator_settings, public.backup_jobs, public.audit_logs
to authenticated;
grant select on public.orders, public.order_items to authenticated;
grant select on public.demo_fixtures to authenticated;
grant update (status) on public.orders to authenticated;
grant usage, select on sequence public.audit_logs_id_seq to authenticated;

do $$
declare
  table_name text;
begin
  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    raise exception 'Publication supabase_realtime tidak ditemukan';
  end if;

  foreach table_name in array array[
    'profiles', 'menu_items', 'inventory_items', 'orders', 'order_items',
    'additional_requests', 'subscription_plans', 'subscriptions',
    'subscription_items', 'nutrition_profiles', 'nutrition_logs',
    'reviews', 'kitchen_evaluations', 'notifications',
    'operator_settings', 'backup_jobs', 'demo_fixtures'
  ]
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end;
$$;

insert into public.menu_items
  (id, name, category, description, image_url, price, stock, calories, protein, fat, carbs, allergens, is_vegetarian, is_vegan)
values
  ('buah-1', 'Buah Potong Campur', 'Buah', 'Mangga, melon, buah naga, dan anggur segar dalam cangkir.', '/images/menu-buah.jpg', 12000, 38, 150, 2, 0, 35, '{}', true, true),
  ('buah-2', 'Yogurt Granola Buah', 'Buah', 'Yogurt Yunani dengan granola renyah dan stroberi segar.', '/images/menu-yougurt.jpg', 16000, 39, 260, 12, 7, 36, array['susu','gluten'], true, false),
  ('makanan-1', 'Bowl Tempe Tahu', 'Makanan', 'Tempe dan tahu dengan nasi, sayur segar, dan saus ringan.', '/images/menu-tempe.jpg', 15000, 39, 380, 24, 12, 44, array['kedelai','kacang'], true, true),
  ('makanan-2', 'Nasi Ayam Panggang', 'Makanan', 'Dada ayam panggang dengan bumbu rempah dan nasi hangat.', '/images/menu-ayam-panggang.jpg', 18000, 36, 425, 42, 7, 48, array['kedelai'], false, false),
  ('makanan-3', 'Nasi Merah Ayam Kari', 'Makanan', 'Nasi merah dengan ayam kari, sayur, dan kuah gurih.', '/images/menu-ayam-kari.jpg', 19000, 37, 480, 38, 13, 52, array['kedelai','santan'], false, false),
  ('makanan-4', 'Oatmeal Pisang Madu', 'Makanan', 'Pisang, madu, dan oatmeal hangat dengan rasa lembut.', '/images/menu-oatmeal.jpg', 17000, 23, 320, 10, 7, 55, array['gluten'], true, false),
  ('makanan-5', 'Salad Ayam Segar', 'Makanan', 'Campuran sayuran, ayam panggang, dan dressing ringan.', '/images/menu-salad.jpg', 18000, 25, 350, 35, 15, 18, array['telur'], false, false),
  ('makanan-6', 'Salmon Panggang Nasi', 'Makanan', 'Salmon panggang dengan nasi merah, sayur, dan lemon.', '/images/subscription-meal-weekly.png', 20000, 18, 520, 45, 14, 52, array['ikan','susu'], false, false),
  ('minuman-1', 'Jus Jeruk Segar', 'Minuman', 'Jus jeruk segar tanpa tambahan pemanis.', '/images/menu-jus.jpg', 10000, 30, 120, 2, 0, 28, array['sitrus'], true, true),
  ('minuman-2', 'Smoothie Stroberi', 'Minuman', 'Stroberi dan yogurt lembut untuk teman aktivitasmu.', '/images/menu-smoothie.jpg', 14000, 22, 180, 6, 5, 28, array['susu'], true, false),
  ('minuman-3', 'Teh Hijau Melati', 'Minuman', 'Teh hijau melati ringan tanpa gula.', '/images/menu-teh.jpg', 8000, 42, 0, 0, 0, 0, '{}', true, true)
on conflict (id) do update set
  is_vegetarian = excluded.is_vegetarian,
  is_vegan = excluded.is_vegan;

insert into public.inventory_items (id, name, category, quantity, unit, min_quantity, emoji)
values
  ('beras', 'Beras', 'Karbohidrat', 25, 'Kg', 10, '🍚'),
  ('ayam', 'Ayam', 'Protein', 3, 'Kg', 5, '🍗'),
  ('telur', 'Telur', 'Protein', 0, 'Butir', 10, '🥚'),
  ('wortel', 'Wortel', 'Sayuran', 5, 'Kg', 4, '🥕'),
  ('tomat', 'Tomat', 'Sayuran', 2, 'Kg', 5, '🍅'),
  ('bayam', 'Bayam', 'Sayuran', 10, 'Ikat', 3, '🥬'),
  ('tahu', 'Tahu', 'Protein', 20, 'Papan', 5, '🧈'),
  ('tempe', 'Tempe', 'Protein', 15, 'Papan', 5, '🫘'),
  ('ikan', 'Ikan', 'Protein', 12, 'Kg', 4, '🐟'),
  ('daging-sapi', 'Daging Sapi', 'Protein', 7, 'Kg', 3, '🥩'),
  ('sosis', 'Sosis', 'Protein', 10, 'Pack', 3, '🌭'),
  ('udang', 'Udang', 'Protein', 8, 'Kg', 3, '🍤'),
  ('kentang', 'Kentang', 'Karbohidrat', 20, 'Kg', 7, '🥔'),
  ('nasi-merah', 'Beras Merah', 'Karbohidrat', 18, 'Kg', 6, '🍚'),
  ('oatmeal', 'Oatmeal', 'Karbohidrat', 12, 'Kg', 3, '🥣'),
  ('jagung', 'Jagung', 'Karbohidrat', 15, 'Kg', 5, '🌽'),
  ('brokoli', 'Brokoli', 'Sayuran', 8, 'Kg', 3, '🥦'),
  ('timun', 'Timun', 'Sayuran', 9, 'Kg', 3, '🥒'),
  ('selada', 'Selada', 'Sayuran', 6, 'Kg', 2, '🥬'),
  ('bawang-merah', 'Bawang Merah', 'Bumbu', 14, 'Kg', 4, '🧅'),
  ('bawang-putih', 'Bawang Putih', 'Bumbu', 11, 'Kg', 3, '🧄'),
  ('cabai', 'Cabai Merah', 'Bumbu', 7, 'Kg', 2, '🌶️'),
  ('jahe', 'Jahe', 'Bumbu', 5, 'Kg', 2, '🫚'),
  ('santan', 'Santan', 'Bumbu', 9, 'Liter', 3, '🥥'),
  ('susu', 'Susu', 'Dairy', 1, 'Liter', 3, '🥛'),
  ('yogurt', 'Yogurt', 'Dairy', 12, 'Cup', 4, '🥣'),
  ('keju', 'Keju', 'Dairy', 10, 'Pack', 3, '🧀'),
  ('minyak', 'Minyak Goreng', 'Bumbu', 13, 'Liter', 4, '🫒')
on conflict (id) do nothing;

insert into public.subscription_plans (id, name, description, category, price, duration_days, portions_per_day, benefits)
values
  ('budget', 'Paket Hemat', 'Menu sehat praktis untuk kebutuhan harian.', 'Regular', 95000, 30, 1, array['Menu standar','Cocok untuk kebutuhan harian']),
  ('healthy', 'Paket Sehat', 'Menu bervariasi dengan nutrisi seimbang.', 'Premium', 120000, 30, 1, array['Menu lebih bervariasi','Nutrisi lebih lengkap']),
  ('premium', 'Paket Premium', 'Pilihan menu premium dengan fleksibilitas lebih.', 'Premium', 150000, 30, 1, array['Pilihan menu premium','Prioritas layanan'])
on conflict (id) do nothing;

insert into public.demo_fixtures (feature, payload)
values
  ('operator_reports', $reports$
    {
      "revenueReports": {
        "2025-05": {"revenue": 42500000, "growth": 12.8, "transactions": 1284, "customers": 936, "weeklyRevenue": [8.1, 9.3, 11.6, 13.5], "previousWeeklyRevenue": [7.1, 7.8, 8.6, 8.9]},
        "2025-04": {"revenue": 37700000, "growth": 9.4, "transactions": 1160, "customers": 874, "weeklyRevenue": [7.1, 8.2, 10.1, 12.3], "previousWeeklyRevenue": [6.8, 7.3, 8.1, 8.6]},
        "2025-03": {"revenue": 34450000, "growth": 7.6, "transactions": 1058, "customers": 812, "weeklyRevenue": [6.8, 7.9, 9.3, 10.45], "previousWeeklyRevenue": [6.1, 7.2, 7.9, 8.8]}
      },
      "recentRevenueTransactions": [
        {"customer": "Andi Pratama", "packageName": "Premium", "amount": 450000},
        {"customer": "Siti Rahma", "packageName": "Standard", "amount": 325000},
        {"customer": "Budi Santoso", "packageName": "Basic", "amount": 225000},
        {"customer": "Dina Putri", "packageName": "Premium", "amount": 450000}
      ],
      "revenueSources": [
        {"label": "Paket Premium", "share": 44},
        {"label": "Paket Standard", "share": 30},
        {"label": "Paket Basic", "share": 18},
        {"label": "Program Kantin", "share": 8}
      ],
      "growthData": [
        {"month": "Jan", "totalUsers": 1850, "employees": 810, "kitchenTeam": 80},
        {"month": "Feb", "totalUsers": 2090, "employees": 920, "kitchenTeam": 90},
        {"month": "Mar", "totalUsers": 2350, "employees": 1040, "kitchenTeam": 100},
        {"month": "Apr", "totalUsers": 2610, "employees": 1160, "kitchenTeam": 110},
        {"month": "Mei", "totalUsers": 2850, "employees": 1280, "kitchenTeam": 120}
      ],
      "subscriptionGrowth": [
        {"month": "Jan", "total": 620},
        {"month": "Feb", "total": 720},
        {"month": "Mar", "total": 880},
        {"month": "Apr", "total": 1120},
        {"month": "Mei", "total": 1360}
      ],
      "kitchenExpenses": [
        {"date": "2025-05-31", "category": "Bahan Makanan", "amount": 1250000, "note": "Pembelian sayur & buah"},
        {"date": "2025-05-30", "category": "Bahan Minuman", "amount": 850000, "note": "Pembelian teh & susu"},
        {"date": "2025-05-29", "category": "Operasional", "amount": 700000, "note": "Biaya gas & listrik"},
        {"date": "2025-05-28", "category": "Bahan Makanan", "amount": 3950000, "note": "Stok bahan makanan mingguan"},
        {"date": "2025-05-27", "category": "Bahan Minuman", "amount": 1000000, "note": "Pembelian kopi & susu"},
        {"date": "2025-05-26", "category": "Operasional", "amount": 1000000, "note": "Perawatan peralatan dapur"}
      ],
      "kitchenStock": [
        {"name": "Tomat", "quantity": "5 kg", "level": "48%", "status": "Aman", "icon": "🍅"},
        {"name": "Selada", "quantity": "2 kg", "level": "66%", "status": "Perlu Restok", "icon": "🥬"},
        {"name": "Ayam Fillet", "quantity": "3 kg", "level": "42%", "status": "Aman", "icon": "🍗"}
      ]
    }
  $reports$::jsonb),
  ('kitchen_evaluation', $evaluation$
    {
      "rating": 4.8,
      "ratingChange": 0.1,
      "totalReviews": 128,
      "reviewChange": 12,
      "satisfaction": 96,
      "satisfactionChange": 2,
      "favoriteMenu": "Chicken Bowl",
      "favoriteRating": 4.9,
      "favoriteReviews": 72,
      "ratingTrend": [3.6, 4.2, 4.3, 4.25, 4.55, 4.7, 4.8],
      "satisfactionTrend": [2.9, 3.6, 3.3, 3.7, 4.0, 4.05, 4.2],
      "teamChecks": {"quality": true, "portion": true, "cleanliness": true},
      "dailyNote": "Contoh evaluasi untuk pratinjau dashboard.",
      "reviews": [
        {"id": "demo-review-andi", "name": "Andi Pratama", "comment": "Makan siangnya enak dan porsinya pas.", "rating": 5, "time": "Contoh"},
        {"id": "demo-review-siti", "name": "Siti Rahma", "comment": "Menu hari ini variatif dan datang tepat waktu.", "rating": 4.5, "time": "Contoh"},
        {"id": "demo-review-dimas", "name": "Dimas Saputra", "comment": "Ayamnya empuk dan sayurnya segar.", "rating": 5, "time": "Contoh"}
      ]
    }
  $evaluation$::jsonb)
on conflict (feature) do update set
  payload = excluded.payload,
  updated_at = timezone('utc', now());
