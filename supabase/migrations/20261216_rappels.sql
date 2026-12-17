-- Rappels clients : email, WhatsApp et notifications du navigateur, uniquement avec l'accord du client.
-- Rien n'est envoyé tant que le réglage « rappels » n'est pas activé dans UN Gestion.

-- Un contact = un navigateur qui s'est inscrit. Le jeton (secret) sert de lien entre le navigateur et ce contact,
-- et aux liens « gérer mes rappels / me désinscrire ».
create table public.rappel_contacts (
  id uuid primary key default gen_random_uuid(),
  jeton text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  nom text check (char_length(nom) between 1 and 60),
  email text check (char_length(email) <= 120 and email ~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$'),
  email_confirme_at timestamptz,
  whatsapp text check (whatsapp ~ '^\+2217[05678][0-9]{7}$'),
  push_endpoint text check (char_length(push_endpoint) <= 800 and push_endpoint like 'https://%'),
  push_p256dh text check (char_length(push_p256dh) <= 120),
  push_auth text check (char_length(push_auth) <= 40),
  nouveautes boolean not null default true,
  promos boolean not null default true,
  source text check (char_length(source) <= 30),
  consentement_at timestamptz not null default now(),
  desinscrit_at timestamptz,
  cree_at timestamptz not null default now(),
  maj_at timestamptz not null default now()
);
create index on public.rappel_contacts (lower(email)) where email is not null;

-- « Me prévenir » sur un produit : baisse de prix ou retour en stock.
create table public.rappel_suivis (
  contact_id uuid not null references public.rappel_contacts on delete cascade,
  product_id uuid not null references public.products on delete cascade,
  prix_reference integer not null,
  en_stock boolean not null,
  cree_at timestamptz not null default now(),
  primary key (contact_id, product_id)
);

-- Panier des contacts inscrits (copie du panier du navigateur) pour le rappel « panier abandonné ».
create table public.rappel_paniers (
  contact_id uuid primary key references public.rappel_contacts on delete cascade,
  articles jsonb not null,
  maj_at timestamptz not null default now(),
  rappele_at timestamptz
);

-- Promos envoyées depuis UN Gestion.
create table public.rappel_campagnes (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (char_length(titre) between 3 and 80),
  message text not null check (char_length(message) between 3 and 300),
  lien text not null default '/' check (char_length(lien) <= 200 and lien ~ '^/[A-Za-z0-9/_?=&.%-]*$'),
  canaux text[] not null default '{email,whatsapp,push}' check (canaux <@ '{email,whatsapp,push}' and cardinality(canaux) > 0),
  cree_par uuid default auth.uid(),
  cree_at timestamptz not null default now(),
  preparee_at timestamptz
);

-- File d'envoi et historique. La clé évite d'envoyer deux fois le même message.
create table public.rappel_envois (
  id bigint generated always as identity primary key,
  contact_id uuid not null references public.rappel_contacts on delete cascade,
  canal text not null check (canal in ('email', 'whatsapp', 'push')),
  motif text not null check (motif in ('bienvenue', 'panier', 'nouveautes', 'prix', 'stock', 'campagne')),
  cle text not null,
  titre text not null,
  message text not null,
  lien text not null default '/',
  statut text not null default 'a_envoyer' check (statut in ('a_envoyer', 'en_cours', 'envoye', 'echec')),
  essais smallint not null default 0,
  erreur text,
  cree_at timestamptz not null default now(),
  envoye_at timestamptz,
  unique (contact_id, canal, motif, cle)
);
create index on public.rappel_envois (statut, id) where statut in ('a_envoyer', 'en_cours');
create index on public.rappel_envois (cree_at);

alter table public.rappel_contacts enable row level security;
alter table public.rappel_suivis enable row level security;
alter table public.rappel_paniers enable row level security;
alter table public.rappel_campagnes enable row level security;
alter table public.rappel_envois enable row level security;
revoke all on public.rappel_contacts, public.rappel_suivis, public.rappel_paniers, public.rappel_campagnes, public.rappel_envois from anon, authenticated;
grant select, insert on public.rappel_campagnes to authenticated;
create policy rappel_campagnes_lire on public.rappel_campagnes for select to authenticated using (private.has_permission('promotions'));
create policy rappel_campagnes_creer on public.rappel_campagnes for insert to authenticated
  with check (private.has_permission('promotions') and cree_par = auth.uid() and preparee_at is null);

-- Réglages : « rappels » (privé) et « rappels_public » (le site affiche les boutons seulement si actif).
insert into public.site_settings (key, value, is_public) values
  ('rappels', '{"actif": false, "panier_heures": 3, "email_expediteur": "", "whatsapp_url": "", "whatsapp_entete": "Authorization", "whatsapp_modele": "rappel_univers_nibrace", "whatsapp_langue": "fr"}'::jsonb, false),
  ('rappels_public', '{"actif": false}'::jsonb, true)
on conflict (key) do nothing;

-- Secret partagé entre la tâche planifiée et le site (sert aussi à fabriquer les clés des notifications).
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'rappels_secret', 'Rappels clients : tâche planifiée et notifications')
where not exists (select 1 from vault.secrets where name = 'rappels_secret');

