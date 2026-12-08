-- Code obligatoire pour l'assistance, et pour tout compte qui l'a activé.
create function private.second_facteur_ok(perm text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select coalesce(auth.jwt()->>'aal', '') = 'aal2'
      or (perm <> 'assistance' and not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified'))
$$;
revoke all on function private.second_facteur_ok(text) from public, anon;
grant execute on function private.second_facteur_ok(text) to authenticated, service_role;

create or replace function private.has_permission(perm text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select coalesce(bool_or('*' = any(r.permissions) or perm = any(r.permissions)), false) and private.second_facteur_ok(perm)
  from profiles p join roles r on r.id = p.role_id
  where p.id = auth.uid() and p.is_active
$$;

create or replace function private.current_role_code() returns text
language sql stable security definer set search_path to 'public' as $$
  select r.code from profiles p join roles r on r.id = p.role_id
  where p.id = auth.uid() and p.is_active and private.second_facteur_ok('')
$$;

alter policy roles_staff_read on public.roles using (private.is_staff() or id = private.my_role_id());
alter policy profiles_self_update on public.profiles using (id = auth.uid() and is_active);
