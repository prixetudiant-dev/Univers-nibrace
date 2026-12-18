-- Appliquée le 18 décembre 2026. Certains produits n'ont pas la remise étudiante
-- (arrivage du 18 décembre : accessoires, imprimantes, tablettes Oteeto/Telzeal, ThinkBook).
alter table public.products add column if not exists sans_remise boolean not null default false;

update public.products set sans_remise = true where slug in ('dji-rs-5-combo','dji-rs-5','dji-mic-mini-2s','samsung-t7-shield-4-to','hollyland-lark-m2s-ultimate-combo','imprimante-hp-laser-108w','sandisk-extreme-pro-microsd-256-go','imprimante-hp-laserjet-mfp-m141w','sandisk-extreme-pro-ssd-2-to','sandisk-extreme-playstation-2-to','samsung-t7-shield-2-to','sony-fe-70-200-mm-f2-8-gm-oss-ii','dji-mic-mini-2','lexar-sl300-2-to','dji-mic-3','lexar-sl500-2-to-magnetic-set','sandisk-extreme-pro-sd-64-go','imprimante-hp-officejet-pro-9730','dji-osmo-pocket-4-standard-combo','imprimante-hp-laserjet-pro-4103dw','lenovo-thinkbook-14-g8-core-ultra-5','imprimante-hp-color-laserjet-pro-m454dw','sandisk-ultra-go-microsd-64-go','imprimante-hp-laser-mfp-136w','lemorele-wireless-video-extender-r1040','sandisk-extreme-pro-microsd-128-go','sandisk-extreme-pro-microsd-64-go','dji-rs-3-mini','sony-fx3-cinema-line-poignee-xlr','sandisk-portable-ssd-1-to','imprimante-hp-color-laser-mfp-178nw','imprimante-hp-laserjet-m111a','imprimante-hp-color-laserjet-pro-m182n','sandisk-ultra-microsd-256-go','dji-osmo-pocket-4p-vlog-combo','imprimante-hp-officejet-pro-9720','imprimante-hp-laserjet-pro-4103fdw','imprimante-hp-color-laser-150a','samsung-t7-shield-1-to','dji-rs-4','hollyland-lark-m2','sandisk-portable-ssd-2-to','dji-osmo-pocket-4p-standard-combo','sandisk-extreme-pro-ssd-1-to','lemorele-wireless-video-extender-r1030','oteeto-tab-7','oteeto-tab8-pro-max','oteeto-tab77','oteeto-k77','oteeto-tab4','oteeto-tab14-pro-stylus','oteeto-k4','oteeto-tab82-pro','telzeal-p801-8-pouces','telzeal-p701-7-pouces','telzeal-p602-7-pouces','telzeal-p600-7-pouces','telzeal-p102-10-1-pouces');

create or replace function private.student_base(p_order_id uuid) returns integer
language sql stable security definer set search_path to 'public' as $f$
  select coalesce(sum(i.line_total_fcfa), 0)::int from order_items i
    left join products p on p.id = i.product_id left join categories c on c.id = p.category_id
   where i.order_id = p_order_id and c.slug is distinct from 'smartphones' and p.sans_remise is not true
$f$;
revoke all on function private.student_base(uuid) from public;
