-- Migration 005: Fix infinite recursion in address_members RLS and INSERT...RETURNING in create_address_with_spaces

-- 1. Non-recursive membership helper
create or replace function public.user_has_address(p_address_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.address_members m
    where m.address_id = p_address_id
      and m.user_id = auth.uid()
  );
$$;

grant execute on function public.user_has_address(uuid) to authenticated;

-- 2. Fix addresses SELECT policy (also allow owner_id = auth.uid() so INSERT...RETURNING works)
drop policy if exists "addresses_select_member" on public.addresses;
create policy "addresses_select_member" on public.addresses
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    or public.user_has_address(id)
  );

-- 3. Fix address_members SELECT policy (no self-referencing query)
drop policy if exists "address_members_select_same_address" on public.address_members;
create policy "address_members_select_same_address" on public.address_members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.user_has_address(address_id)
  );

-- 4. Simplify inventory table policies using the non-recursive helper
drop policy if exists "locations_member_access" on public.locations;
create policy "locations_member_access" on public.locations
  for all to authenticated
  using (public.user_has_address(address_id))
  with check (public.user_has_address(address_id));

drop policy if exists "items_member_access" on public.items;
create policy "items_member_access" on public.items
  for all to authenticated
  using (public.user_has_address(address_id))
  with check (public.user_has_address(address_id));

drop policy if exists "operations_member_access" on public.operations;
create policy "operations_member_access" on public.operations
  for all to authenticated
  using (public.user_has_address(address_id))
  with check (public.user_has_address(address_id));

drop policy if exists "shopping_member_access" on public.shopping_list;
create policy "shopping_member_access" on public.shopping_list
  for all to authenticated
  using (public.user_has_address(address_id))
  with check (public.user_has_address(address_id));

-- 5. Make create_address_with_spaces SECURITY DEFINER with explicit auth.uid() check
create or replace function public.create_address_with_spaces(p_name text, p_street_note text default null)
returns uuid
language plpgsql
security definer
set search_path = public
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
  values (v_addr_id, v_uid, 'owner')
  on conflict (address_id, user_id) do nothing;

  v_prefix := substr(replace(v_addr_id::text, '-', ''), 1, 6);

  insert into public.locations (id, address_id, name, type, parent_id, qr_code, description) values
    ('loc-' || v_prefix || '-gar', v_addr_id, 'Гараж', 'space', null, 'LOC-' || upper(v_prefix) || '-GAR', 'Мастерская и авто-зона'),
    ('loc-' || v_prefix || '-dom', v_addr_id, 'Дом', 'space', null, 'LOC-' || upper(v_prefix) || '-DOM', 'Кладовая и бытовые запасы'),
    ('loc-' || v_prefix || '-ter', v_addr_id, 'Территория', 'space', null, 'LOC-' || upper(v_prefix) || '-TER', 'Хозблок, навес и сад');

  return v_addr_id;
end;
$$;

grant execute on function public.create_address_with_spaces(text, text) to authenticated;
