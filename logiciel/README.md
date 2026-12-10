# UN Gestion – logiciel pour boutiques

Stock, ventes, factures, devis et dettes clients, sur téléphone. Abonnement 15 000 F/mois (PayDunya), 7 jours d'essai.
Application séparée du site Univers Nibrace, avec sa propre base Supabase (`un-gestion`) : aucune donnée d'Univers Nibrace ici.

## Mise en ligne (Vercel)
1. Nouveau projet Vercel depuis ce dépôt, **Root Directory : `logiciel`**.
2. Variables : `SITE_URL` (ex. `https://gestion.universnibrace.com`) et, secrètes, `SUPABASE_SERVICE_ROLE_KEY`
   (projet Supabase **un-gestion**, pas celui du site), `PAYDUNYA_MASTER_KEY`, `PAYDUNYA_PRIVATE_KEY`, `PAYDUNYA_TOKEN`, `PAYDUNYA_MODE=live`.
3. Adresse de notification PayDunya pour les abonnements : `SITE_URL/api/abonnement/paydunya`.

## Sécurité
- Chaque boutique ne lit que ses données (règles RLS) ; toutes les écritures passent par des fonctions de la base
  qui vérifient la boutique, le rôle et l'abonnement (`supabase/`).
- Vendeur : vend, fait des devis, encaisse, note les arrivages. Ne voit ni prix d'achat ni bénéfices, n'annule rien.
- Abonnement terminé : lecture seule.
