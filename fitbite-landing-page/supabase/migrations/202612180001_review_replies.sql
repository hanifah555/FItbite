create table if not exists public.review_replies (
  review_id uuid primary key references public.reviews(id) on delete cascade,
  responder_id uuid not null references public.profiles(id) on delete restrict,
  reply text not null check (char_length(btrim(reply)) between 1 and 1000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.review_replies enable row level security;

create policy "Customers and staff view review replies"
  on public.review_replies for select to authenticated
  using (
    exists (
      select 1
      from public.reviews
      where reviews.id = review_id
        and (
          reviews.user_id = auth.uid()
          or public.has_app_role(array['admin', 'kitchen', 'operator'])
        )
    )
  );

create policy "Kitchen staff reply to reviews"
  on public.review_replies for insert to authenticated
  with check (
    responder_id = auth.uid()
    and public.has_app_role(array['admin', 'kitchen'])
  );

create policy "Kitchen staff update review replies"
  on public.review_replies for update to authenticated
  using (public.has_app_role(array['admin', 'kitchen']))
  with check (
    responder_id = auth.uid()
    and public.has_app_role(array['admin', 'kitchen'])
  );

create policy "Kitchen staff view submitted reviews"
  on public.reviews for select to authenticated
  using (public.has_app_role(array['admin', 'kitchen']));

grant select, insert, update on public.review_replies to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'review_replies'
  ) then
    alter publication supabase_realtime add table public.review_replies;
  end if;
end;
$$;