-- Canaux utilisables d'un contact (email seulement après confirmation).
create view private.rappel_destinataires with (security_invoker = true) as
select distinct on (canal, adresse) c.id as contact_id, x.canal, x.adresse, c.nouveautes, c.promos
from public.rappel_contacts c
cross join lateral (values
  ('email', case when c.email_confirme_at is not null then lower(c.email) end),
  ('whatsapp', c.whatsapp),
  ('push', c.push_endpoint)) x(canal, adresse)
where c.desinscrit_at is null and x.adresse is not null
order by canal, adresse, c.maj_at desc;
revoke all on private.rappel_destinataires from public, anon, authenticated;

create function private.rappel_prix(p public.products) returns integer language sql immutable as $$ select coalesce(p.promo_price_fcfa, p.price_fcfa) $$;
create function private.rappel_fcfa(n integer) returns text language sql immutable as $$ select replace(to_char(n, 'FM999G999G999'), ',', ' ') || ' F' $$;

-- Inscription ou mise à jour depuis le site (appelée par le serveur du site seulement).
create function public.rappels_abonner(p_jeton text, p_nom text, p_email text, p_whatsapp text, p_push jsonb, p_nouveautes boolean, p_promos boolean, p_source text)
returns table (jeton text, email_a_confirmer boolean)
language plpgsql security definer set search_path to '' as $$
declare
  c public.rappel_contacts;
  v_email text := nullif(lower(trim(p_email)), '');
  v_endpoint text := nullif(p_push->>'endpoint', '');
begin
  if v_email is null and p_whatsapp is null and v_endpoint is null and p_jeton is null then raise exception 'AUCUN_CANAL'; end if;
  select * into c from public.rappel_contacts r where r.jeton = p_jeton;
  if c.id is null then
    if (select count(*) from public.rappel_contacts where cree_at > now() - interval '1 hour') >= 300 then raise exception 'TROP_DE_DEMANDES'; end if;
    insert into public.rappel_contacts (source) values (left(p_source, 30)) returning * into c;
  end if;
  update public.rappel_contacts r set
    nom = coalesce(nullif(trim(p_nom), ''), r.nom),
    email = coalesce(v_email, r.email),
    email_confirme_at = case when v_email is null or v_email = r.email then r.email_confirme_at
      else (select max(o.email_confirme_at) from public.rappel_contacts o where lower(o.email) = v_email and o.desinscrit_at is null) end,
    whatsapp = coalesce(p_whatsapp, r.whatsapp),
    push_endpoint = coalesce(v_endpoint, r.push_endpoint),
    push_p256dh = case when v_endpoint is null then r.push_p256dh else p_push->>'p256dh' end,
    push_auth = case when v_endpoint is null then r.push_auth else p_push->>'auth' end,
    nouveautes = coalesce(p_nouveautes, r.nouveautes),
    promos = coalesce(p_promos, r.promos),
    desinscrit_at = null, consentement_at = case when r.desinscrit_at is null then r.consentement_at else now() end,
    maj_at = now()
  where r.id = c.id returning * into c;
  -- Messages de bienvenue (un par adresse) ; l'email contient le lien de confirmation.
  insert into public.rappel_envois (contact_id, canal, motif, cle, titre, message, lien)
  select c.id, b.canal, 'bienvenue', b.cle, 'Bienvenue chez Univers Nibrace', b.message, '/rappels'
  from (values
    ('email', 'email:' || c.email, 'Confirmez votre adresse pour recevoir nos nouveautés et nos promos.', c.email is not null and c.email_confirme_at is null),
    ('whatsapp', 'wa:' || c.whatsapp, 'Vous recevrez ici nos nouveautés, nos promos et vos rappels. Prix étudiant, la qualité au meilleur prix.', c.whatsapp is not null),
    ('push', 'push:' || md5(coalesce(c.push_endpoint, '')), 'Les notifications sont activées sur cet appareil.', c.push_endpoint is not null)) b(canal, cle, message, ok)
  where b.ok
    and not exists (select 1 from public.rappel_envois e join public.rappel_contacts o on o.id = e.contact_id
      where e.motif = 'bienvenue' and e.cle = b.cle and e.cree_at > now() - interval '1 day')
  on conflict do nothing;
  return query select c.jeton, c.email is not null and c.email_confirme_at is null;
