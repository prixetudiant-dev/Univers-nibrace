-- Programme revendeurs : comptes, commandes attribuées, commissions, retraits, messages.
-- N'ajoute que du nouveau : create_order et les autres fonctions de commande ne changent pas.

insert into public.site_settings (key, value, is_public)
values ('revendeurs', '{"actif":true,"taux":10,"jours":30,"retrait_min":5000}', true) on conflict (key) do nothing;
update public.roles set permissions = array_append(permissions, 'revendeurs') where code = 'admin' and not 'revendeurs' = any(permissions);

create table public.resellers (
  id uuid primary key references auth.users(id) on delete restrict,
  nom text not null, whatsapp text not null unique, email text not null, ville text not null, quartier text not null,
  code text not null unique check (code ~ '^[A-Z0-9]{4,16}$'),
  statut text not null default 'en_attente' check (statut in ('en_attente','actif','suspendu','refuse')),
  taux numeric(4,2) check (taux between 0 and 30), -- vide : taux standard
  motif text, conditions_at timestamptz not null default now(), cree_at timestamptz not null default now(),
  decide_at timestamptz, decide_par uuid
);
create table public.reseller_commissions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete restrict, -- une seule commission par commande
  reseller_id uuid not null references public.resellers(id) on delete restrict,
  eligible_fcfa integer not null check (eligible_fcfa >= 0), -- ordinateurs, avant remise
  base_fcfa integer not null default 0, taux numeric(4,2) not null, montant_fcfa integer not null default 0 check (montant_fcfa >= 0),
  ajuste boolean not null default false,
  statut text not null default 'en_attente' check (statut in ('en_attente','validee','disponible','annulee')),
  suspect text, controle text check (controle in ('ok','refus')),
  cree_at timestamptz not null default now(), maj_at timestamptz not null default now(), disponible_at timestamptz
);
create index on public.reseller_commissions (reseller_id, cree_at desc);
create table public.reseller_withdrawals (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null references public.resellers(id) on delete restrict,
  montant_fcfa integer not null check (montant_fcfa > 0),
  moyen text not null check (moyen in ('wave','orange_money','virement')),
  beneficiaire text not null, coordonnees text not null,
  statut text not null default 'en_attente' check (statut in ('en_attente','approuve','paye','refuse')),
  reference text, motif text, cree_at timestamptz not null default now(), traite_at timestamptz, traite_par uuid
);
create index on public.reseller_withdrawals (reseller_id, cree_at desc);
create table public.reseller_messages (
  id bigint generated always as identity primary key,
  reseller_id uuid not null references public.resellers(id) on delete cascade,
  titre text not null, message text not null, cree_at timestamptz not null default now()
);
create index on public.reseller_messages (reseller_id, cree_at desc);

