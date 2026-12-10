export function Etat({ d }) {
  if (d.statut === 'annule') return <span className="badge rouge">Annulé</span>;
  if (d.statut === 'converti') return <span className="badge vert">Facturé</span>;
  if (d.type === 'devis') return <span className="badge">En attente</span>;
  if (d.paye >= d.total) return <span className="badge vert">Payée</span>;
  return <span className="badge orange">{d.paye > 0 ? 'Partiel' : 'Non payée'}</span>;
}