end $$;

-- État du contact pour la page « Mes rappels » (adresses masquées).
create function public.rappels_etat(p_jeton text) returns jsonb
language sql security definer set search_path to '' stable as $$
  select jsonb_build_object(
    'nom', nom,
    'email', case when email is null then null else left(email, 2) || '•••' || substr(email, strpos(email, '@')) end,
    'email_confirme', email_confirme_at is not null,
    'whatsapp', case when whatsapp is null then null else '••• ' || right(whatsapp, 4) end,
    'push', push_endpoint is not null, 'nouveautes', nouveautes, 'promos', promos,
    'suivis', (select count(*) from public.rappel_suivis s where s.contact_id = c.id))
  from public.rappel_contacts c where jeton = p_jeton and desinscrit_at is null
$$;

create function public.rappels_confirmer(p_jeton text) returns boolean
language sql security definer set search_path to '' as $$
  update public.rappel_contacts set email_confirme_at = coalesce(email_confirme_at, now()), maj_at = now()
  where jeton = p_jeton and email is not null and desinscrit_at is null returning true
$$;

-- Désinscription : les adresses, les suivis et le panier sont effacés.
create function public.rappels_desinscrire(p_jeton text) returns boolean
language plpgsql security definer set search_path to '' as $$
declare v uuid;
begin
  update public.rappel_contacts set desinscrit_at = now(), email = null, email_confirme_at = null, whatsapp = null,
    push_endpoint = null, push_p256dh = null, push_auth = null, nom = null, maj_at = now()
  where jeton = p_jeton returning id into v;
  if v is null then return false; end if;
  delete from public.rappel_suivis where contact_id = v;
  delete from public.rappel_paniers where contact_id = v;
  delete from public.rappel_envois where contact_id = v and statut in ('a_envoyer', 'en_cours');
  return true;
end $$;

create function public.rappels_suivre(p_jeton text, p_produit uuid) returns boolean
language plpgsql security definer set search_path to '' as $$
declare c uuid; p public.products;
begin
  select id into c from public.rappel_contacts where jeton = p_jeton and desinscrit_at is null;
  select * into p from public.products where id = p_produit and status = 'publie';
  if c is null or p.id is null then return false; end if;
  if (select count(*) from public.rappel_suivis where contact_id = c) >= 30 then raise exception 'TROP_DE_SUIVIS'; end if;
  insert into public.rappel_suivis (contact_id, product_id, prix_reference, en_stock)
  values (c, p.id, private.rappel_prix(p), p.available_quantity > 0)
  on conflict (contact_id, product_id) do update set prix_reference = excluded.prix_reference, en_stock = excluded.en_stock;
  return true;
end $$;

