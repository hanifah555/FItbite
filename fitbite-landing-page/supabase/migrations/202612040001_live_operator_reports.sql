create table if not exists public.kitchen_expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null default current_date,
  category text not null check (category in ('food', 'drinks', 'operations')),
  amount numeric(12,2) not null check (amount > 0),
  note text not null default '',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.kitchen_expenses enable row level security;

drop policy if exists "Operators manage kitchen expenses" on public.kitchen_expenses;
create policy "Operators manage kitchen expenses"
  on public.kitchen_expenses for all to authenticated
  using (public.has_app_role(array['operator']))
  with check (public.has_app_role(array['operator']) and created_by = auth.uid());

grant select, insert, update, delete on public.kitchen_expenses to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'kitchen_expenses'
  ) then
    alter publication supabase_realtime add table public.kitchen_expenses;
  end if;
end;
$$;
