-- NIBRACE ASSISTANCE : demandes, consentement, journal. Aucun mot de passe de connexion n'est enregistré.
create type public.support_status as enum ('en_attente','acceptee','programme_telecharge','autorisee','en_intervention','terminee','annulee');
create sequence public.support_ref_seq;
revoke all on sequence public.support_ref_seq from anon, authenticated;

create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default 'UNA-' || lpad(nextval('public.support_ref_seq')::text, 5, '0'),
  token_hash text not null unique,  -- empreinte du lien privé : l'équipe ne peut pas agir à la place du client
  full_name text not null, phone text not null check (phone ~ '^\+[0-9]{8,15}$'), email text,
  operating_system text not null check (operating_system in ('windows','macos')),
  computer text, problem_category text not null, problem_description text not null,
  status public.support_status not null default 'en_attente',
  technician_id uuid references auth.users(id) on delete set null,
  consent_at timestamptz, started_at timestamptz, ended_at timestamptz, end_reason text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.support_requests (status, created_at desc);
create index on public.support_requests (phone);
create index on public.support_requests (technician_id);

create table public.support_logs (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.support_requests(id) on delete cascade,
  actor text not null check (actor in ('client','technicien','systeme')),
  actor_id uuid, action text not null, created_at timestamptz not null default now()
);
create index on public.support_logs (request_id);

-- Identifiant RustDesk, lisible seulement par support_tech_action après accord du client, effacé à la fin.
create table private.support_remote (
  request_id uuid primary key references public.support_requests(id) on delete cascade,
  remote_id text not null check (remote_id ~ '^[0-9]{6,12}$')
);
alter table private.support_remote enable row level security;
revoke all on private.support_remote from anon, authenticated;

alter table public.support_requests enable row level security;
alter table public.support_logs enable row level security;
revoke all on public.support_requests, public.support_logs from anon, authenticated;
grant select (id, ref, full_name, phone, email, operating_system, computer, problem_category, problem_description, status, technician_id, consent_at, started_at, ended_at, end_reason, created_at, updated_at) on public.support_requests to authenticated;
grant select on public.support_logs to authenticated;
create policy support_requests_read on public.support_requests for select to authenticated
  using (private.has_permission('assistance') and (technician_id is null or technician_id = (select auth.uid()) or private.has_permission('parametres')));
create policy support_logs_read on public.support_logs for select to authenticated
  using (exists (select 1 from public.support_requests r where r.id = request_id));

