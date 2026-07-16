-- WidgetAPP schema.
-- Apply once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Project: eqtofvncsigeaerritvc

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  user_id text unique not null,
  user_name text not null,
  avatar_url text,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "read own profile"   on public.profiles for select using (auth.uid() = id);
create policy "insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "update own profile" on public.profiles for update using (auth.uid() = id);

-- The client cannot insert its own profile row when "Confirm email" is enabled,
-- because there is no session until the address is verified. Creating the row
-- from a trigger keeps signup working in both configurations.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, user_id, user_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'user_id', new.id::text),
    coalesce(new.raw_user_meta_data->>'user_name', 'ユーザー')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- profiles RLS hides other users' rows, so an unauthenticated signup form cannot
-- check a user_id for collisions with a plain select. This exposes just that one
-- boolean instead of opening the table up.
create or replace function public.is_user_id_available(candidate text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select not exists (select 1 from public.profiles where user_id = candidate);
$$;

grant execute on function public.is_user_id_available(text) to anon, authenticated;

-- ------------------------------------------------------------------- memos
create table if not exists public.memos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  title text not null,
  content text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.memos enable row level security;

create policy "own memos" on public.memos for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists memos_user_id_idx on public.memos (user_id, created_at desc);

-- ----------------------------------------------------------------- avatars
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "avatar read" on storage.objects for select
  using (bucket_id = 'avatars');

create policy "avatar write" on storage.objects for insert
  with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "avatar update" on storage.objects for update
  using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
