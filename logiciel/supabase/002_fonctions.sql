-- Toutes les écritures passent par ces fonctions : boutique, droits et abonnement vérifiés à chaque fois.

-- Nouvelle boutique pour la personne connectée (essai gratuit de 7 jours).
create function public.creer_boutique(p_nom text, p_telephone text, p_adresse text, p_gerant text) returns uuid
language plpgsql security definer set search_path = public as $$
declare b uuid;
begin
  if auth.uid() is null then raise exception 'NON_AUTORISE'; end if;
  if exists (select 1 from membres where user_id = auth.uid()) then raise exception 'DEJA_MEMBRE'; end if;
  insert into boutiques (nom, telephone, adresse) values (trim(p_nom), nullif(trim(p_telephone), ''), nullif(trim(p_adresse), '')) returning id into b;
  insert into membres (boutique_id, user_id, role, nom) values (b, auth.uid(), 'gerant', coalesce(nullif(trim(p_gerant), ''), 'Gérant'));
  return b;
end $$;

create function public.modifier_boutique(p_nom text, p_telephone text, p_adresse text, p_ninea text, p_rccm text, p_pied text) returns void
language plpgsql security definer set search_path = public as $$
declare b uuid := private.ma_boutique();
begin
  if b is null or not private.est_gerant() then raise exception 'NON_AUTORISE'; end if;
  update boutiques set nom = trim(p_nom), telephone = nullif(trim(p_telephone), ''), adresse = nullif(trim(p_adresse), ''),
    ninea = nullif(trim(p_ninea), ''), rccm = nullif(trim(p_rccm), ''), pied_facture = nullif(trim(p_pied), '') where id = b;
end $$;

