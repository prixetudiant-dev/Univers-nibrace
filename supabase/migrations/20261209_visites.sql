-- Nombre de visiteurs par jour. Aucune adresse IP ni identifiant n'est enregistré.
create table public.site_visits (jour date primary key, visiteurs integer not null default 0, nouveaux integer not null default 0);
alter table public.site_visits enable row level security;
revoke all on public.site_visits from anon, authenticated;
grant select on public.site_visits to authenticated;
create policy site_visits_read on public.site_visits for select to authenticated using (private.has_permission('statistiques'));

create function public.count_visit(p_nouveau boolean) returns void
language sql security definer set search_path to 'public' as $$
  insert into site_visits as v (jour, visiteurs, nouveaux) values ((now() at time zone 'Africa/Dakar')::date, 1, p_nouveau::int)
  on conflict (jour) do update set visiteurs = v.visiteurs + 1, nouveaux = v.nouveaux + excluded.nouveaux
$$;
revoke all on function public.count_visit(boolean) from public, anon, authenticated;
grant execute on function public.count_visit(boolean) to service_role;