-- Copie du panier : liste de { product_id, quantity } ; vide = panier supprimé (commande passée ou vidé).
create function public.rappels_panier(p_jeton text, p_articles jsonb) returns boolean
language plpgsql security definer set search_path to '' as $$
declare c uuid; a jsonb;
begin
  select id into c from public.rappel_contacts where jeton = p_jeton and desinscrit_at is null;
  if c is null then return false; end if;
  if jsonb_typeof(p_articles) <> 'array' or jsonb_array_length(p_articles) > 20 then raise exception 'PANIER_INVALIDE'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('product_id', (x->>'product_id')::uuid, 'quantity', least(greatest((x->>'quantity')::int, 1), 5))), '[]')
    into a from jsonb_array_elements(p_articles) x;
  if jsonb_array_length(a) = 0 then delete from public.rappel_paniers where contact_id = c; return true; end if;
  insert into public.rappel_paniers (contact_id, articles) values (c, a)
  on conflict (contact_id) do update set articles = excluded.articles, maj_at = now(), rappele_at = null
    where public.rappel_paniers.articles is distinct from excluded.articles;
  return true;
end $$;

-- Prépare les messages : panier abandonné, baisse de prix, retour en stock, nouveautés du jour, promos.
-- Les messages publicitaires partent entre 9 h et 20 h (heure de Dakar), au plus un par jour et par adresse.
create function public.rappels_preparer() returns integer
language plpgsql security definer set search_path to '' as $$
declare
  s jsonb := (select value from public.site_settings where key = 'rappels');
  h integer := extract(hour from now() at time zone 'Africa/Dakar');
  jour text := to_char(now() at time zone 'Africa/Dakar', 'YYYY-MM-DD');
  n integer := 0; k integer;
  camp record; neuf record;