-- Produit : création ou modification (le prix d'achat seulement par le gérant).
create function public.enregistrer_produit(p_id uuid, p_nom text, p_reference text, p_categorie text, p_prix_vente integer,
  p_prix_achat integer, p_seuil integer, p_stock_initial integer default 0, p_actif boolean default true) returns uuid
language plpgsql security definer set search_path = public as $$
declare b uuid := private.ecriture_ok(); v produits;
begin
  if not private.est_gerant() then raise exception 'NON_AUTORISE'; end if;
  if p_id is null then
    insert into produits (boutique_id, nom, reference, categorie, prix_vente, seuil_alerte, stock)
    values (b, trim(p_nom), nullif(trim(p_reference), ''), nullif(trim(p_categorie), ''), p_prix_vente, coalesce(p_seuil, 2), greatest(coalesce(p_stock_initial, 0), 0))
    returning * into v;
    if v.stock > 0 then
      insert into mouvements (boutique_id, produit_id, type, quantite, stock_apres, note) values (b, v.id, 'entree', v.stock, v.stock, 'Stock de départ');
    end if;
  else
    update produits set nom = trim(p_nom), reference = nullif(trim(p_reference), ''), categorie = nullif(trim(p_categorie), ''),
      prix_vente = p_prix_vente, seuil_alerte = coalesce(p_seuil, seuil_alerte), actif = coalesce(p_actif, true)
    where id = p_id and boutique_id = b returning * into v;
    if not found then raise exception 'INTROUVABLE'; end if;
  end if;
  insert into produits_couts (produit_id, boutique_id, prix_achat) values (v.id, b, greatest(coalesce(p_prix_achat, 0), 0))
  on conflict (produit_id) do update set prix_achat = excluded.prix_achat;
  return v.id;
end $$;

-- Entrée, sortie ou inventaire (ajustement = nouvelle quantité comptée).
create function public.mouvement_stock(p_produit uuid, p_type text, p_quantite integer, p_note text) returns integer
language plpgsql security definer set search_path = public as $$
declare b uuid := private.ecriture_ok(); v produits; d integer;
begin
  if p_type not in ('entree', 'sortie', 'ajustement') then raise exception 'TYPE_INVALIDE'; end if;
  if p_type <> 'entree' and not private.est_gerant() then raise exception 'NON_AUTORISE'; end if;
  if p_quantite is null or p_quantite < 0 or (p_type <> 'ajustement' and p_quantite = 0) then raise exception 'QUANTITE_INVALIDE'; end if;
  select * into v from produits where id = p_produit and boutique_id = b for update;
  if not found then raise exception 'INTROUVABLE'; end if;
  d := case p_type when 'entree' then p_quantite when 'sortie' then -p_quantite else p_quantite - v.stock end;
  if v.stock + d < 0 then raise exception 'STOCK_INSUFFISANT'; end if;
  update produits set stock = stock + d where id = v.id returning * into v;
  insert into mouvements (boutique_id, produit_id, type, quantite, stock_apres, note) values (b, v.id, p_type, d, v.stock, nullif(trim(p_note), ''));
  return v.stock;
end $$;

create function private.numero(b uuid, t text) returns text language plpgsql security definer set search_path = public as $$
declare a int := extract(year from now() at time zone 'Africa/Dakar'); n int;
begin
  insert into compteurs (boutique_id, type, annee, valeur) values (b, t, a, 1)
  on conflict (boutique_id, type, annee) do update set valeur = compteurs.valeur + 1 returning valeur into n;
  return case t when 'devis' then 'D' else 'F' end || '-' || a || '-' || lpad(n::text, 4, '0');
end $$;

-- Devis ou facture. p_lignes : [{produit_id?, designation, quantite, prix_unitaire}]
-- Une facture sort le stock ; le montant payé tout de suite crée un règlement, le reste devient une dette.
create function public.creer_document(p_type text, p_client_id uuid, p_client_nom text, p_client_tel text, p_lignes jsonb,
  p_remise integer, p_tva_pct integer, p_paye integer, p_mode text, p_echeance date, p_note text, p_source uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare b uuid := private.ecriture_ok(); d documents; l jsonb; v produits; q int; pu int; st int := 0; cout int; c clients;
begin
  if p_type not in ('devis', 'facture') then raise exception 'TYPE_INVALIDE'; end if;
  if p_source is not null and not exists (select 1 from documents where id = p_source and boutique_id = b) then raise exception 'SOURCE_INVALIDE'; end if;
  if jsonb_typeof(p_lignes) <> 'array' or jsonb_array_length(p_lignes) not between 1 and 100 then raise exception 'LIGNES_INVALIDES'; end if;
  if p_client_id is not null then
    select * into c from clients where id = p_client_id and boutique_id = b;
    if not found then raise exception 'CLIENT_INTROUVABLE'; end if;
  elsif coalesce(trim(p_client_nom), '') <> '' and coalesce(trim(p_client_tel), '') <> '' then
    -- client avec téléphone : retrouvé ou créé (utile pour suivre ses dettes)
    select * into c from clients where boutique_id = b and telephone = trim(p_client_tel) limit 1;
    if not found then
      insert into clients (boutique_id, nom, telephone) values (b, trim(p_client_nom), trim(p_client_tel)) returning * into c;
    end if;
  end if;
  insert into documents (boutique_id, type, numero, client_id, client_nom, client_telephone, echeance, note, source_id)
  values (b, p_type, private.numero(b, p_type), c.id, coalesce(c.nom, nullif(trim(p_client_nom), '')), coalesce(c.telephone, nullif(trim(p_client_tel), '')),
          p_echeance, nullif(trim(p_note), ''), p_source)
  returning * into d;

  for l in select * from jsonb_array_elements(p_lignes) loop
    q := (l->>'quantite')::int; pu := (l->>'prix_unitaire')::int;
    if q is null or q < 1 or q > 100000 or pu is null or pu < 0 then raise exception 'LIGNES_INVALIDES'; end if;
    cout := 0; v := null;
    if l->>'produit_id' is not null then
      select * into v from produits where id = (l->>'produit_id')::uuid and boutique_id = b for update;
      if not found then raise exception 'PRODUIT_INTROUVABLE'; end if;
      select coalesce(prix_achat, 0) into cout from produits_couts where produit_id = v.id;
      if p_type = 'facture' then
        if v.stock < q then raise exception 'STOCK_INSUFFISANT:%', v.nom; end if;
        update produits set stock = stock - q where id = v.id returning * into v;
        insert into mouvements (boutique_id, produit_id, type, quantite, stock_apres, note, document_id)
        values (b, v.id, 'vente', -q, v.stock, d.numero, d.id);
      end if;
    end if;
    insert into lignes (document_id, boutique_id, produit_id, designation, quantite, prix_unitaire, total, cout_unitaire)
    values (d.id, b, v.id, coalesce(nullif(trim(l->>'designation'), ''), v.nom, 'Article'), q, pu, q * pu, coalesce(cout, 0));
    st := st + q * pu;
  end loop;

  if coalesce(p_remise, 0) < 0 or coalesce(p_remise, 0) > st then raise exception 'REMISE_INVALIDE'; end if;
  update documents set sous_total = st, remise = coalesce(p_remise, 0), tva_pct = coalesce(p_tva_pct, 0),
    tva = ((st - coalesce(p_remise, 0)) * coalesce(p_tva_pct, 0)) / 100,
    total = (st - coalesce(p_remise, 0)) + ((st - coalesce(p_remise, 0)) * coalesce(p_tva_pct, 0)) / 100
  where id = d.id returning * into d;

  if p_type = 'facture' and coalesce(p_paye, 0) > 0 then
    if p_paye > d.total then raise exception 'MONTANT_TROP_ELEVE'; end if;
    insert into reglements (boutique_id, document_id, montant, mode) values (b, d.id, p_paye, coalesce(p_mode, 'especes'));
    update documents set paye = p_paye where id = d.id;
  end if;
  return d.id;
end $$;

-- Devis accepté : devient une facture (stock sorti à ce moment-là).
create function public.convertir_devis(p_devis uuid, p_paye integer, p_mode text) returns uuid
language plpgsql security definer set search_path = public as $$
declare b uuid := private.ecriture_ok(); d documents; f uuid;
begin
  select * into d from documents where id = p_devis and boutique_id = b and type = 'devis' for update;
  if not found or d.statut <> 'valide' then raise exception 'DEVIS_INVALIDE'; end if;
  f := public.creer_document('facture', d.client_id, d.client_nom, d.client_telephone,
    (select jsonb_agg(jsonb_build_object('produit_id', produit_id, 'designation', designation, 'quantite', quantite, 'prix_unitaire', prix_unitaire) order by id) from lignes where document_id = d.id),
    d.remise, d.tva_pct, p_paye, p_mode, null, d.note, d.id);
  update documents set statut = 'converti' where id = d.id;
  return f;
end $$;

-- Règlement d'une dette (paiement partiel ou total).
create function public.ajouter_reglement(p_document uuid, p_montant integer, p_mode text) returns integer
language plpgsql security definer set search_path = public as $$
declare b uuid := private.ecriture_ok(); d documents;
begin
  select * into d from documents where id = p_document and boutique_id = b and type = 'facture' for update;
  if not found or d.statut <> 'valide' then raise exception 'FACTURE_INVALIDE'; end if;
  if p_montant is null or p_montant <= 0 or p_montant > d.total - d.paye then raise exception 'MONTANT_INVALIDE'; end if;
  insert into reglements (boutique_id, document_id, montant, mode) values (b, d.id, p_montant, p_mode);
  update documents set paye = paye + p_montant where id = d.id returning * into d;
  return d.total - d.paye;
end $$;

-- Annulation (gérant) : une facture remet les articles en stock.
create function public.annuler_document(p_document uuid, p_motif text) returns void
language plpgsql security definer set search_path = public as $$
declare b uuid := private.ecriture_ok(); d documents; r record; v produits;
begin
  if not private.est_gerant() then raise exception 'NON_AUTORISE'; end if;
  if coalesce(trim(p_motif), '') = '' then raise exception 'MOTIF_OBLIGATOIRE'; end if;
  select * into d from documents where id = p_document and boutique_id = b for update;
  if not found or d.statut <> 'valide' then raise exception 'DOCUMENT_INVALIDE'; end if;
  if d.type = 'facture' then
    for r in select produit_id, quantite from lignes where document_id = d.id and produit_id is not null order by produit_id loop
      update produits set stock = stock + r.quantite where id = r.produit_id returning * into v;
      insert into mouvements (boutique_id, produit_id, type, quantite, stock_apres, note, document_id)
      values (b, v.id, 'retour', r.quantite, v.stock, 'Annulation ' || d.numero, d.id);
    end loop;
  end if;
  update documents set statut = 'annule', note = concat_ws(E'\n', note, 'Annulé : ' || trim(p_motif)) where id = d.id;
end $$;

-- Vendeurs : activer / désactiver (le compte est créé par le serveur avec la clé secrète).
create function public.modifier_membre(p_user uuid, p_actif boolean) returns void
language plpgsql security definer set search_path = public as $$
declare b uuid := private.ma_boutique();
begin
  if b is null or not private.est_gerant() or p_user = auth.uid() then raise exception 'NON_AUTORISE'; end if;
  update membres set actif = p_actif where boutique_id = b and user_id = p_user and role = 'vendeur';
end $$;

-- Tableau de bord : les bénéfices seulement pour le gérant.
create function public.tableau() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare b uuid := private.ma_boutique(); j date := (now() at time zone 'Africa/Dakar')::date; r jsonb;
begin
  if b is null then raise exception 'NON_AUTORISE'; end if;
  r := jsonb_build_object(
    'ventes_jour', (select coalesce(sum(total), 0) from documents where boutique_id = b and type = 'facture' and statut = 'valide' and (created_at at time zone 'Africa/Dakar')::date = j),
    'nb_ventes_jour', (select count(*) from documents where boutique_id = b and type = 'facture' and statut = 'valide' and (created_at at time zone 'Africa/Dakar')::date = j),
    'encaisse_jour', (select coalesce(sum(montant), 0) from reglements g where boutique_id = b and (created_at at time zone 'Africa/Dakar')::date = j
                       and exists (select 1 from documents d where d.id = g.document_id and d.statut = 'valide')),
    'dettes', (select coalesce(sum(total - paye), 0) from documents where boutique_id = b and type = 'facture' and statut = 'valide' and paye < total),
    'nb_dettes', (select count(distinct coalesce(client_id::text, id::text)) from documents where boutique_id = b and type = 'facture' and statut = 'valide' and paye < total),
    'devis_ouverts', (select count(*) from documents where boutique_id = b and type = 'devis' and statut = 'valide'),
    'stock_bas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nom', nom, 'stock', stock) order by stock), '[]') from
                   (select id, nom, stock from produits where boutique_id = b and actif and stock <= seuil_alerte order by stock limit 10) s),
    'nb_produits', (select count(*) from produits where boutique_id = b and actif),
    'fin', (select greatest(essai_fin, coalesce(abonnement_fin, essai_fin)) from boutiques where id = b),
    'essai', (select abonnement_fin is null from boutiques where id = b));
  if private.est_gerant() then
    r := r || jsonb_build_object(
      'ventes_mois', (select coalesce(sum(total), 0) from documents where boutique_id = b and type = 'facture' and statut = 'valide'
                        and date_trunc('month', created_at at time zone 'Africa/Dakar') = date_trunc('month', j::timestamp)),
      'benefice_mois', (select coalesce(sum(l.total - l.quantite * l.cout_unitaire), 0) from lignes l
                          join documents d on d.id = l.document_id
                         where d.boutique_id = b and d.type = 'facture' and d.statut = 'valide'
                           and date_trunc('month', d.created_at at time zone 'Africa/Dakar') = date_trunc('month', j::timestamp)),
      'remises_mois', (select coalesce(sum(remise), 0) from documents where boutique_id = b and type = 'facture' and statut = 'valide'
                        and date_trunc('month', created_at at time zone 'Africa/Dakar') = date_trunc('month', j::timestamp)),
      'valeur_stock', (select coalesce(sum(p.stock * coalesce(c.prix_achat, 0)), 0) from produits p left join produits_couts c on c.produit_id = p.id where p.boutique_id = b and p.actif and p.stock > 0));
    r := jsonb_set(r, '{benefice_mois}', to_jsonb((r->>'benefice_mois')::bigint - (r->>'remises_mois')::bigint));
  end if;
  return r;
