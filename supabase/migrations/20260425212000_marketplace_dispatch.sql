alter table public.runner_profiles
  add column if not exists current_lat numeric(9,6),
  add column if not exists current_lng numeric(9,6),
  add column if not exists service_radius_miles numeric(5,2) not null default 8;

drop policy if exists "authenticated users can read runner dispatch availability"
on public.runner_profiles;

create policy "authenticated users can read runner dispatch availability"
on public.runner_profiles
for select
to authenticated
using (status = 'online' or auth.uid() = profile_id);

drop policy if exists "runners can read public runner names for dispatch"
on public.profiles;

create policy "runners can read public runner names for dispatch"
on public.profiles
for select
to authenticated
using (role = 'runner');