begin
  if not coalesce((s->>'actif')::boolean, false) then return 0; end if;
  -- Envois bloqués (site injoignable) : on les remet dans la file.
  update public.rappel_envois set statut = 'a_envoyer' where statut = 'en_cours' and cree_at < now() - interval '30 minutes' and essais < 3;
  update public.rappel_envois set statut = 'echec', erreur = coalesce(erreur, 'abandonné') where statut in ('a_envoyer', 'en_cours') and cree_at < now() - interval '3 days';
  if h < 9 or h >= 20 then return 0; end if;

  -- Retour en stock et baisse de prix.
  with t as (
    select sv.contact_id, p.id, p.name, p.slug, private.rappel_prix(p) as prix, sv.prix_reference, p.available_quantity > 0 as dispo, sv.en_stock,
      case when not sv.en_stock and p.available_quantity > 0 then 'stock' when p.available_quantity > 0 and private.rappel_prix(p) < sv.prix_reference then 'prix' end as motif
    from public.rappel_suivis sv join public.products p on p.id = sv.product_id and p.status = 'publie'
  ), ins as (
    insert into public.rappel_envois (contact_id, canal, motif, cle, titre, message, lien)
    select t.contact_id, d.canal, t.motif, t.id || ':' || jour,
      case t.motif when 'stock' then 'De retour en stock' else 'Le prix a baissé' end,
      case t.motif when 'stock' then t.name || ' est de nouveau disponible à ' || private.rappel_fcfa(t.prix) || '.'
        else t.name || ' passe de ' || private.rappel_fcfa(t.prix_reference) || ' à ' || private.rappel_fcfa(t.prix) || '.' end,
      '/produit/' || t.slug
    from t join private.rappel_destinataires d on d.contact_id = t.contact_id
    where t.motif is not null
    on conflict do nothing returning 1
  ), maj as (
    update public.rappel_suivis sv set prix_reference = t.prix, en_stock = t.dispo
    from t where sv.contact_id = t.contact_id and sv.product_id = t.id and (sv.prix_reference <> t.prix or sv.en_stock <> t.dispo)
    returning 1
  ) select count(*) into k from ins;
  n := n + k;

  -- Panier abandonné : un rappel, quelques heures après le dernier changement, si un article est encore disponible.
  with pa as (
    select pa.contact_id, pa.maj_at, count(*) as nb, min(p.name) filter (where p.available_quantity > 0) as nom,
      case when count(*) = 1 then '/produit/' || min(p.slug) else '/panier' end as lien
    from public.rappel_paniers pa
    cross join lateral jsonb_array_elements(pa.articles) x
    join public.products p on p.id = (x->>'product_id')::uuid and p.status = 'publie'
    where pa.rappele_at is null
      and pa.maj_at < now() - make_interval(hours => coalesce((s->>'panier_heures')::int, 3))
      and pa.maj_at > now() - interval '3 days'
    group by pa.contact_id, pa.maj_at
  ), ins as (
    insert into public.rappel_envois (contact_id, canal, motif, cle, titre, message, lien)
    select pa.contact_id, d.canal, 'panier', to_char(pa.maj_at, 'YYYYMMDDHH24MISS'), 'Votre panier vous attend',
      'Vous avez laissé ' || pa.nom || case when pa.nb > 1 then ' et ' || (pa.nb - 1) || ' autre(s) article(s)' else '' end
        || ' dans votre panier. Il est encore disponible chez Univers Nibrace.', pa.lien
    from pa join private.rappel_destinataires d on d.contact_id = pa.contact_id
    where pa.nom is not null
    on conflict do nothing returning 1
  ), maj as (
    update public.rappel_paniers r set rappele_at = now() from pa where r.contact_id = pa.contact_id returning 1
  ) select count(*) into k from ins;
  n := n + k;

  -- Promos préparées dans UN Gestion (envoyées à ceux qui ont accepté les promos).
  for camp in select * from public.rappel_campagnes where preparee_at is null order by cree_at loop
    insert into public.rappel_envois (contact_id, canal, motif, cle, titre, message, lien)
    select d.contact_id, d.canal, 'campagne', camp.id::text, camp.titre, camp.message, camp.lien
    from private.rappel_destinataires d where d.promos and d.canal = any (camp.canaux)
    on conflict do nothing;
    get diagnostics k = row_count;
    n := n + k;
    update public.rappel_campagnes set preparee_at = now() where id = camp.id;
  end loop;

  -- Nouveautés : un message par jour à partir de 10 h, sauf si une promo est déjà partie aujourd'hui.
  if h >= 10 then
    select count(*) as nb, (array_agg(p.name order by p.published_at desc))[1] as nom,
      (array_agg(private.rappel_prix(p) order by p.published_at desc))[1] as prix,
      (array_agg(p.slug order by p.published_at desc))[1] as slug
    into neuf from public.products p
    where p.status = 'publie' and p.published_at > now() - interval '24 hours' and p.available_quantity > 0;
    if neuf.nb > 0 then
      insert into public.rappel_envois (contact_id, canal, motif, cle, titre, message, lien)
      select d.contact_id, d.canal, 'nouveautes', jour,
        case when neuf.nb = 1 then 'Nouveau chez Univers Nibrace' else neuf.nb || ' nouveautés chez Univers Nibrace' end,
        neuf.nom || ' à ' || private.rappel_fcfa(neuf.prix) || case when neuf.nb > 1 then ', et ' || (neuf.nb - 1) || ' autre(s) nouveauté(s) à découvrir.' else '. Garantie et prix étudiant.' end,
        case when neuf.nb = 1 then '/produit/' || neuf.slug else '/' end
      from private.rappel_destinataires d
      where d.nouveautes
        and not exists (select 1 from public.rappel_envois e join public.rappel_contacts o on o.id = e.contact_id
          where e.motif = 'campagne' and e.canal = d.canal and e.cree_at > now() - interval '20 hours' and e.contact_id = d.contact_id)
      on conflict do nothing;
      get diagnostics k = row_count;
      n := n + k;
    end if;
  end if;
  return n;
end $$;

-- Lot de messages à envoyer, avec les adresses (réservés pour éviter un double envoi).
create function public.rappels_a_envoyer(p_limite integer default 40) returns table (
  id bigint, canal text, motif text, titre text, message text, lien text,
  jeton text, nom text, email text, whatsapp text, push_endpoint text, push_p256dh text, push_auth text)
