drop policy if exists "users can insert their profile"
on public.profiles;

create policy "users can insert their profile"
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);
