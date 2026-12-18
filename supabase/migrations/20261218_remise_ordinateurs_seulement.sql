-- Appliquée le 18 décembre 2026. La remise étudiante ne s'applique plus qu'aux ordinateurs
-- (catégories « Ordinateurs … » ou produit avec un processeur, hors tablettes),
-- et toujours pas aux produits marqués sans remise. Même règle que lib/outils.mjs.
create or replace function private.student_base(p_order_id uuid) returns integer
language sql stable security definer set search_path to 'public' as $f$
  select coalesce(sum(i.line_total_fcfa), 0)::int from order_items i
    join products p on p.id = i.product_id
   where i.order_id = p_order_id
     and p.sans_remise is not true
     and p.category_id is distinct from 'ee69399b-96ce-43a0-9ffb-cc8f22328472'::uuid
     and (p.category_id in ('14179417-e660-4d1c-bae0-d6ce11bc5a3e','f60008f6-bed7-496c-a46b-f678690f7ed1','061f0090-d09e-4c32-9a7b-ef8b759f09f2',
            '43eed180-8d7b-4735-9ab3-c88707254a13','c4b50f6e-3861-460c-ac8b-bbd122b77417','fdeeb413-f0cd-4170-af86-6ea8b5a6dd41','3efd6d2a-b45f-496b-baa8-cf540cfdbca2')
          or nullif(trim(p.processor), '') is not null)
$f$;
revoke all on function private.student_base(uuid) from public;