language sql security definer set search_path to '' as $$
  with lot as (
    update public.rappel_envois e set statut = 'en_cours', essais = e.essais + 1
    where e.id in (select x.id from public.rappel_envois x where x.statut = 'a_envoyer' and x.essais < 3 order by x.id limit least(p_limite, 100) for update skip locked)
    returning e.*
  )
  select l.id, l.canal, l.motif, l.titre, l.message, l.lien, c.jeton, c.nom, c.email, c.whatsapp, c.push_endpoint, c.push_p256dh, c.push_auth
  from lot l join public.rappel_contacts c on c.id = l.contact_id
  where c.desinscrit_at is null
$$;

-- Résultats : [{ id, ok, erreur, expire }]. « expire » = abonnement aux notifications périmé.
create function public.rappels_resultats(p jsonb) returns void
language plpgsql security definer set search_path to '' as $$
begin
  update public.rappel_envois e set
    statut = case when (r->>'ok')::boolean then 'envoye' when e.essais >= 3 or (r->>'expire')::boolean then 'echec' else 'a_envoyer' end,
    envoye_at = case when (r->>'ok')::boolean then now() end,
    erreur = left(r->>'erreur', 300)
  from jsonb_array_elements(p) r where e.id = (r->>'id')::bigint and e.statut = 'en_cours';
  update public.rappel_contacts c set push_endpoint = null, push_p256dh = null, push_auth = null
  from jsonb_array_elements(p) r join public.rappel_envois e on e.id = (r->>'id')::bigint
  where (r->>'expire')::boolean and e.canal = 'push' and c.id = e.contact_id;
end $$;

-- Configuration d'envoi pour le serveur du site (avec les clés secrètes).
create function public.rappels_config() returns jsonb
language sql security definer set search_path to '' stable as $$
  select (select value from public.site_settings where key = 'rappels') || jsonb_build_object(
    'secret', (select decrypted_secret from vault.decrypted_secrets where name = 'rappels_secret'),
    'brevo_cle', (select decrypted_secret from vault.decrypted_secrets where name = 'rappels_brevo'),
    'whatsapp_jeton', (select decrypted_secret from vault.decrypted_secrets where name = 'rappels_whatsapp'))
$$;

-- UN Gestion : réglages (droit « parametres »). Les clés ne sont jamais relues, seulement remplacées.
create function public.rappels_reglages_lire() returns jsonb
language plpgsql security definer set search_path to '' stable as $$
begin
  if not private.has_permission('parametres') then raise exception 'INTERDIT'; end if;
  return (select value from public.site_settings where key = 'rappels') || jsonb_build_object(
    'brevo_ok', exists (select 1 from vault.secrets where name = 'rappels_brevo'),
    'whatsapp_ok', exists (select 1 from vault.secrets where name = 'rappels_whatsapp'));
end $$;

create function public.rappels_reglages_enregistrer(p jsonb, p_brevo text default null, p_whatsapp text default null) returns void
language plpgsql security definer set search_path to '' as $$
declare v jsonb; id_secret uuid;
begin
  if not private.has_permission('parametres') then raise exception 'INTERDIT'; end if;
  v := jsonb_build_object(
    'actif', coalesce((p->>'actif')::boolean, false),
    'panier_heures', least(greatest(coalesce((p->>'panier_heures')::int, 3), 1), 48),
    'email_expediteur', left(coalesce(p->>'email_expediteur', ''), 120),
    'whatsapp_url', left(coalesce(p->>'whatsapp_url', ''), 300),
    'whatsapp_entete', left(coalesce(nullif(p->>'whatsapp_entete', ''), 'Authorization'), 40),
    'whatsapp_modele', left(coalesce(p->>'whatsapp_modele', ''), 80),
    'whatsapp_langue', left(coalesce(nullif(p->>'whatsapp_langue', ''), 'fr'), 10));
  if v->>'whatsapp_url' <> '' and v->>'whatsapp_url' !~ '^https://[a-z0-9.-]+/' then raise exception 'ADRESSE_WHATSAPP'; end if;
  if v->>'email_expediteur' <> '' and v->>'email_expediteur' !~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' then raise exception 'EMAIL_EXPEDITEUR'; end if;
  update public.site_settings set value = v, updated_by = auth.uid(), updated_at = now() where key = 'rappels';
  update public.site_settings set value = jsonb_build_object('actif', v->'actif'), updated_by = auth.uid(), updated_at = now() where key = 'rappels_public';
  if nullif(trim(p_brevo), '') is not null then
    select s.id into id_secret from vault.secrets s where s.name = 'rappels_brevo';
    if id_secret is null then perform vault.create_secret(trim(p_brevo), 'rappels_brevo', 'Clé Brevo (emails)');
    else perform vault.update_secret(id_secret, trim(p_brevo)); end if;
  end if;
  if nullif(trim(p_whatsapp), '') is not null then
    id_secret := null;
    select s.id into id_secret from vault.secrets s where s.name = 'rappels_whatsapp';
    if id_secret is null then perform vault.create_secret(trim(p_whatsapp), 'rappels_whatsapp', 'Jeton WhatsApp (prestataire)');
    else perform vault.update_secret(id_secret, trim(p_whatsapp)); end if;
  end if;
