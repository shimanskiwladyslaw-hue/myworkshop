-- Migration 003: Multi-user Accounts, Addresses, Family Invites & RLS

-- 1. Profiles table (synced from auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default 'Пользователь',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated;

create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated using (true);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 2. Addresses (within an account, each address has Garazh/Dom/Territoriya + family members)
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  street_note text,
  invite_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.address_members (
  address_id uuid not null references public.addresses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (address_id, user_id)
);

create index if not exists idx_address_members_user_id on public.address_members(user_id);

alter table public.addresses enable row level security;
alter table public.address_members enable row level security;

grant select, insert, update, delete on public.addresses to authenticated;
grant select, insert, delete on public.address_members to authenticated;

create policy "addresses_select_member" on public.addresses
  for select to authenticated
  using (
    exists (
      select 1 from public.address_members m
      where m.address_id = addresses.id and m.user_id = (select auth.uid())
    )
  );

create policy "addresses_insert_owner" on public.addresses
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "addresses_update_owner" on public.addresses
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "addresses_delete_owner" on public.addresses
  for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy "address_members_select_same_address" on public.address_members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.address_members m
      where m.address_id = address_members.address_id and m.user_id = (select auth.uid())
    )
  );

create policy "address_members_insert_self" on public.address_members
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "address_members_delete_self_or_owner" on public.address_members
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.addresses a
      where a.id = address_members.address_id and a.owner_id = (select auth.uid())
    )
  );

-- 3. Add address_id to inventory tables & tighten RLS to authenticated address members
alter table public.locations add column if not exists address_id uuid references public.addresses(id) on delete cascade;
alter table public.items add column if not exists address_id uuid references public.addresses(id) on delete cascade;
alter table public.operations add column if not exists address_id uuid references public.addresses(id) on delete cascade;
alter table public.operations add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.shopping_list add column if not exists address_id uuid references public.addresses(id) on delete cascade;

create index if not exists idx_locations_address_id on public.locations(address_id);
create index if not exists idx_items_address_id on public.items(address_id);
create index if not exists idx_operations_address_id on public.operations(address_id);
create index if not exists idx_shopping_address_id on public.shopping_list(address_id);

drop policy if exists "family_access_locations" on public.locations;
drop policy if exists "family_access_items" on public.items;
drop policy if exists "family_access_operations" on public.operations;
drop policy if exists "family_access_shopping_list" on public.shopping_list;

create policy "locations_member_access" on public.locations
  for all to authenticated
  using (
    exists (
      select 1 from public.address_members m
      where m.address_id = locations.address_id and m.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.address_members m
      where m.address_id = locations.address_id and m.user_id = (select auth.uid())
    )
  );

create policy "items_member_access" on public.items
  for all to authenticated
  using (
    exists (
      select 1 from public.address_members m
      where m.address_id = items.address_id and m.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.address_members m
      where m.address_id = items.address_id and m.user_id = (select auth.uid())
    )
  );

create policy "operations_member_access" on public.operations
  for all to authenticated
  using (
    exists (
      select 1 from public.address_members m
      where m.address_id = operations.address_id and m.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.address_members m
      where m.address_id = operations.address_id and m.user_id = (select auth.uid())
    )
  );

create policy "shopping_member_access" on public.shopping_list
  for all to authenticated
  using (
    exists (
      select 1 from public.address_members m
      where m.address_id = shopping_list.address_id and m.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.address_members m
      where m.address_id = shopping_list.address_id and m.user_id = (select auth.uid())
    )
  );

-- 4. RPC: Create Address with default spaces (Гараж, Дом, Территория)
create or replace function public.create_address_with_spaces(p_name text, p_street_note text default null)
returns uuid
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_addr_id uuid;
  v_prefix text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.addresses (name, street_note, owner_id)
  values (p_name, p_street_note, v_uid)
  returning id into v_addr_id;

  insert into public.address_members (address_id, user_id, role)
  values (v_addr_id, v_uid, 'owner');

  v_prefix := substr(replace(v_addr_id::text, '-', ''), 1, 6);

  insert into public.locations (id, address_id, name, type, parent_id, qr_code, description) values
    ('loc-' || v_prefix || '-gar', v_addr_id, 'Гараж', 'space', null, 'LOC-' || upper(v_prefix) || '-GAR', 'Мастерская и авто-зона'),
    ('loc-' || v_prefix || '-dom', v_addr_id, 'Дом', 'space', null, 'LOC-' || upper(v_prefix) || '-DOM', 'Кладовая и бытовые запасы'),
    ('loc-' || v_prefix || '-ter', v_addr_id, 'Территория', 'space', null, 'LOC-' || upper(v_prefix) || '-TER', 'Хозблок, навес и сад');

  return v_addr_id;
end;
$$;

-- 5. RPC: Join existing Address by invite code (family member)
create or replace function public.join_address_by_code(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_addr_id uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select id into v_addr_id
  from public.addresses
  where upper(invite_code) = upper(trim(p_code))
  limit 1;

  if v_addr_id is null then
    raise exception 'Адрес с таким кодом приглашения не найден';
  end if;

  insert into public.address_members (address_id, user_id, role)
  values (v_addr_id, v_uid, 'member')
  on conflict (address_id, user_id) do nothing;

  return v_addr_id;
end;
$$;
