-- Appliquée le 8 décembre 2026. Pas de remise étudiante sur les téléphones.
-- Montant d'une commande qui a droit à la remise ; create_order, decide_student_discount
-- et review_student_card l'utilisent à la place du sous-total.
create or replace function private.student_base(p_order_id uuid) returns integer
language sql stable security definer set search_path to 'public' as $f$
  select coalesce(sum(i.line_total_fcfa), 0)::int from order_items i
    left join products p on p.id = i.product_id left join categories c on c.id = p.category_id
   where i.order_id = p_order_id and c.slug is distinct from 'smartphones'
$f$;
revoke all on function private.student_base(uuid) from public;