end $$;

-- UN Gestion : chiffres (droit « promotions »).
create function public.rappels_statistiques() returns jsonb
language plpgsql security definer set search_path to '' stable as $$
begin
  if not private.has_permission('promotions') then raise exception 'INTERDIT'; end if;
  return jsonb_build_object(
    'email', (select count(*) from private.rappel_destinataires where canal = 'email'),
    'email_attente', (select count(*) from public.rappel_contacts where email is not null and email_confirme_at is null and desinscrit_at is null),
    'whatsapp', (select count(*) from private.rappel_destinataires where canal = 'whatsapp'),
    'push', (select count(*) from private.rappel_destinataires where canal = 'push'),
    'suivis', (select count(*) from public.rappel_suivis),
    'paniers', (select count(*) from public.rappel_paniers),
    'semaine', (select coalesce(jsonb_object_agg(motif || ':' || statut, nb), '{}') from (
      select motif, statut, count(*) nb from public.rappel_envois where cree_at > now() - interval '7 days' group by 1, 2) x),
    'erreurs', (select coalesce(jsonb_agg(x), '[]') from (
      select canal, erreur, max(cree_at) as quand from public.rappel_envois where statut = 'echec' and cree_at > now() - interval '7 days' group by 1, 2 order by 3 desc limit 5) x));
end $$;

-- Tâche planifiée : prépare, puis réveille le site s'il y a des messages à envoyer.
create function public.lancer_rappels() returns integer
language plpgsql security definer set search_path to '' as $$
declare n integer;
begin
  if not coalesce((select (value->>'actif')::boolean from public.site_settings where key = 'rappels'), false) then return 0; end if;
  n := public.rappels_preparer();
  if exists (select 1 from public.rappel_envois where statut = 'a_envoyer' and essais < 3) then
    perform net.http_post(
      url := 'https://www.universnibrace.com/api/rappels/envoyer',
      body := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json',
        'x-rappels-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'rappels_secret')),
      timeout_milliseconds := 60000);
  end if;
  return n;
end $$;

do $$ declare f text; begin
  foreach f in array array['rappels_abonner(text,text,text,text,jsonb,boolean,boolean,text)', 'rappels_etat(text)', 'rappels_confirmer(text)',
    'rappels_desinscrire(text)', 'rappels_suivre(text,uuid)', 'rappels_panier(text,jsonb)', 'rappels_preparer()', 'rappels_a_envoyer(integer)',
    'rappels_resultats(jsonb)', 'rappels_config()', 'lancer_rappels()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
  foreach f in array array['rappels_reglages_lire()', 'rappels_reglages_enregistrer(jsonb,text,text)', 'rappels_statistiques()'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke all on function private.rappel_prix(public.products), private.rappel_fcfa(integer) from public, anon, authenticated;

select cron.schedule('rappels-clients', '*/10 * * * *', 'select public.lancer_rappels()');
