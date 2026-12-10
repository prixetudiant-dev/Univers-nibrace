-- Limite les abus : fausses commandes qui bloquent le stock 48 h, envois de cartes en rafale.
--   Commandes : 3 commandes ouvertes par numéro sur 24 h, 30 sur tout le site par heure.
--   Cartes étudiantes : 1 envoi toutes les 10 minutes par numéro, 30 sur tout le site par heure.
-- Les deux fonctions ne sont pas dans ce dépôt : on ajoute le contrôle au début de leur code actuel,
-- et la migration s'arrête si ce code ne ressemble plus à ce qui est attendu.
do $$
declare
  def text;
  ancre text;
begin
  def := pg_get_functiondef('public.create_order'::regproc);
  ancre := E'    raise exception ''PANIER_INVALIDE'';\n  end if;\n';
  if position('TROP_DE_COMMANDES' in def) > 0 then
    raise notice 'create_order : limite déjà présente';
  elsif position(ancre in def) = 0 then
    raise exception 'create_order : code inattendu, migration arrêtée';
  else
    execute replace(def, ancre, ancre || E'\n  -- limite les fausses commandes qui bloqueraient le stock\n'
      || E'  if (select count(*) from orders where shipping_phone = p_phone and created_at > now() - interval ''24 hours''\n'
      || E'        and status in (''nouvelle'', ''en_attente_paiement'')) >= 3\n'
      || E'     or (select count(*) from orders where created_at > now() - interval ''1 hour''\n'
      || E'        and status in (''nouvelle'', ''en_attente_paiement'')) >= 30 then\n'
      || E'    raise exception ''TROP_DE_COMMANDES'';\n  end if;\n');
  end if;

  def := pg_get_functiondef('public.submit_student_card'::regproc);
  ancre := E'    raise exception ''FICHIER_INTROUVABLE'';\n  end if;\n';
  if position('TROP_D_ENVOIS' in def) > 0 then
    raise notice 'submit_student_card : limite déjà présente';
  elsif position(ancre in def) = 0 then
    raise exception 'submit_student_card : code inattendu, migration arrêtée';
  else
    execute replace(def, ancre, ancre || E'\n  -- limite les envois en rafale\n'
      || E'  if exists (select 1 from student_cards s join customers c on c.id = s.customer_id\n'
      || E'             where c.phone = p_phone and s.created_at > now() - interval ''10 minutes'')\n'
      || E'     or (select count(*) from student_cards where created_at > now() - interval ''1 hour'') >= 30 then\n'
      || E'    raise exception ''TROP_D_ENVOIS'';\n  end if;\n');
  end if;
end $$;
