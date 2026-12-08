export const ETATS_COMMANDE = { nouvelle: 'À confirmer', en_attente_paiement: 'Paiement attendu', payee: 'Payée', en_preparation: 'En préparation', expediee: 'En livraison', livree: 'Livrée', annulee: 'Annulée', remboursee: 'Remboursée' };
export const quand = (d) => new Date(d).toLocaleString('fr-FR', { timeZone: 'Africa/Dakar', dateStyle: 'short', timeStyle: 'short' });