create function public.support_create(p_token_hash text, p_full_name text, p_phone text, p_email text, p_os text, p_computer text, p_category text, p_description text)
returns text language plpgsql security definer set search_path to 'public' as $$
declare v support_requests;
begin
  if (select count(*) from support_requests where phone = p_phone and created_at > now() - interval '24 hours') >= 3
     or (select count(*) from support_requests where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'TROP_DE_DEMANDES';
  end if;
  insert into support_requests (token_hash, full_name, phone, email, operating_system, computer, problem_category, problem_description)
  values (p_token_hash, p_full_name, p_phone, p_email, p_os, p_computer, p_category, p_description) returning * into v;
  insert into support_logs (request_id, actor, action) values (v.id, 'client', 'demande');
  return v.ref;
end $$;

create function public.support_client(p_token_hash text) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('ref', ref, 'nom', full_name, 'systeme', operating_system, 'categorie', problem_category, 'statut', status, 'fin', end_reason, 'cree', created_at)
  from support_requests where token_hash = p_token_hash
$$;

create function public.support_client_action(p_token_hash text, p_action text, p_remote_id text default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v support_requests;
begin
  select * into v from support_requests where token_hash = p_token_hash for update;
  if not found then raise exception 'INTROUVABLE'; end if;
  if p_action = 'telecharge' and v.status = 'acceptee' then
    update support_requests set status = 'programme_telecharge', updated_at = now() where id = v.id;
  elsif p_action = 'accepter' and v.status in ('acceptee','programme_telecharge') then
    if p_remote_id is null or p_remote_id !~ '^[0-9]{6,12}$' then raise exception 'IDENTIFIANT_INVALIDE'; end if;
    insert into private.support_remote values (v.id, p_remote_id) on conflict (request_id) do update set remote_id = excluded.remote_id;
    update support_requests set status = 'autorisee', consent_at = now(), updated_at = now() where id = v.id;
  elsif p_action = 'refuser' and v.status in ('acceptee','programme_telecharge') then
    update support_requests set status = 'annulee', ended_at = now(), end_reason = 'Refusée par le client', updated_at = now() where id = v.id;
  elsif p_action = 'arreter' and v.status not in ('terminee','annulee') then
    delete from private.support_remote where request_id = v.id;
    update support_requests set status = case when v.consent_at is null then 'annulee' else 'terminee' end::support_status,
      ended_at = now(), end_reason = 'Arrêtée par le client', updated_at = now() where id = v.id;
  else raise exception 'TRANSITION_INTERDITE';
  end if;
  insert into support_logs (request_id, actor, action) values (v.id, 'client', p_action);
  return public.support_client(p_token_hash);
end $$;

create function public.support_tech_action(p_id uuid, p_action text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v support_requests; v_remote text;
begin
  if not private.has_permission('assistance') then raise exception 'NON_AUTORISE'; end if;
  select * into v from support_requests where id = p_id for update;
  if not found or not (v.technician_id is null or v.technician_id = auth.uid() or private.has_permission('parametres')) then raise exception 'INTROUVABLE'; end if;
  if p_action = 'accepter' and v.status = 'en_attente' then
    update support_requests set status = 'acceptee', technician_id = auth.uid(), updated_at = now() where id = v.id;
  elsif p_action = 'refuser' and v.status = 'en_attente' then
    update support_requests set status = 'annulee', technician_id = auth.uid(), ended_at = now(), end_reason = 'Refusée par l’équipe', updated_at = now() where id = v.id;
  elsif p_action = 'prendre' and v.status in ('autorisee','en_intervention') and v.technician_id = auth.uid() and v.consent_at > now() - interval '4 hours' then
    select remote_id into v_remote from private.support_remote where request_id = v.id;
    update support_requests set status = 'en_intervention', started_at = coalesce(started_at, now()), updated_at = now() where id = v.id;
  elsif p_action = 'terminer' and v.status in ('acceptee','programme_telecharge','autorisee','en_intervention') then
    delete from private.support_remote where request_id = v.id;
    update support_requests set status = 'terminee', ended_at = now(), end_reason = 'Terminée par le technicien', updated_at = now() where id = v.id;
  else raise exception 'TRANSITION_INTERDITE';
  end if;
  insert into support_logs (request_id, actor, actor_id, action) values (v.id, 'technicien', auth.uid(), p_action);
  return jsonb_build_object('identifiant', v_remote);
end $$;

create function public.support_set_available(p_disponible boolean) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if not private.has_permission('assistance') then raise exception 'NON_AUTORISE'; end if;
  insert into site_settings (key, value, is_public, updated_by) values ('assistance', jsonb_build_object('disponible', p_disponible), true, auth.uid())
  on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now();
end $$;

-- Autorisation valable 4 heures ; demandes sans suite fermées après 3 jours.
create function private.support_expire() returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  with f as (
    update support_requests set status = case when consent_at is null then 'annulee' else 'terminee' end::support_status, ended_at = now(), end_reason = 'Expirée', updated_at = now()
    where (status in ('autorisee','en_intervention') and consent_at < now() - interval '4 hours')
       or (status in ('en_attente','acceptee','programme_telecharge') and created_at < now() - interval '3 days')
    returning id)
  insert into support_logs (request_id, actor, action) select id, 'systeme', 'expiree' from f;
  delete from private.support_remote s using support_requests r where r.id = s.request_id and r.status in ('terminee','annulee');
end $$;

revoke all on function public.support_create(text,text,text,text,text,text,text,text), public.support_client(text), public.support_client_action(text,text,text), private.support_expire() from public, anon, authenticated;
grant execute on function public.support_create(text,text,text,text,text,text,text,text), public.support_client(text), public.support_client_action(text,text,text) to service_role;
revoke all on function public.support_tech_action(uuid,text), public.support_set_available(boolean) from public, anon;
grant execute on function public.support_tech_action(uuid,text), public.support_set_available(boolean) to authenticated;

insert into public.roles (id, code, label, permissions) values (7, 'technicien', 'Technicien assistance', '{assistance}') on conflict do nothing;
update public.roles set permissions = array_append(permissions, 'assistance') where code = 'admin' and not 'assistance' = any(permissions);
insert into public.site_settings (key, value, is_public) values ('assistance', '{"disponible": false}', true) on conflict do nothing;
select cron.schedule('expirer-assistance', '*/10 * * * *', 'select private.support_expire()');
