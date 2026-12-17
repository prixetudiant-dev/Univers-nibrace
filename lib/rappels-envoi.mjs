// Envoi des rappels (email Brevo, WhatsApp, notifications). Appelé par la tâche planifiée de Supabase.
import { messageEmail, messagePush, messageWhatsApp } from './rappels.mjs';
import { clesVapid, envoyerPush } from './push.mjs';

const lire = async (r) => { try { const d = await r.json(); return d?.message || d?.error?.message || d?.error?.error_data?.details || ''; } catch { return ''; } };

export async function envoyerEmail(e, reglages, f = fetch) {
  if (!reglages.brevo_cle || !reglages.email_expediteur) return { erreur: 'email non configuré' };
  if (!e.email) return { erreur: 'pas d’adresse' };
  const m = messageEmail(e);
  const r = await f('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': reglages.brevo_cle, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({
    sender: { name: 'Univers Nibrace', email: reglages.email_expediteur }, to: [{ email: e.email, ...(e.nom ? { name: e.nom } : {}) }],
    subject: m.sujet, htmlContent: m.html, textContent: m.texte, tags: ['rappel-' + e.motif],
    headers: e.motif === 'bienvenue' ? undefined : { 'List-Unsubscribe': `<${m.stop.replace('/rappels?', '/api/rappels/desinscription?')}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  }) });
  return r.ok ? { ok: true } : { erreur: `email ${r.status} ${await lire(r)}`.trim() };
}

export async function envoyerWhatsApp(e, reglages, f = fetch) {
  if (!reglages.whatsapp_jeton || !reglages.whatsapp_url || !reglages.whatsapp_modele) return { erreur: 'WhatsApp non configuré' };
  if (!e.whatsapp) return { erreur: 'pas de numéro' };
  const entete = reglages.whatsapp_entete || 'Authorization';
  const r = await f(reglages.whatsapp_url, { method: 'POST', headers: { 'Content-Type': 'application/json',
    [entete]: entete.toLowerCase() === 'authorization' ? 'Bearer ' + reglages.whatsapp_jeton : reglages.whatsapp_jeton,
  }, body: JSON.stringify(messageWhatsApp(e, reglages)) });
  return r.ok ? { ok: true } : { erreur: `WhatsApp ${r.status} ${await lire(r)}`.trim() };
}

export async function envoyerUn(e, reglages, f = fetch) {
  try {
    if (e.canal === 'email') return await envoyerEmail(e, reglages, f);
    if (e.canal === 'whatsapp') return await envoyerWhatsApp(e, reglages, f);
    if (e.canal === 'push') {
      if (!e.push_endpoint) return { erreur: 'notifications désactivées', expire: true };
      return await envoyerPush({ endpoint: e.push_endpoint, p256dh: e.push_p256dh, auth: e.push_auth }, messagePush(e), clesVapid(reglages.secret), f);
    }
    return { erreur: 'canal inconnu' };
  } catch (err) {
    return { erreur: 'connexion : ' + (err?.message || 'inconnue') };
  }
}

// Envoie un lot, 5 à la fois. Renvoie les résultats à enregistrer dans la base.
export async function envoyerLot(lot, reglages, f = fetch) {
  const resultats = [];
  for (let i = 0; i < lot.length; i += 5) {
    const part = lot.slice(i, i + 5);
    const r = await Promise.all(part.map((e) => envoyerUn(e, reglages, f)));
    part.forEach((e, k) => resultats.push({ id: e.id, ok: !!r[k].ok, erreur: r[k].erreur || null, expire: !!r[k].expire }));
  }
  return resultats;
}
