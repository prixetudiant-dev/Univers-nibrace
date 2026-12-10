-- Paiement en ligne PayDunya (Wave, Orange Money, carte…).
-- Toutes ces fonctions ne sont appelées que par le serveur du site (clé service_role).
-- Le montant payé est toujours relu chez PayDunya puis comparé au total calculé par la base.

-- Commande prête à être payée en ligne (lien de suivi secret, jamais le numéro seul).
create or replace function public.payment_open(p_tracking text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_order orders;
begin
  select * into v_order from orders where tracking_token = p_tracking for update;
  if not found then raise exception 'COMMANDE_INTROUVABLE'; end if;
  if v_order.status <> 'en_attente_paiement' or v_order.reservation_expires_at is null
     or v_order.reservation_expires_at < now() then raise exception 'PAIEMENT_IMPOSSIBLE'; end if;
  if exists (select 1 from payments where order_id = v_order.id and status = 'reussi') then raise exception 'DEJA_PAYEE'; end if;
  return jsonb_build_object('id', v_order.id, 'numero', v_order.order_number, 'total', v_order.total_fcfa,
    'remise', v_order.discount_fcfa, 'nom', v_order.shipping_name, 'telephone', v_order.shipping_phone,
    'articles', (select coalesce(jsonb_agg(jsonb_build_object('nom', product_name, 'quantite', quantity,
      'prix', unit_price_fcfa, 'total', line_total_fcfa) order by product_name), '[]') from order_items where order_id = v_order.id));
end $$;

-- Facture PayDunya créée : on la note sur la commande.
create or replace function public.payment_register(p_order_id uuid, p_token text, p_url text) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_order orders;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found or v_order.status <> 'en_attente_paiement' then raise exception 'PAIEMENT_IMPOSSIBLE'; end if;
  insert into payments (order_id, provider, provider_reference, amount_fcfa, status, checkout_url)
  values (p_order_id, 'paydunya', p_token, v_order.total_fcfa, 'en_attente', p_url);
  update orders set payment_provider = 'paydunya', payment_status = 'en_attente', updated_at = now() where id = p_order_id;
end $$;

-- Résultat relu chez PayDunya (statut et montant venus de l'API de confirmation, pas du navigateur).
create or replace function public.payment_result(p_token text, p_status text, p_amount integer, p_reason text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_payment payments; v_order orders;
begin
  select * into v_payment from payments where provider = 'paydunya' and provider_reference = p_token for update;
  if not found then raise exception 'PAIEMENT_INTROUVABLE'; end if;
  select * into v_order from orders where id = v_payment.order_id for update;

  if v_payment.status = 'reussi' or p_status = 'pending' then
    return jsonb_build_object('commande', v_order.status, 'paiement', v_payment.status);
  end if;

  if p_status = 'completed' then
    if p_amount is distinct from v_payment.amount_fcfa or v_payment.amount_fcfa <> v_order.total_fcfa then
      update payments set failure_reason = 'Montant reçu ' || coalesce(p_amount::text, '?') || ' F au lieu de ' || v_payment.amount_fcfa || ' F', updated_at = now() where id = v_payment.id;
      insert into notifications (type, title, link)
      values ('paiement_a_verifier', 'Montant PayDunya à vérifier ' || v_order.order_number, '/equipe/commandes/' || v_order.id);
      return jsonb_build_object('commande', v_order.status, 'paiement', 'a_verifier');
    end if;
    update payments set status = 'reussi', confirmed_at = now(), updated_at = now(), failure_reason = null where id = v_payment.id;

    if v_order.status in ('annulee', 'remboursee') then
      -- Payé après expiration ou annulation : l'équipe décide (relancer la commande ou rembourser).
      update orders set payment_status = 'reussi', paid_at = now(), updated_at = now(),
             internal_note = concat_ws(E'\n', internal_note, 'Payée en ligne après annulation : à traiter') where id = v_order.id;
      insert into notifications (type, title, link)
      values ('paiement_tardif', 'Paiement reçu sur commande annulée ' || v_order.order_number, '/equipe/commandes/' || v_order.id);
    elsif v_order.status in ('nouvelle', 'en_attente_paiement') then
      if v_order.reservation_expires_at is not null then perform public.commit_order_stock(v_order.id); end if;
      update orders set status = 'payee', payment_status = 'reussi', payment_provider = 'paydunya', paid_at = now(), updated_at = now() where id = v_order.id;
      update customers set total_spent_fcfa = total_spent_fcfa + v_order.total_fcfa,
             orders_count = orders_count + 1, last_order_at = now() where id = v_order.customer_id;
      insert into notifications (type, title, link)
      values ('paiement_confirme', 'Paiement en ligne reçu ' || v_order.order_number, '/equipe/commandes/' || v_order.id);
    else
      -- Commande déjà confirmée autrement (stock déjà sorti) : on note seulement le paiement.
      update orders set payment_status = 'reussi', payment_provider = 'paydunya', paid_at = coalesce(paid_at, now()), updated_at = now() where id = v_order.id;
      insert into notifications (type, title, link)
      values ('paiement_confirme', 'Paiement en ligne reçu ' || v_order.order_number, '/equipe/commandes/' || v_order.id);
    end if;
  elsif p_status in ('cancelled', 'failed') then
    update payments set status = case when p_status = 'failed' then 'echoue'::payment_status else 'annule'::payment_status end,
           failure_reason = left(p_reason, 300), updated_at = now() where id = v_payment.id;
    if v_order.status = 'en_attente_paiement' and v_order.payment_status is distinct from 'reussi' then
      update orders set payment_status = case when p_status = 'failed' then 'echoue'::payment_status else 'annule'::payment_status end,
             updated_at = now() where id = v_order.id;
    end if;
  else
    raise exception 'STATUT_INCONNU';
  end if;

  select * into v_order from orders where id = v_order.id;
  select * into v_payment from payments where id = v_payment.id;
  return jsonb_build_object('commande', v_order.status, 'paiement', v_payment.status);
end $$;

-- Paiement en ligne impossible : la commande repasse en commande WhatsApp classique (réservée 48 h).
create or replace function public.payment_fallback_whatsapp(p_order_id uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  update orders set channel = 'whatsapp', status = 'nouvelle', payment_status = null, updated_at = now(),
         reservation_expires_at = now() + make_interval(hours => (select (value->>'reservation_whatsapp_heures')::int from site_settings where key = 'stock'))
   where id = p_order_id and status = 'en_attente_paiement'
     and not exists (select 1 from payments where order_id = p_order_id and status = 'reussi');
end $$;

-- État d'une commande pour la page de retour du client (lien de suivi secret).
create or replace function public.payment_view(p_tracking text) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('id', o.id, 'numero', o.order_number, 'total', o.total_fcfa, 'commande', o.status,
    'paiement', o.payment_status, 'expire', o.reservation_expires_at,
    'derniere', (select provider_reference from payments where order_id = o.id and provider = 'paydunya' order by created_at desc limit 1))
  from orders o where o.tracking_token = p_tracking
$$;

revoke all on function public.payment_open(text), public.payment_register(uuid, text, text),
  public.payment_result(text, text, integer, text), public.payment_fallback_whatsapp(uuid), public.payment_view(text)
  from public, anon, authenticated;
grant execute on function public.payment_open(text), public.payment_register(uuid, text, text),
  public.payment_result(text, text, integer, text), public.payment_fallback_whatsapp(uuid), public.payment_view(text)
  to service_role;