end $$;

-- Abonnement (appelé seulement par le serveur avec la clé secrète).
create function public.abonnement_ouvrir(p_boutique uuid, p_jeton text, p_montant integer) returns void
language sql security definer set search_path = public as $$
  insert into abonnements (boutique_id, jeton, montant) values (p_boutique, p_jeton, p_montant)
$$;
create function public.abonnement_resultat(p_jeton text, p_statut text, p_montant integer) returns text
language plpgsql security definer set search_path = public as $$
declare a abonnements;
begin
  select * into a from abonnements where jeton = p_jeton for update;
  if not found then raise exception 'INTROUVABLE'; end if;
  if a.statut = 'reussi' or p_statut = 'pending' then return a.statut; end if;
  if p_statut = 'completed' then
    if p_montant is distinct from a.montant then return 'a_verifier'; end if;
    update abonnements set statut = 'reussi', confirme_le = now() where id = a.id;
    -- un mois de plus, à partir de la fin actuelle si elle n'est pas passée
    update boutiques set abonnement_fin = greatest(now(), essai_fin, coalesce(abonnement_fin, now())) + interval '1 month' where id = a.boutique_id;
    return 'reussi';
  elsif p_statut in ('cancelled', 'failed') then
    update abonnements set statut = case when p_statut = 'failed' then 'echoue' else 'annule' end where id = a.id;
    return 'echoue';
  end if;
  raise exception 'STATUT_INCONNU';
