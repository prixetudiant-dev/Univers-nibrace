-- UN Gestion (logiciel pour boutiques) : chaque boutique ne voit que ses propres données.
create extension if not exists pgcrypto;
create schema if not exists private;

create table public.boutiques (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(nom) between 2 and 80),
  telephone text, adresse text, ninea text, rccm text, pied_facture text,
  essai_fin timestamptz not null default now() + interval '7 days',
  abonnement_fin timestamptz,
  created_at timestamptz not null default now()
);

create table public.membres (
  boutique_id uuid not null references public.boutiques(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('gerant', 'vendeur')),
  nom text not null,
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (boutique_id, user_id)
);
create unique index membres_un_seul on public.membres(user_id);

create table public.produits (
  id uuid primary key default gen_random_uuid(),
  boutique_id uuid not null references public.boutiques(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 120),
  reference text, categorie text,
  prix_vente integer not null default 0 check (prix_vente >= 0),
  stock integer not null default 0,
  seuil_alerte integer not null default 2 check (seuil_alerte >= 0),
  actif boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.produits(boutique_id, nom);

-- Prix d'achat à part : seul le gérant le voit (bénéfices).
create table public.produits_couts (
  produit_id uuid primary key references public.produits(id) on delete cascade,
  boutique_id uuid not null references public.boutiques(id) on delete cascade,
  prix_achat integer not null default 0 check (prix_achat >= 0)
);

create table public.mouvements (
  id bigint generated always as identity primary key,
  boutique_id uuid not null references public.boutiques(id) on delete cascade,
  produit_id uuid not null references public.produits(id) on delete cascade,
  type text not null check (type in ('entree', 'sortie', 'ajustement', 'vente', 'retour')),
  quantite integer not null,
  stock_apres integer not null,
  note text, document_id uuid,
  cree_par uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.mouvements(boutique_id, created_at desc);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  boutique_id uuid not null references public.boutiques(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 100),
  telephone text, adresse text,
  created_at timestamptz not null default now()
);
create index on public.clients(boutique_id, nom);

-- Devis et factures (une vente au comptoir est une facture payée).
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  boutique_id uuid not null references public.boutiques(id) on delete cascade,
  type text not null check (type in ('devis', 'facture')),
  numero text not null,
  client_id uuid references public.clients(id) on delete set null,
  client_nom text, client_telephone text,
  statut text not null default 'valide' check (statut in ('valide', 'converti', 'annule')),
  sous_total integer not null default 0,
  remise integer not null default 0 check (remise >= 0),
  tva_pct integer not null default 0 check (tva_pct between 0 and 30),
  tva integer not null default 0,
  total integer not null default 0,
  paye integer not null default 0,
  echeance date, note text,
  source_id uuid references public.documents(id),
  cree_par uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (boutique_id, numero)
);
create index on public.documents(boutique_id, type, created_at desc);

create table public.lignes (
  id bigint generated always as identity primary key,
  document_id uuid not null references public.documents(id) on delete cascade,
  boutique_id uuid not null references public.boutiques(id) on delete cascade,
  produit_id uuid references public.produits(id) on delete set null,
  designation text not null,
  quantite integer not null check (quantite > 0),
  prix_unitaire integer not null check (prix_unitaire >= 0),
  total integer not null,
  cout_unitaire integer not null default 0
);
create index on public.lignes(document_id);

-- Paiements reçus sur une facture (les dettes se règlent en plusieurs fois).
create table public.reglements (
  id bigint generated always as identity primary key,
  boutique_id uuid not null references public.boutiques(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  montant integer not null check (montant > 0),
  mode text not null check (mode in ('especes', 'wave', 'orange_money', 'free_money', 'carte', 'virement', 'autre')),
  cree_par uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.reglements(boutique_id, created_at desc);

create table public.compteurs (
  boutique_id uuid not null references public.boutiques(id) on delete cascade,
  type text not null, annee int not null, valeur int not null default 0,
  primary key (boutique_id, type, annee)
);

-- Paiements de l'abonnement (PayDunya), écrits seulement par le serveur.
create table public.abonnements (
  id uuid primary key default gen_random_uuid(),
  boutique_id uuid not null references public.boutiques(id) on delete cascade,
  jeton text unique not null,
  montant integer not null,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'reussi', 'echoue', 'annule')),
  created_at timestamptz not null default now(),
  confirme_le timestamptz
);

-- Aides : appartenance, rôle et abonnement de la personne connectée.
create function private.ma_boutique() returns uuid language sql stable security definer set search_path = public as $$
  select boutique_id from membres where user_id = auth.uid() and actif
$$;
create function private.est_gerant() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from membres where user_id = auth.uid() and actif and role = 'gerant')
$$;
create function private.active(b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select greatest(essai_fin, coalesce(abonnement_fin, essai_fin)) > now() from boutiques where id = b
$$;
create function private.ecriture_ok() returns uuid language plpgsql stable security definer set search_path = public as $$
declare b uuid := private.ma_boutique();
begin
  if b is null then raise exception 'NON_AUTORISE'; end if;
  if not private.active(b) then raise exception 'ABONNEMENT_EXPIRE'; end if;
  return b;
end $$;
revoke all on all functions in schema private from public, anon;
grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;

-- Lecture : sa boutique seulement. Écriture : uniquement par les fonctions ci-dessous.
alter table public.boutiques enable row level security;
alter table public.membres enable row level security;
alter table public.produits enable row level security;
alter table public.produits_couts enable row level security;
alter table public.mouvements enable row level security;
alter table public.clients enable row level security;
alter table public.documents enable row level security;
alter table public.lignes enable row level security;
alter table public.reglements enable row level security;
alter table public.compteurs enable row level security;
alter table public.abonnements enable row level security;

create policy lire on public.boutiques for select to authenticated using (id = private.ma_boutique());
create policy lire on public.membres for select to authenticated using (boutique_id = private.ma_boutique());
create policy lire on public.produits for select to authenticated using (boutique_id = private.ma_boutique());
create policy lire on public.produits_couts for select to authenticated using (boutique_id = private.ma_boutique() and private.est_gerant());
create policy lire on public.mouvements for select to authenticated using (boutique_id = private.ma_boutique());
create policy lire on public.clients for select to authenticated using (boutique_id = private.ma_boutique());
create policy lire on public.documents for select to authenticated using (boutique_id = private.ma_boutique());
create policy lire on public.lignes for select to authenticated using (boutique_id = private.ma_boutique());
create policy lire on public.reglements for select to authenticated using (boutique_id = private.ma_boutique());
create policy lire on public.abonnements for select to authenticated using (boutique_id = private.ma_boutique() and private.est_gerant());

revoke all on all tables in schema public from anon;
revoke insert, update, delete, truncate on all tables in schema public from authenticated;
grant select on all tables in schema public to authenticated;
-- coût d'achat des lignes : jamais pour les vendeurs
revoke select on public.lignes from authenticated;
grant select (id, document_id, boutique_id, produit_id, designation, quantite, prix_unitaire, total) on public.lignes to authenticated;
