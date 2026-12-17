// Rappels clients : vérification des inscriptions et mise en forme des messages (aucun secret ici).
import { ADRESSE, SITE } from './config.mjs';
import { estUuid, telephone } from './outils.mjs';

export const CENTRES = [['nouveautes', 'Nouveaux produits'], ['promos', 'Promos et offres étudiantes']];
export const estJeton = (j) => typeof j === 'string' && /^[0-9a-f]{32}$/.test(j);

const ligne = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
export const emailValide = (v) => { const e = ligne(v, 120).toLowerCase(); return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(e) ? e : null; };

function pushValide(p) {
  if (!p || typeof p !== 'object') return null;
  const endpoint = ligne(p.endpoint, 800), p256dh = ligne(p.keys?.p256dh ?? p.p256dh, 120), auth = ligne(p.keys?.auth ?? p.auth, 40);
  if (!endpoint.startsWith('https://') || !/^[A-Za-z0-9_-]{80,100}$/.test(p256dh) || !/^[A-Za-z0-9_-]{16,30}$/.test(auth)) return null;
  return { endpoint, p256dh, auth };
}

// Corps reçu du navigateur → valeurs propres, ou { erreur } à afficher au client.
export function abonnementValide(b) {
  if (!b || typeof b !== 'object' || b.site) return { erreur: 'Demande invalide.' };
  const jeton = estJeton(b.jeton) ? b.jeton : null;
  const brutEmail = ligne(b.email, 120), brutWa = ligne(b.whatsapp, 30);
  const email = brutEmail ? emailValide(brutEmail) : null;
  const whatsapp = brutWa ? telephone(brutWa) : null;
  const push = b.push ? pushValide(b.push) : null;
  if (brutEmail && !email) return { erreur: 'Adresse email invalide.' };
  if (brutWa && !whatsapp) return { erreur: 'Numéro WhatsApp sénégalais invalide (exemple : 77 123 45 67).' };
  if (b.push && !push) return { erreur: 'Les notifications ne sont pas disponibles sur ce navigateur.' };
  if (!email && !whatsapp && !push && !jeton) return { erreur: 'Indiquez votre email ou votre numéro WhatsApp, ou activez les notifications.' };
  if (!jeton && b.accord !== true) return { erreur: 'Cochez la case pour accepter de recevoir nos messages.' };
  const choix = (v) => (typeof v === 'boolean' ? v : null);
  return { valeur: { jeton, nom: ligne(b.nom, 60) || null, email, whatsapp, push, nouveautes: choix(b.nouveautes), promos: choix(b.promos), source: ligne(b.source, 30).replace(/[^a-z_]/g, '') || 'site' } };
}

// Copie du panier envoyée au serveur : identifiants et quantités seulement.
export const articlesPanier = (lignes) => (Array.isArray(lignes) ? lignes : [])
  .filter((l) => estUuid(l?.id ?? l?.product_id)).slice(0, 20)
  .map((l) => ({ product_id: l.id ?? l.product_id, quantity: Math.min(5, Math.max(1, Math.floor(Number(l.quantite ?? l.quantity)) || 1)) }));

// Liens des messages : seulement des pages du site.
export const lienSite = (lien) => SITE + (typeof lien === 'string' && /^\/(?!\/)[A-Za-z0-9/_?=&.%-]*$/.test(lien) ? lien : '/');
export const lienGerer = (jeton, action) => `${SITE}/rappels?j=${jeton}${action ? '&' + action + '=1' : ''}`;

const html = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const prenom = (nom) => ligne(nom, 60).split(' ')[0] || '';

export function messageEmail(e) {
  const confirmer = e.motif === 'bienvenue';
  const bouton = confirmer ? ['Confirmer mon adresse', lienGerer(e.jeton, 'confirmer')] : ['Voir sur le site', lienSite(e.lien)];
  const stop = lienGerer(e.jeton, 'stop');
  const bonjour = prenom(e.nom) ? `Bonjour ${prenom(e.nom)},` : 'Bonjour,';
  const corps = `<!doctype html><html lang="fr"><body style="margin:0;background:#f3f5f9;font-family:Arial,Helvetica,sans-serif;color:#0B1F44">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:12px">
<tr><td style="padding:20px 24px;border-bottom:1px solid #e5e9f0"><img src="${SITE}/logo.png" width="38" height="36" alt="" style="vertical-align:middle"> <strong style="font-size:17px;vertical-align:middle">UNIVERS NIBRACE</strong></td></tr>
<tr><td style="padding:24px">
<p style="margin:0 0 12px">${html(bonjour)}</p>
<h1 style="font-size:22px;margin:0 0 12px">${html(e.titre)}</h1>
<p style="font-size:16px;line-height:1.5;margin:0 0 20px">${html(e.message)}</p>
<a href="${html(bouton[1])}" style="display:inline-block;background:#1d4ed8;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold">${bouton[0]}</a>
</td></tr>
<tr><td style="padding:16px 24px;font-size:12px;color:#5b6478;border-top:1px solid #e5e9f0">Univers Nibrace, ${html(ADRESSE)}. Prix étudiant, la qualité au meilleur prix.<br>
${confirmer ? 'Vous n’êtes pas à l’origine de cette inscription ? Ignorez ce message : vous ne recevrez rien d’autre.' : `<a href="${html(stop)}" style="color:#5b6478">Ne plus recevoir ces messages</a> · <a href="${html(lienGerer(e.jeton))}" style="color:#5b6478">Gérer mes rappels</a>`}</td></tr>
</table></td></tr></table></body></html>`;
  const texte = `${bonjour}\n\n${e.titre}\n${e.message}\n\n${bouton[0]} : ${bouton[1]}\n\n--\nUnivers Nibrace, ${ADRESSE}\n${confirmer ? '' : 'Ne plus recevoir ces messages : ' + stop}`;
  return { sujet: e.titre, html: corps, texte, stop };
}