end $$;
create function public.ajouter_vendeur(p_boutique uuid, p_user uuid, p_nom text) returns void
language sql security definer set search_path = public as $$
  insert into membres (boutique_id, user_id, role, nom) values (p_boutique, p_user, 'vendeur', trim(p_nom))
$$;

revoke all on all functions in schema public from public, anon;
grant execute on function public.creer_boutique(text, text, text, text), public.modifier_boutique(text, text, text, text, text, text),
  public.enregistrer_produit(uuid, text, text, text, integer, integer, integer, integer, boolean), public.mouvement_stock(uuid, text, integer, text),
  public.creer_document(text, uuid, text, text, jsonb, integer, integer, integer, text, date, text, uuid), public.convertir_devis(uuid, integer, text),
  public.ajouter_reglement(uuid, integer, text), public.annuler_document(uuid, text), public.modifier_membre(uuid, boolean), public.tableau()
  to authenticated;
revoke execute on function public.abonnement_ouvrir(uuid, text, integer), public.abonnement_resultat(text, text, integer),
  public.ajouter_vendeur(uuid, uuid, text) from authenticated;
grant execute on function public.abonnement_ouvrir(uuid, text, integer), public.abonnement_resultat(text, text, integer),
  public.ajouter_vendeur(uuid, uuid, text) to service_role;
revoke execute on function private.numero(uuid, text) from authenticated;
