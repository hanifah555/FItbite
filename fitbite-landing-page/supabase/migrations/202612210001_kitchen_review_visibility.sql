drop policy if exists "Kitchen staff view submitted reviews" on public.reviews;

create policy "Kitchen staff view submitted reviews"
  on public.reviews for select to authenticated
  using (public.has_app_role(array['admin', 'kitchen']));

grant select on public.reviews to authenticated;
