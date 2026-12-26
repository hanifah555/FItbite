alter table public.profiles
  drop constraint if exists profiles_role_check;

update public.profiles
set role = 'admin'
where role = 'kitchen';

update public.profiles
set role = 'employee'
where role = 'karyawan';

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
      and (
        p.role = any(roles)
        or (p.role = 'admin' and 'kitchen' = any(roles))
        or (p.role = 'kitchen' and 'admin' = any(roles))
      )
  );
$$;

drop policy if exists "Customers and operators view subscriptions" on public.subscriptions;
create policy "Customers and operators view subscriptions"
  on public.subscriptions for select to authenticated
  using ((customer_id = auth.uid() and public.is_active_user()) or public.has_app_role(array['operator']));

drop policy if exists "Customers and operators view subscription items" on public.subscription_items;
create policy "Customers and operators view subscription items"
  on public.subscription_items for select to authenticated
  using (exists (
    select 1 from public.subscriptions s
    where s.id = subscription_id
      and (s.customer_id = auth.uid() or public.has_app_role(array['operator']))
  ));

grant select on public.subscriptions, public.subscription_items to authenticated;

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