-- Lecture seule : chacun voit ses lignes, l'équipe autorisée voit tout. Toute écriture passe par les fonctions.
do $$ declare t text; begin
  foreach t in array array['resellers','reseller_commissions','reseller_withdrawals','reseller_messages'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated using (private.has_permission(''revendeurs''))', t || '_equipe', t);
  end loop;
end $$;

create function private.reseller_reglage(p_cle text) returns integer language sql stable security definer set search_path to '' as $$
  select (value->>p_cle)::integer from public.site_settings where key = 'revendeurs' $$;
create function private.reseller_message(p_id uuid, p_titre text, p_message text) returns void language sql security definer set search_path to '' as $$
  insert into public.reseller_messages (reseller_id, titre, message) values (p_id, p_titre, p_message) $$;
create function private.reseller_f(n integer) returns text language sql immutable set search_path to '' as $$
  select replace(trim(to_char(n, 'FM999,999,999,999')), ',', ' ') || ' F' $$;
create function private.reseller_journal(p_action text, p_id text, p_avant jsonb, p_apres jsonb) returns void language sql security definer set search_path to '' as $$
  insert into public.audit_logs (actor_id, action, entity, entity_id, before, after) values (auth.uid(), p_action, 'revendeurs', p_id, p_avant, p_apres) $$;

-- Total des ordinateurs d'une commande (y compris ceux vendus à prix fixe). Tablettes, téléphones, accessoires : 0.
create function private.reseller_eligible(p_order uuid) returns integer language sql stable security definer set search_path to '' as $$
  select coalesce(sum(i.line_total_fcfa), 0)::int from public.order_items i join public.products p on p.id = i.product_id
   where i.order_id = p_order and p.category_id is distinct from 'ee69399b-96ce-43a0-9ffb-cc8f22328472'::uuid
     and (p.category_id in ('14179417-e660-4d1c-bae0-d6ce11bc5a3e','f60008f6-bed7-496c-a46b-f678690f7ed1','061f0090-d09e-4c32-9a7b-ef8b759f09f2',
            '43eed180-8d7b-4735-9ab3-c88707254a13','c4b50f6e-3861-460c-ac8b-bbd122b77417','fdeeb413-f0cd-4170-af86-6ea8b5a6dd41','3efd6d2a-b45f-496b-baa8-cf540cfdbca2')
          or nullif(trim(p.processor), '') is not null) $$;

-- Remet la commission en accord avec la commande (état, paiement, remise).
create function private.reseller_sync(p_order uuid) returns void language plpgsql security definer set search_path to '' as $$
declare c public.reseller_commissions; o public.orders; v_base int; v_montant int; v_statut text;
begin
  select * into c from public.reseller_commissions where order_id = p_order for update;
  if not found then return; end if;
  select * into o from public.orders where id = p_order;
  v_base := case when o.subtotal_fcfa > 0 then floor(c.eligible_fcfa::numeric * (o.subtotal_fcfa - o.discount_fcfa) / o.subtotal_fcfa) else 0 end;
  v_montant := case when c.ajuste then c.montant_fcfa else floor(v_base * c.taux / 100) end;
  v_statut := case
    when o.status in ('annulee','remboursee') or c.controle = 'refus' then 'annulee'
    when o.status = 'livree' and o.paid_at is not null and (c.suspect is null or c.controle = 'ok') then 'disponible'
    when o.status in ('payee','en_preparation','expediee','livree') then 'validee'
    else 'en_attente' end;
  update public.reseller_commissions set base_fcfa = v_base, montant_fcfa = v_montant, statut = v_statut, maj_at = now(),
         disponible_at = case when v_statut = 'disponible' then coalesce(disponible_at, now()) end where id = c.id;
  if v_statut = c.statut or v_montant = 0 then return; end if;
  if v_statut = 'validee' and c.statut = 'en_attente' then
    perform private.reseller_message(c.reseller_id, 'Commande confirmée', format('La commande %s est confirmée. Votre commission de %s est validée : elle sera disponible après la livraison et le paiement complet.', o.order_number, private.reseller_f(v_montant)));
  elsif v_statut = 'disponible' then
    perform private.reseller_message(c.reseller_id, 'Commission disponible', format('Commande %s livrée et payée : %s sont disponibles pour un retrait.', o.order_number, private.reseller_f(v_montant)));
  elsif v_statut = 'annulee' then
    perform private.reseller_message(c.reseller_id, 'Commission annulée', format('La commission de la commande %s est annulée (%s).', o.order_number,
      case when c.controle = 'refus' then 'vente refusée après vérification' when o.status = 'remboursee' then 'retour ou remboursement' else 'commande annulée' end));
  end if;
end $$;
create function private.reseller_on_order() returns trigger language plpgsql security definer set search_path to '' as $$
begin perform private.reseller_sync(new.id); return null; end $$;
create trigger orders_reseller_sync after update of status, paid_at, subtotal_fcfa, discount_fcfa, total_fcfa on public.orders
  for each row execute function private.reseller_on_order();

-- Site public (clé secrète du serveur seulement) -------------------------------------------------
create function public.reseller_code(p_code text) returns text language sql stable security definer set search_path to '' as $$
  select r.code from public.resellers r where r.code = upper(trim(p_code)) and r.statut = 'actif'
    and coalesce((select (value->>'actif')::boolean from public.site_settings where key = 'revendeurs'), false) $$;

create function public.reseller_register(p_user uuid, p_nom text, p_whatsapp text, p_email text, p_ville text, p_quartier text) returns text
language plpgsql security definer set search_path to '' as $$
declare v_base text; v_code text; n int := 0;
begin
  if (select count(*) from public.resellers where cree_at > now() - interval '1 hour') >= 20 then raise exception 'TROP_DE_DEMANDES'; end if;
  if exists (select 1 from public.resellers where whatsapp = p_whatsapp) then raise exception 'NUMERO_DEJA_INSCRIT'; end if;
  v_base := left(regexp_replace(upper(extensions.unaccent(split_part(trim(p_nom), ' ', 1))), '[^A-Z]', '', 'g'), 10);
  if length(v_base) < 2 then v_base := 'UN'; end if;
  loop
    n := n + 1;
    v_code := v_base || (10 + floor(random() * case when n < 10 then 90 else 99990 end))::int;
    exit when not exists (select 1 from public.resellers where code = v_code);
    if n > 50 then raise exception 'CODE_IMPOSSIBLE'; end if;
  end loop;
  insert into public.resellers (id, nom, whatsapp, email, ville, quartier, code) values (p_user, p_nom, p_whatsapp, p_email, p_ville, p_quartier, v_code);
  perform private.reseller_message(p_user, 'Inscription reçue', 'Votre demande est bien enregistrée. Nous la vérifions, puis votre code et votre lien seront activés.');
  insert into public.notifications (type, title, link) values ('nouveau_revendeur', 'Nouveau revendeur : ' || p_nom, '/equipe/revendeurs/' || p_user);
  return v_code;
end $$;

-- Commande passée avec un code : commande normale sans remise étudiante, puis attribution au revendeur.
create function public.create_order_reseller(p_full_name text, p_phone text, p_address text, p_items jsonb, p_code text) returns public.orders
language plpgsql security definer set search_path to '' as $$
declare r public.resellers; o public.orders; v_suspect text; v_eligible int;
begin
  select * into r from public.resellers where code = public.reseller_code(p_code);
  if not found then raise exception 'CODE_INCONNU'; end if;
  o := public.create_order(p_full_name => p_full_name, p_phone => p_phone, p_address => p_address, p_channel => 'whatsapp', p_items => p_items, p_student => false);
  v_eligible := private.reseller_eligible(o.id);
  v_suspect := concat_ws(' ; ',
    case when o.shipping_phone = r.whatsapp then 'même numéro que le revendeur' end,
    case when lower(extensions.unaccent(regexp_replace(trim(o.shipping_name), '\s+', ' ', 'g'))) = lower(extensions.unaccent(regexp_replace(trim(r.nom), '\s+', ' ', 'g'))) then 'même nom que le revendeur' end,
    case when exists (select 1 from public.resellers x where x.whatsapp = o.shipping_phone and x.id <> r.id) then 'le client est aussi revendeur' end,
    case when (select count(*) from public.reseller_commissions c join public.orders y on y.id = c.order_id
                where c.reseller_id = r.id and y.shipping_phone = o.shipping_phone and c.cree_at > now() - interval '30 days') >= 2 then 'client déjà venu plusieurs fois en 30 jours' end);
  insert into public.reseller_commissions (order_id, reseller_id, eligible_fcfa, taux, suspect)
  values (o.id, r.id, v_eligible, coalesce(r.taux, private.reseller_reglage('taux')), nullif(v_suspect, ''));
  perform private.reseller_sync(o.id);
  perform private.reseller_message(r.id, 'Nouvelle vente enregistrée', format('Commande %s de %s passée avec votre code. %s', o.order_number, private.reseller_f(o.total_fcfa),
    case when v_eligible > 0 then 'Commission prévue : ' || private.reseller_f((select montant_fcfa from public.reseller_commissions where order_id = o.id)) || '.'
         else 'Pas de commission : elle ne concerne que les ordinateurs.' end));
  if v_suspect <> '' then
    insert into public.notifications (type, title, link) values ('vente_a_verifier', 'Vente revendeur à vérifier ' || o.order_number, '/equipe/revendeurs/' || r.id);
  end if;
  return o;
end $$;

-- Chiffres d'un revendeur (interne) ---------------------------------------------------------------
create function private.reseller_chiffres(p_id uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  with c as (select c.*, o.customer_id, o.total_fcfa, o.status from public.reseller_commissions c join public.orders o on o.id = c.order_id where c.reseller_id = p_id),
       w as (select * from public.reseller_withdrawals where reseller_id = p_id)
  select jsonb_build_object(
    'clients', (select count(distinct customer_id) from c where statut <> 'annulee'),
    'commandes', (select count(*) from c),
    'commandes_attente', (select count(*) from c where statut = 'en_attente'),
    'commandes_validees', (select count(*) from c where statut in ('validee','disponible')),
    'attente', (select coalesce(sum(montant_fcfa), 0) from c where statut in ('en_attente','validee')),
    'gains', (select coalesce(sum(montant_fcfa), 0) from c where statut = 'disponible'),
    'retraits_en_cours', (select coalesce(sum(montant_fcfa), 0) from w where statut in ('en_attente','approuve')),
    'paye', (select coalesce(sum(montant_fcfa), 0) from w where statut = 'paye'),
    'disponible', (select coalesce(sum(montant_fcfa), 0) from c where statut = 'disponible') - (select coalesce(sum(montant_fcfa), 0) from w where statut <> 'refuse'),
    'ca', (select coalesce(sum(total_fcfa), 0) from c where statut in ('validee','disponible')),
    'a_verifier', (select count(*) from c where suspect is not null and controle is null and statut <> 'annulee')) $$;

-- Espace revendeur --------------------------------------------------------------------------------
create function public.reseller_me() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('nom', r.nom, 'code', case when r.statut = 'actif' then r.code end, 'statut', r.statut, 'motif', r.motif, 'whatsapp', r.whatsapp,
    'taux', coalesce(r.taux, private.reseller_reglage('taux')), 'retrait_min', private.reseller_reglage('retrait_min'),
    'chiffres', private.reseller_chiffres(r.id),
    'mois', (select jsonb_agg(jsonb_build_object('mois', to_char(m, 'YYYY-MM'),
        'ventes', (select count(*) from public.reseller_commissions c where c.reseller_id = r.id and c.statut <> 'annulee' and date_trunc('month', c.cree_at at time zone 'Africa/Dakar') = m),
        'commissions', (select coalesce(sum(c.montant_fcfa), 0) from public.reseller_commissions c where c.reseller_id = r.id and c.statut <> 'annulee' and date_trunc('month', c.cree_at at time zone 'Africa/Dakar') = m)) order by m)
      from generate_series(date_trunc('month', now() at time zone 'Africa/Dakar') - interval '5 months', date_trunc('month', now() at time zone 'Africa/Dakar'), interval '1 month') m),
    'ventes', (select coalesce(jsonb_agg(v order by v.cree_at desc), '[]') from (select o.order_number numero, o.status commande, o.total_fcfa total, c.montant_fcfa montant, c.statut, c.taux, c.cree_at,
        c.suspect is not null and c.controle is null verification from public.reseller_commissions c join public.orders o on o.id = c.order_id where c.reseller_id = r.id order by c.cree_at desc limit 100) v),
    'retraits', (select coalesce(jsonb_agg(w order by w.cree_at desc), '[]') from (select montant_fcfa montant, moyen, statut, reference, motif, cree_at from public.reseller_withdrawals where reseller_id = r.id order by cree_at desc limit 50) w),
    'messages', (select coalesce(jsonb_agg(x order by x.cree_at desc), '[]') from (select titre, message, cree_at from public.reseller_messages where reseller_id = r.id order by cree_at desc, id desc limit 15) x))
  from public.resellers r where r.id = auth.uid() $$;

create function public.reseller_withdraw(p_montant integer, p_moyen text, p_beneficiaire text, p_coordonnees text) returns void
language plpgsql security definer set search_path to '' as $$
declare r public.resellers;
begin
  select * into r from public.resellers where id = auth.uid() for update; -- une demande à la fois
  if not found or r.statut <> 'actif' then raise exception 'COMPTE_INACTIF'; end if;
  if p_moyen is null or p_moyen not in ('wave','orange_money','virement') then raise exception 'MOYEN_INVALIDE'; end if;
  if length(trim(coalesce(p_beneficiaire, ''))) not between 2 and 100 or length(trim(coalesce(p_coordonnees, ''))) not between 6 and 60 then raise exception 'COORDONNEES_INVALIDES'; end if;
  if p_montant is null or p_montant < private.reseller_reglage('retrait_min') then raise exception 'MONTANT_MINIMUM'; end if;
  if p_montant > (private.reseller_chiffres(r.id)->>'disponible')::bigint then raise exception 'SOLDE_INSUFFISANT'; end if;
  insert into public.reseller_withdrawals (reseller_id, montant_fcfa, moyen, beneficiaire, coordonnees) values (r.id, p_montant, p_moyen, trim(p_beneficiaire), trim(p_coordonnees));
  insert into public.notifications (type, title, link) values ('retrait_revendeur', 'Retrait demandé : ' || r.nom, '/equipe/revendeurs/' || r.id);
end $$;

-- Espace équipe (droit « revendeurs ») ------------------------------------------------------------
create function private.reseller_exiger() returns void language plpgsql stable security definer set search_path to '' as $$
begin if not private.has_permission('revendeurs') then raise exception 'NON_AUTORISE'; end if; end $$;

create function public.resellers_list() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  perform private.reseller_exiger();
  return (select coalesce(jsonb_agg(to_jsonb(r) || private.reseller_chiffres(r.id) order by r.cree_at desc), '[]') from public.resellers r);
end $$;

create function public.reseller_decide(p_id uuid, p_statut text, p_motif text default null) returns void language plpgsql security definer set search_path to '' as $$
declare r public.resellers; v_motif text := nullif(trim(p_motif), '');
begin
  perform private.reseller_exiger();
  select * into r from public.resellers where id = p_id for update;
  if not found then raise exception 'INTROUVABLE'; end if;
  if not ((r.statut = 'en_attente' and p_statut in ('actif','refuse')) or (r.statut = 'actif' and p_statut = 'suspendu') or (r.statut in ('suspendu','refuse') and p_statut = 'actif')) then raise exception 'DEJA_TRAITE'; end if;
  if p_statut in ('refuse','suspendu') and v_motif is null then raise exception 'MOTIF_OBLIGATOIRE'; end if;
  update public.resellers set statut = p_statut, motif = case when p_statut = 'actif' then null else v_motif end, decide_at = now(), decide_par = auth.uid() where id = p_id;
  perform private.reseller_journal('revendeur_' || p_statut, p_id::text, jsonb_build_object('statut', r.statut), jsonb_build_object('statut', p_statut, 'motif', v_motif));
  perform private.reseller_message(p_id, case p_statut when 'actif' then 'Compte activé' when 'refuse' then 'Demande refusée' else 'Compte suspendu' end,
    case p_statut when 'actif' then format('Votre compte revendeur est actif. Votre code : %s. Partagez votre lien pour commencer.', r.code) else 'Motif : ' || v_motif end);
end $$;

create function public.reseller_set_rate(p_id uuid, p_taux numeric, p_motif text) returns void language plpgsql security definer set search_path to '' as $$
declare v_avant numeric;
begin
  perform private.reseller_exiger();
  if p_taux is not null and p_taux not between 0 and 30 then raise exception 'TAUX_INVALIDE'; end if;
  if nullif(trim(p_motif), '') is null then raise exception 'MOTIF_OBLIGATOIRE'; end if;
  select taux into v_avant from public.resellers where id = p_id for update;
  if not found then raise exception 'INTROUVABLE'; end if;
  update public.resellers set taux = p_taux where id = p_id;
  perform private.reseller_journal('revendeur_taux', p_id::text, jsonb_build_object('taux', v_avant), jsonb_build_object('taux', p_taux, 'motif', trim(p_motif)));
end $$;

create function public.reseller_adjust(p_commission uuid, p_montant integer, p_motif text) returns void language plpgsql security definer set search_path to '' as $$
declare c public.reseller_commissions;
begin
  perform private.reseller_exiger();
  if nullif(trim(p_motif), '') is null then raise exception 'MOTIF_OBLIGATOIRE'; end if;
  select * into c from public.reseller_commissions where id = p_commission for update;
  if not found then raise exception 'INTROUVABLE'; end if;
  if c.statut = 'annulee' then raise exception 'COMMISSION_ANNULEE'; end if;
  if p_montant is null or p_montant not between 0 and c.base_fcfa then raise exception 'MONTANT_INVALIDE'; end if;
  update public.reseller_commissions set montant_fcfa = p_montant, ajuste = true, maj_at = now() where id = c.id;
  perform private.reseller_journal('commission_modifiee', c.id::text, jsonb_build_object('montant', c.montant_fcfa), jsonb_build_object('montant', p_montant, 'motif', trim(p_motif)));
end $$;

create function public.reseller_verify(p_commission uuid, p_ok boolean) returns void language plpgsql security definer set search_path to '' as $$
declare c public.reseller_commissions;
begin
  perform private.reseller_exiger();
  select * into c from public.reseller_commissions where id = p_commission for update;
  if not found or c.suspect is null or c.controle is not null then raise exception 'DEJA_TRAITE'; end if;
  update public.reseller_commissions set controle = case when p_ok then 'ok' else 'refus' end where id = c.id;
  perform private.reseller_sync(c.order_id);
  perform private.reseller_journal(case when p_ok then 'vente_acceptee' else 'vente_refusee' end, c.id::text, null, jsonb_build_object('alerte', c.suspect));
end $$;

create function public.reseller_process(p_id uuid, p_statut text, p_reference text default null, p_motif text default null) returns void language plpgsql security definer set search_path to '' as $$
declare w public.reseller_withdrawals; v_ref text := nullif(trim(p_reference), ''); v_motif text := nullif(trim(p_motif), '');
begin
  perform private.reseller_exiger();
  select * into w from public.reseller_withdrawals where id = p_id for update;
  if not found then raise exception 'INTROUVABLE'; end if;
  if not ((w.statut = 'en_attente' and p_statut in ('approuve','refuse')) or (w.statut = 'approuve' and p_statut in ('paye','refuse'))) then raise exception 'DEJA_TRAITE'; end if;
  if p_statut = 'paye' and v_ref is null then raise exception 'REFERENCE_OBLIGATOIRE'; end if;
  if p_statut = 'refuse' and v_motif is null then raise exception 'MOTIF_OBLIGATOIRE'; end if;
  -- un remboursement a pu réduire le solde depuis la demande (les retraits en cours sont déjà déduits)
  if p_statut <> 'refuse' and (private.reseller_chiffres(w.reseller_id)->>'disponible')::bigint < 0 then raise exception 'SOLDE_INSUFFISANT'; end if;
  update public.reseller_withdrawals set statut = p_statut, reference = coalesce(v_ref, reference), motif = v_motif, traite_at = now(), traite_par = auth.uid() where id = p_id;
  perform private.reseller_journal('retrait_' || p_statut, p_id::text, jsonb_build_object('statut', w.statut), jsonb_build_object('statut', p_statut, 'montant', w.montant_fcfa, 'reference', v_ref, 'motif', v_motif));
  perform private.reseller_message(w.reseller_id, case p_statut when 'approuve' then 'Retrait accepté' when 'paye' then 'Paiement effectué' else 'Retrait refusé' end,
    case p_statut when 'approuve' then format('Votre retrait de %s est accepté. Le paiement arrive.', private.reseller_f(w.montant_fcfa))
      when 'paye' then format('Votre retrait de %s est payé. Référence : %s.', private.reseller_f(w.montant_fcfa), v_ref)
      else format('Votre retrait de %s est refusé. Motif : %s. Le montant reste dans votre solde.', private.reseller_f(w.montant_fcfa), v_motif) end);
end $$;

create function public.resellers_settings(p_actif boolean, p_taux integer, p_jours integer, p_retrait_min integer) returns void language plpgsql security definer set search_path to '' as $$
declare v_avant jsonb; v_apres jsonb;
begin
  perform private.reseller_exiger();
  if p_actif is null or p_taux is null or p_jours is null or p_retrait_min is null or p_taux not between 0 and 30 or p_jours not between 1 and 90 or p_retrait_min not between 500 and 1000000 then raise exception 'REGLAGE_INVALIDE'; end if;
  v_apres := jsonb_build_object('actif', p_actif, 'taux', p_taux, 'jours', p_jours, 'retrait_min', p_retrait_min);
  select value into v_avant from public.site_settings where key = 'revendeurs' for update;
  update public.site_settings set value = v_apres, updated_by = auth.uid(), updated_at = now() where key = 'revendeurs';
  perform private.reseller_journal('revendeurs_reglages', 'reglages', v_avant, v_apres);
end $$;

-- Commandes : paiement reçu à la main, retour ou remboursement (droit « commandes ») -------------
create function public.mark_order_paid(p_order_id uuid, p_moyen text) returns void language plpgsql security definer set search_path to '' as $$
declare o public.orders;
begin
  if not private.has_permission('commandes') then raise exception 'NON_AUTORISE'; end if;
  if p_moyen is null or p_moyen not in ('especes','wave','orange_money','virement') then raise exception 'MOYEN_INVALIDE'; end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'COMMANDE_INTROUVABLE'; end if;
  if o.status not in ('en_preparation','expediee','livree') then raise exception 'TRANSITION_INTERDITE'; end if;
  if o.paid_at is not null then raise exception 'DEJA_PAYEE'; end if;
  update public.orders set paid_at = now(), payment_status = 'reussi', payment_provider = p_moyen, updated_at = now() where id = p_order_id;
  insert into public.audit_logs (actor_id, action, entity, entity_id, after) values (auth.uid(), 'paiement_recu', 'orders', p_order_id::text, jsonb_build_object('moyen', p_moyen, 'total_fcfa', o.total_fcfa));
end $$;

create function public.refund_order(p_order_id uuid, p_reason text, p_restock boolean) returns void language plpgsql security definer set search_path to '' as $$
declare o public.orders; r record; v_product public.products;
begin
  if not private.has_permission('commandes') then raise exception 'NON_AUTORISE'; end if;
  if nullif(trim(p_reason), '') is null then raise exception 'MOTIF_OBLIGATOIRE'; end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'COMMANDE_INTROUVABLE'; end if;
  if o.status not in ('expediee','livree') then raise exception 'TRANSITION_INTERDITE'; end if; -- avant l'envoi : annulation
  if p_restock then
    for r in select product_id, quantity from public.order_items where order_id = p_order_id order by product_id loop
      update public.products set stock_quantity = stock_quantity + r.quantity where id = r.product_id returning * into v_product;
      insert into public.stock_movements (product_id, type, quantity, order_id, reason, stock_after, reserved_after, created_by)
      values (r.product_id, 'retour', r.quantity, p_order_id, 'Retour : ' || trim(p_reason), v_product.stock_quantity, v_product.reserved_quantity, auth.uid());
    end loop;
  end if;
  update public.customers set total_spent_fcfa = greatest(total_spent_fcfa - o.total_fcfa, 0), orders_count = greatest(orders_count - 1, 0) where id = o.customer_id;
  update public.orders set status = 'remboursee', delivery_status = 'retournee', payment_status = case when o.paid_at is not null then 'rembourse'::public.payment_status else payment_status end,
         updated_at = now(), internal_note = concat_ws(E'\n', internal_note, 'Retour ou remboursement : ' || trim(p_reason)) where id = p_order_id;
  insert into public.audit_logs (actor_id, action, entity, entity_id, after) values (auth.uid(), 'commande_remboursee', 'orders', p_order_id::text,
    jsonb_build_object('motif', trim(p_reason), 'remis_en_stock', p_restock, 'etait_payee', o.paid_at is not null));
end $$;

-- Droits d'exécution ------------------------------------------------------------------------------
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'private' and p.proname like 'reseller\_%')
       or (n.nspname = 'public' and (p.proname like 'reseller%' or p.proname in ('create_order_reseller','mark_order_paid','refund_order'))) loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('reseller_code','reseller_register','create_order_reseller') loop
    execute format('grant execute on function %s to service_role', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('reseller_me','reseller_withdraw','resellers_list','reseller_decide','reseller_set_rate',
      'reseller_adjust','reseller_verify','reseller_process','resellers_settings','mark_order_paid','refund_order') loop
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
