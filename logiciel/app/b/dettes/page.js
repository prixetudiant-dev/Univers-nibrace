import Link from 'next/link';
import { lire } from '../../../lib/base.mjs';
import { moi } from '../../../lib/session.mjs';
import { date, fcfa } from '../../../lib/outils.mjs';

export const metadata = { title: 'Dettes clients' };
export default async function Page() {
  const s = await moi();
  const docs = await lire(s.jeton, 'documents?select=id,numero,client_id,client_nom,client_telephone,total,paye,created_at,echeance&type=eq.facture&statut=eq.valide&order=created_at&limit=1000');
  const dues = docs.filter((d) => d.paye < d.total);
  const parClient = new Map();
  for (const d of dues) {
    const k = d.client_id || d.id;
    const c = parClient.get(k) || { nom: d.client_nom || 'Client sans nom', tel: d.client_telephone, reste: 0, factures: [] };
    c.reste += d.total - d.paye; c.factures.push(d); parClient.set(k, c);
  }
  const liste = [...parClient.values()].sort((a, b) => b.reste - a.reste);
  const total = liste.reduce((x, c) => x + c.reste, 0);
  const aujourdhui = new Date().toISOString().slice(0, 10);
  return <>
    <h1>Dettes clients</h1>
    <div className="cartes"><div className={'carte' + (total ? ' alerte' : '')}><span>Total à recevoir</span><strong>{fcfa(total)}</strong><span>{liste.length} client{liste.length > 1 ? 's' : ''}</span></div></div>
    {liste.length ? liste.map((c) => <section key={c.factures[0].id}>
      <h2 style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span>{c.nom}</span><span>{fcfa(c.reste)}</span></h2>
      {c.tel && <p className="note" style={{ marginTop: -8 }}>{c.tel} · <a href={`https://wa.me/${c.tel.replace(/\D/g, '').replace(/^(?=\d{9}$)/, '221')}?text=${encodeURIComponent(`Bonjour ${c.nom}, petit rappel : il reste ${fcfa(c.reste)} à régler à ${s.boutique.nom}. Merci !`)}`}>Envoyer un rappel WhatsApp</a></p>}
      <div className="liste">{c.factures.map((d) => <Link key={d.id} href={`/b/documents/${d.id}`}>
        <span>{d.numero}<small>{date(d.created_at)}{d.echeance ? ` · à payer le ${date(d.echeance)}` : ''}</small></span>
        <span className="droite">{fcfa(d.total - d.paye)}{d.echeance && d.echeance < aujourdhui && <><br /><span className="badge rouge">En retard</span></>}</span>
      </Link>)}</div>
    </section>) : <p className="note">Aucune dette. Tout le monde a payé.</p>}
  </>;
}