// WhatsApp : modèle validé par Meta avec 4 variables (prénom, message, lien, désinscription).
const variable = (t) => ligne(t, 900).replace(/ {4,}/g, '   ');
export function messageWhatsApp(e, reglages) {
  return {
    messaging_product: 'whatsapp', recipient_type: 'individual', to: String(e.whatsapp).replace(/\D/g, ''), type: 'template',
    template: { name: reglages.whatsapp_modele, language: { code: reglages.whatsapp_langue || 'fr' }, components: [{ type: 'body', parameters: [
      prenom(e.nom) || 'cher client', `${e.titre} : ${e.message}`, lienSite(e.lien), lienGerer(e.jeton, 'stop'),
    ].map((t) => ({ type: 'text', text: variable(t) })) }] },
  };
}

export const messagePush = (e) => ({ titre: e.titre, message: e.message, url: e.motif === 'bienvenue' ? lienGerer(e.jeton) : lienSite(e.lien) });

// Texte du modèle à faire valider dans WhatsApp Manager (catégorie Marketing, langue Français).
export const MODELE_WHATSAPP = 'Bonjour {{1}},\n\n{{2}}\n\nVoir sur notre site : {{3}}\n\nPour ne plus recevoir ces messages : {{4}}\n\nUnivers Nibrace, prix étudiant, la qualité au meilleur prix.';

// UN Gestion : promo à envoyer aux abonnés.
export const CANAUX = [['whatsapp', 'WhatsApp'], ['email', 'Email'], ['push', 'Notifications']];
export function campagneValide({ titre, message, lien, canaux }) {
  const t = ligne(titre, 80), m = ligne(message, 300);
  let l = ligne(lien, 200) || '/';
  try { if (/^https?:\/\//.test(l)) { const u = new URL(l); if (!/(^|\.)universnibrace\.com$/.test(u.hostname)) return { erreur: 'Le lien doit être une page de universnibrace.com.' }; l = u.pathname + u.search; } } catch { return { erreur: 'Lien invalide.' }; }
  if (!/^\/(?!\/)[A-Za-z0-9/_?=&.%-]*$/.test(l)) return { erreur: 'Le lien doit être une page de universnibrace.com.' };
  const c = CANAUX.map(([k]) => k).filter((k) => (canaux || []).includes(k));
  if (t.length < 3) return { erreur: 'Donnez un titre (3 caractères au moins).' };
  if (m.length < 3) return { erreur: 'Écrivez le message.' };
  if (!c.length) return { erreur: 'Choisissez au moins un canal.' };
  return { valeur: { titre: t, message: m, lien: l, canaux: c } };
}

// UN Gestion : réglages d'envoi (les clés secrètes vont à part, dans le coffre de Supabase).
export const FOURNISSEURS_WHATSAPP = {
  meta: { nom: 'Meta (WhatsApp Cloud API)', entete: 'Authorization', exemple: 'https://graph.facebook.com/v21.0/NUMERO_ID/messages' },
  '360dialog': { nom: '360dialog', entete: 'D360-API-KEY', url: 'https://waba-v2.360dialog.io/messages' },
};
export function reglagesValides(v) {
  const email = ligne(v.email_expediteur, 120);
  if (email && !emailValide(email)) return { erreur: 'Adresse d’envoi des emails invalide.' };
  const f = FOURNISSEURS_WHATSAPP[v.fournisseur] || FOURNISSEURS_WHATSAPP.meta;
  const url = ligne(v.whatsapp_url, 300) || f.url || '';
  if (url && !/^https:\/\/[a-z0-9.-]+\//.test(url)) return { erreur: 'Adresse WhatsApp invalide (elle commence par https://).' };
  const modele = ligne(v.whatsapp_modele, 80);
  if (modele && !/^[a-z0-9_]+$/.test(modele)) return { erreur: 'Nom du modèle WhatsApp : minuscules, chiffres et _ seulement.' };
  const h = Math.floor(Number(v.panier_heures));
  return { valeur: { actif: v.actif === true, panier_heures: h >= 1 && h <= 48 ? h : 3, email_expediteur: email.toLowerCase(), whatsapp_url: url, whatsapp_entete: f.entete, whatsapp_modele: modele, whatsapp_langue: 'fr' } };
}

// Les clés collées : on refuse ce qui n'en a pas la forme (un mot de passe rempli par le navigateur, par exemple).
export function clesValides(brevo, whatsapp) {
  const b = String(brevo || '').trim(), w = String(whatsapp || '').trim();
  if (b && !/^xkeysib-[A-Za-z0-9-]{20,200}$/.test(b)) return { erreur: 'Ce n’est pas une clé Brevo : elle commence par « xkeysib- ». Ne mettez pas votre mot de passe.' };
  if (w && (w.length < 30 || w.length > 600 || /\s/.test(w))) return { erreur: 'Ce n’est pas un jeton WhatsApp : copiez le long code donné par votre prestataire. Ne mettez pas votre mot de passe.' };
  return { brevo: b || null, whatsapp: w || null };
}
