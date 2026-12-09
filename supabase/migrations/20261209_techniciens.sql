-- Espace techniciens : disponibilité de chacun, compte rendu, gestion par l'administrateur.
insert into public.roles (id, code, label, permissions) values (8, 'technicien_cartes', 'Technicien et cartes étudiantes', '{assistance,cartes_etudiant}');

alter table public.support_requests
  add column found_problem text check (char_length(found_problem) <= 2000),
  add column solution text check (char_length(solution) <= 2000),
  add column work_minutes integer check (work_minutes between 1 and 600);
grant select (found_problem, solution, work_minutes) on public.support_requests to authenticated;

create table public.support_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  disponible boolean not null, updated_at timestamptz not null default now()
);
alter table public.support_presence enable row level security;
revoke all on public.support_presence from anon, authenticated;
grant select on public.support_presence to authenticated;
create policy support_presence_read on public.support_presence for select to authenticated
  using (private.has_permission('assistance') and (user_id = (select auth.uid()) or private.has_permission('parametres')));

create function private.is_technician(p_user uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from profiles p join roles r on r.id = p.role_id
    where p.id = p_user and p.is_active and ('*' = any(r.permissions) or 'assistance' = any(r.permissions)))
$$;

-- Le site affiche « disponible » dès qu'un technicien actif l'est ; oubli effacé après 12 heures.
create function private.support_refresh_presence() returns void
language plpgsql security definer set search_path to 'public' as $$
declare v boolean;
begin
  perform pg_advisory_xact_lock(hashtext('support_presence'));
  update support_presence set disponible = false where disponible and (updated_at < now() - interval '12 hours' or not private.is_technician(user_id));
  select exists (select 1 from support_presence where disponible) into v;
  insert into site_settings (key, value, is_public) values ('assistance', jsonb_build_object('disponible', v), true)
  on conflict (key) do update set value = excluded.value, updated_at = now() where site_settings.value is distinct from excluded.value;
end $$;

create or replace function public.support_set_available(p_disponible boolean) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if not private.has_permission('assistance') then raise exception 'NON_AUTORISE'; end if;
  insert into support_presence (user_id, disponible) values (auth.uid(), p_disponible)
  on conflict (user_id) do update set disponible = excluded.disponible, updated_at = now();
  perform private.support_refresh_presence();
end $$;

create function public.support_report(p_id uuid, p_problem text, p_solution text, p_minutes integer) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v support_requests;
begin
  if not private.has_permission('assistance') then raise exception 'NON_AUTORISE'; end if;
  select * into v from support_requests where id = p_id for update;
  if not found or (v.technician_id is distinct from auth.uid() and not private.has_permission('parametres')) then raise exception 'INTROUVABLE'; end if;
  if v.status not in ('en_intervention','terminee') then raise exception 'TRANSITION_INTERDITE'; end if;
  update support_requests set found_problem = p_problem, solution = p_solution, work_minutes = p_minutes, updated_at = now() where id = p_id;
  insert into support_logs (request_id, actor, actor_id, action) values (p_id, 'technicien', auth.uid(), 'compte_rendu');
end $$;

-- Changer de technicien efface l'accord : le client doit accepter de nouveau.
create function public.support_assign(p_id uuid, p_technician uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v support_requests;
begin
  if not (private.has_permission('assistance') and private.has_permission('parametres')) then raise exception 'NON_AUTORISE'; end if;
  perform 1 from profiles where id = p_technician for share;
  if not private.is_technician(p_technician) then raise exception 'TECHNICIEN_INVALIDE'; end if;
  select * into v from support_requests where id = p_id for update;
  if not found then raise exception 'INTROUVABLE'; end if;
  if v.status in ('terminee','annulee') or v.technician_id is not distinct from p_technician then raise exception 'TRANSITION_INTERDITE'; end if;
  delete from private.support_remote where request_id = p_id;
  update support_requests set technician_id = p_technician, status = 'acceptee', consent_at = null, started_at = null, updated_at = now() where id = p_id;
  insert into support_logs (request_id, actor, actor_id, action) values (p_id, 'technicien', auth.uid(), 'reattribuer');
end $$;

-- Ne touche que les comptes sans rôle (client) ou déjà techniciens : impossible d'atteindre un administrateur.
create function public.support_set_technician(p_user uuid, p_actif boolean, p_cartes boolean, p_nom text default null) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v profiles;
begin
  if not (private.has_permission('assistance') and private.has_permission('parametres')) then raise exception 'NON_AUTORISE'; end if;
  select * into v from profiles where id = p_user for update;
  if not found or p_user = auth.uid() or not exists (select 1 from roles where id = v.role_id and code in ('client','technicien','technicien_cartes')) then raise exception 'TECHNICIEN_INVALIDE'; end if;
  update profiles set role_id = (select id from roles where code = case when p_cartes then 'technicien_cartes' else 'technicien' end),
    is_active = p_actif, full_name = coalesce(nullif(p_nom, ''), full_name), updated_at = now() where id = p_user;
  if not p_actif then
    with f as (
      update support_requests set technician_id = null, status = 'en_attente', consent_at = null, started_at = null, updated_at = now()
      where technician_id = p_user and status not in ('terminee','annulee') returning id),
    d as (delete from private.support_remote where request_id in (select id from f))
    insert into support_logs (request_id, actor, actor_id, action) select id, 'technicien', auth.uid(), 'liberer' from f;
  end if;
  insert into audit_logs (actor_id, action, entity, entity_id, after)
  values (auth.uid(), 'technicien', 'profiles', p_user::text, jsonb_build_object('actif', p_actif, 'cartes', p_cartes));
  perform private.support_refresh_presence();
end $$;

revoke all on function private.is_technician(uuid), private.support_refresh_presence() from public, anon, authenticated;
revoke all on function public.support_report(uuid,text,text,integer), public.support_assign(uuid,uuid), public.support_set_technician(uuid,boolean,boolean,text) from public, anon;
grant execute on function public.support_report(uuid,text,text,integer), public.support_assign(uuid,uuid), public.support_set_technician(uuid,boolean,boolean,text) to authenticated;
select cron.schedule('presence-assistance', '*/10 * * * *', 'select private.support_refresh_presence()');
