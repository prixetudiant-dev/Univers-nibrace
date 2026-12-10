-- Nibrace Ads Manager, phase 1 : réglages publicitaires (privés, modifiables avec le droit « parametres »).
-- Mode test : aucune campagne n'est lancée depuis le site.
insert into public.site_settings (key, value, is_public)
values ('publicite', '{"mode": "test", "meta": 5000, "tiktok": 12500}'::jsonb, false)
on conflict (key) do nothing;
