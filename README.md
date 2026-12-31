# Univers Nibrace

Site de vente (Next.js + Supabase), à héberger sur Vercel.

- `/` catalogue, `/produit/…` fiche, `/panier` commande, `/etudiant` envoi de la carte
- `/equipe/commandes` et `/equipe/produits` : gestion (droits `commandes`, `catalogue`, `stock`)
- `/proforma` : pro-forma en ligne (prix du site) ; `/equipe/proforma` : prix et configuration modifiables (droit `commandes`)
- `/devenir-revendeur`, `/revendeur` : programme revendeurs ; `/equipe/revendeurs` : gestion (droit `revendeurs`)
- `/equipe/assistance` : espace techniciens ; `/equipe/techniciens` : gestion des comptes (droits `assistance` et `parametres`)
- `/equipe` validation des cartes étudiantes (connexion obligatoire)

Seule variable obligatoire dans Vercel : `SUPABASE_SERVICE_ROLE_KEY` (secrète, jamais dans ce dépôt).
Sans elle, le catalogue s'affiche mais les commandes et l'envoi des cartes ne marchent pas.

Pas encore fait : paiement en ligne (PayDunya).
