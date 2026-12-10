# Univers Nibrace

Site de vente (Next.js + Supabase), à héberger sur Vercel.

- `/` catalogue, `/produit/…` fiche, `/panier` commande, `/etudiant` envoi de la carte
- `/equipe/commandes` et `/equipe/produits` : gestion (droits `commandes`, `catalogue`, `stock`)
- `/equipe/assistance` : espace techniciens ; `/equipe/techniciens` : gestion des comptes (droits `assistance` et `parametres`)
- `/equipe` validation des cartes étudiantes (connexion obligatoire)

Seule variable obligatoire dans Vercel : `SUPABASE_SERVICE_ROLE_KEY` (secrète, jamais dans ce dépôt).
Sans elle, le catalogue s'affiche mais les commandes et l'envoi des cartes ne marchent pas.

Paiement en ligne PayDunya (Wave, Orange Money, Free Money, carte) : activé dès que ces variables sont dans Vercel
(secrètes, jamais dans ce dépôt) : `PAYDUNYA_MASTER_KEY`, `PAYDUNYA_PRIVATE_KEY`, `PAYDUNYA_TOKEN`.
Sans `PAYDUNYA_MODE=live` (et une clé privée `live_…`), les paiements passent en mode test.
Dans PayDunya, adresse de notification (IPN) : `https://www.universnibrace.com/api/paiement/paydunya`.
