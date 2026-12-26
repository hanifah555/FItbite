alter table public.subscriptions
  add column if not exists payment_method text not null default 'bank_transfer',
  add column if not exists payment_status text not null default 'Menunggu Pembayaran',
  add column if not exists payment_proof_path text,
  add column if not exists payment_submitted_at timestamptz,
  add column if not exists payment_reviewed_at timestamptz,
  add column if not exists payment_reviewed_by uuid references public.profiles(id) on delete set null,
  add column if not exists payment_review_note text not null default '';

alter table public.subscriptions
  drop constraint if exists subscriptions_payment_method_check;
alter table public.subscriptions
  add constraint subscriptions_payment_method_check
  check (payment_method in ('bank_transfer', 'cash'));

alter table public.subscriptions
  drop constraint if exists subscriptions_payment_status_check;
alter table public.subscriptions
  add constraint subscriptions_payment_status_check
  check (payment_status in ('Menunggu Pembayaran', 'Menunggu Verifikasi', 'Lunas', 'Ditolak'));

create or replace function public.create_subscription_request_with_payment(
  p_plan_id text,
  p_duration_months integer,
  p_selected_days text[],
  p_menu_item_ids text[],
  p_payment_method text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  new_subscription_id uuid;
begin
  if p_payment_method is null or p_payment_method not in ('bank_transfer', 'cash') then
    raise exception 'Metode pembayaran tidak valid';
  end if;

  new_subscription_id := public.create_subscription_request(
    p_plan_id,
    p_duration_months,
    p_selected_days,
    p_menu_item_ids
  );

  update public.subscriptions
  set payment_method = p_payment_method,
      updated_at = timezone('utc', now())
  where id = new_subscription_id
    and customer_id = auth.uid()
    and payment_status = 'Menunggu Pembayaran';

  if not found then
    raise exception 'Permintaan pembayaran tidak dapat disimpan';
  end if;

  return new_subscription_id;
end;
$$;

create or replace function public.submit_subscription_payment_proof(
  p_subscription_id uuid,
  p_proof_path text
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  selected_subscription public.subscriptions%rowtype;
  operator_user boolean;
begin
  if auth.uid() is null or not public.is_active_user() then
    raise exception 'Akun aktif diperlukan';
  end if;

  operator_user := public.has_app_role(array['operator']);
  select * into selected_subscription
  from public.subscriptions
  where id = p_subscription_id
  for update;
  if not found then
    raise exception 'Langganan tidak ditemukan';
  end if;

  if not operator_user
    and (
      selected_subscription.customer_id <> auth.uid()
      or not public.has_app_role(array['employee'])
    )
  then
    raise exception 'Tidak memiliki akses ke pembayaran ini';
  end if;
  if operator_user and selected_subscription.payment_method <> 'cash' then
    raise exception 'Operator hanya dapat mencatat struk pembayaran tunai';
  end if;
  if selected_subscription.status <> 'Menunggu Pembayaran'
    or selected_subscription.payment_status not in ('Menunggu Pembayaran', 'Ditolak')
  then
    raise exception 'Pembayaran ini tidak dapat menerima bukti baru';
  end if;
  if p_proof_path is null
    or p_proof_path !~ (
      '^' || selected_subscription.customer_id::text || '/'
      || selected_subscription.id::text || '/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$'
    )
  then
    raise exception 'Lokasi foto bukti pembayaran tidak valid';
  end if;
  if not exists (
    select 1
    from storage.objects
    where bucket_id = 'subscription-payment-proofs'
      and name = p_proof_path
  ) then
    raise exception 'Foto bukti pembayaran belum diunggah';
  end if;

  update public.subscriptions
  set payment_proof_path = p_proof_path,
      payment_status = 'Menunggu Verifikasi',
      payment_submitted_at = timezone('utc', now()),
      payment_reviewed_at = null,
      payment_reviewed_by = null,
      payment_review_note = '',
      updated_at = timezone('utc', now())
  where id = p_subscription_id;
end;
$$;

create or replace function public.review_subscription_payment(
  p_subscription_id uuid,
  p_approved boolean,
  p_review_note text default ''
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  selected_subscription public.subscriptions%rowtype;
begin
  if auth.uid() is null or not public.has_app_role(array['operator']) then
    raise exception 'Role operator diperlukan untuk memverifikasi pembayaran';
  end if;
  if p_approved is null or length(btrim(coalesce(p_review_note, ''))) > 500 then
    raise exception 'Informasi verifikasi tidak valid';
  end if;

  select * into selected_subscription
  from public.subscriptions
  where id = p_subscription_id
  for update;
  if not found then
    raise exception 'Langganan tidak ditemukan';
  end if;
  if selected_subscription.status <> 'Menunggu Pembayaran'
    or selected_subscription.payment_status <> 'Menunggu Verifikasi'
    or selected_subscription.payment_proof_path is null
  then
    raise exception 'Pembayaran belum memiliki bukti yang menunggu verifikasi';
  end if;

  if not exists (
    select 1
    from storage.objects
    where bucket_id = 'subscription-payment-proofs'
      and name = selected_subscription.payment_proof_path
  ) then
    raise exception 'Foto bukti pembayaran tidak ditemukan';
  end if;

  update public.subscriptions
  set payment_status = case when p_approved then 'Lunas' else 'Ditolak' end,
      status = case when p_approved then 'Aktif' else status end,
      starts_on = case when p_approved then current_date else starts_on end,
      ends_on = case when p_approved then current_date + duration_days else ends_on end,
      payment_reviewed_at = timezone('utc', now()),
      payment_reviewed_by = auth.uid(),
      payment_review_note = left(btrim(coalesce(p_review_note, '')), 500),
      updated_at = timezone('utc', now())
  where id = p_subscription_id;
end;
$$;

revoke all on function public.create_subscription_request_with_payment(text, integer, text[], text[], text) from public, anon;
revoke all on function public.submit_subscription_payment_proof(uuid, text) from public, anon;
revoke all on function public.review_subscription_payment(uuid, boolean, text) from public, anon;
grant execute on function public.create_subscription_request_with_payment(text, integer, text[], text[], text) to authenticated;
grant execute on function public.submit_subscription_payment_proof(uuid, text) to authenticated;
grant execute on function public.review_subscription_payment(uuid, boolean, text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'subscription-payment-proofs',
  'subscription-payment-proofs',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Customers and operators view subscription payment proofs" on storage.objects;
create policy "Customers and operators view subscription payment proofs"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'subscription-payment-proofs'
    and public.is_active_user()
    and exists (
      select 1
      from public.subscriptions s
      where s.id::text = (storage.foldername(name))[2]
        and s.customer_id::text = (storage.foldername(name))[1]
        and (s.customer_id = auth.uid() or public.has_app_role(array['operator']))
    )
  );

drop policy if exists "Customers and operators upload subscription payment proofs" on storage.objects;
create policy "Customers and operators upload subscription payment proofs"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'subscription-payment-proofs'
    and public.is_active_user()
    and exists (
      select 1
      from public.subscriptions s
      where s.id::text = (storage.foldername(name))[2]
        and s.customer_id::text = (storage.foldername(name))[1]
        and s.status = 'Menunggu Pembayaran'
        and s.payment_status in ('Menunggu Pembayaran', 'Ditolak')
        and (
          (s.customer_id = auth.uid() and public.has_app_role(array['employee']))
          or (s.payment_method = 'cash' and public.has_app_role(array['operator']))
        )
    )
  );

drop policy if exists "Customers and operators replace pending subscription proofs" on storage.objects;
create policy "Customers and operators replace pending subscription proofs"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'subscription-payment-proofs'
    and public.is_active_user()
    and exists (
      select 1
      from public.subscriptions s
      where s.id::text = (storage.foldername(name))[2]
        and s.customer_id::text = (storage.foldername(name))[1]
        and s.status = 'Menunggu Pembayaran'
        and s.payment_status in ('Menunggu Pembayaran', 'Ditolak')
        and (
          (s.customer_id = auth.uid() and public.has_app_role(array['employee']))
          or (s.payment_method = 'cash' and public.has_app_role(array['operator']))
        )
    )
  )
  with check (
    bucket_id = 'subscription-payment-proofs'
    and public.is_active_user()
    and exists (
      select 1
      from public.subscriptions s
      where s.id::text = (storage.foldername(name))[2]
        and s.customer_id::text = (storage.foldername(name))[1]
        and s.status = 'Menunggu Pembayaran'
        and s.payment_status in ('Menunggu Pembayaran', 'Ditolak')
        and (
          (s.customer_id = auth.uid() and public.has_app_role(array['employee']))
          or (s.payment_method = 'cash' and public.has_app_role(array['operator']))
        )
    )
  );

drop policy if exists "Customers and operators delete pending subscription proofs" on storage.objects;
create policy "Customers and operators delete pending subscription proofs"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'subscription-payment-proofs'
    and public.is_active_user()
    and exists (
      select 1
      from public.subscriptions s
      where s.id::text = (storage.foldername(name))[2]
        and s.customer_id::text = (storage.foldername(name))[1]
        and s.status = 'Menunggu Pembayaran'
        and s.payment_status in ('Menunggu Pembayaran', 'Ditolak')
        and (
          (s.customer_id = auth.uid() and public.has_app_role(array['employee']))
          or (s.payment_method = 'cash' and public.has_app_role(array['operator']))
        )
    )
  );
