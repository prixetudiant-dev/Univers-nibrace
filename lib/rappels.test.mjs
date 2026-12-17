import test from 'node:test';
import assert from 'node:assert/strict';
import { abonnementValide, articlesPanier, estJeton, lienSite, messageEmail, messagePush, messageWhatsApp, MODELE_WHATSAPP } from './rappels.mjs';
import { envoyerLot } from './rappels-envoi.mjs';

const J = '0123456789abcdef0123456789abcdef';

test('inscription : contrôles', () => {
  assert.match(abonnementValide({ email: 'a@b.sn' }).erreur, /Cochez/);
  assert.match(abonnementValide({ accord: true }).erreur, /email ou votre numéro/);
  assert.match(abonnementValide({ accord: true, email: 'pas-un-email' }).erreur, /email invalide/);
  assert.match(abonnementValide({ accord: true, whatsapp: '12' }).erreur, /WhatsApp/);
  assert.equal(abonnementValide({ accord: true, email: 'a@b.sn', site: 'robot' }).erreur, 'Demande invalide.');
  const v = abonnementValide({ accord: true, nom: '  Awa  Diop ', email: ' Awa@Exemple.SN ', whatsapp: '77 123 45 67', nouveautes: true, source: 'produit' }).valeur;
  assert.deepEqual(v, { jeton: null, nom: 'Awa Diop', email: 'awa@exemple.sn', whatsapp: '+221771234567', push: null, nouveautes: true, promos: null, source: 'produit' });
  // Un contact déjà inscrit peut changer ses choix sans redonner son accord.
  assert.equal(abonnementValide({ jeton: J, promos: false }).valeur.promos, false);
  assert.match(abonnementValide({ accord: true, push: { endpoint: 'https://x', keys: {} } }).erreur, /notifications/);
  assert.ok(estJeton(J) && !estJeton('abc'));
});

test('panier et liens', () => {
  assert.deepEqual(articlesPanier([{ id: '0d3e11c2-2779-4e85-b00e-c5aee5f99406', quantite: 9 }, { id: 'x', quantite: 1 }]), [{ product_id: '0d3e11c2-2779-4e85-b00e-c5aee5f99406', quantity: 5 }]);
  assert.equal(lienSite('/produit/hp'), 'https://www.universnibrace.com/produit/hp');
  assert.equal(lienSite('https://pirate.sn'), 'https://www.universnibrace.com/');
  assert.equal(lienSite('//pirate.sn'), 'https://www.universnibrace.com/');
});

test('messages', () => {
  const e = { id: 1, canal: 'email', motif: 'prix', titre: 'Le prix a baissé', message: 'HP <b> passe à 200 000 F.', lien: '/produit/hp', jeton: J, nom: 'Awa Diop', email: 'a@b.sn', whatsapp: '+221771234567' };
  const m = messageEmail(e);
  assert.match(m.html, /Bonjour Awa,/);
  assert.match(m.html, /HP &lt;b&gt;/);
  assert.match(m.html, /rappels\?j=0123456789abcdef0123456789abcdef&amp;stop=1/);
  assert.match(messageEmail({ ...e, motif: 'bienvenue' }).html, /Confirmer mon adresse.*|confirmer=1/);
  const w = messageWhatsApp(e, { whatsapp_modele: 'rappel_univers_nibrace', whatsapp_langue: 'fr' });
  assert.equal(w.to, '221771234567');
  assert.deepEqual(w.template.components[0].parameters.map((p) => p.text), ['Awa', 'Le prix a baissé : HP <b> passe à 200 000 F.', 'https://www.universnibrace.com/produit/hp', `https://www.universnibrace.com/rappels?j=${J}&stop=1`]);
  assert.equal((MODELE_WHATSAPP.match(/\{\{\d\}\}/g) || []).length, 4);
  assert.deepEqual(messagePush(e), { titre: 'Le prix a baissé', message: 'HP <b> passe à 200 000 F.', url: 'https://www.universnibrace.com/produit/hp' });
});

test('envoi : Brevo, WhatsApp et erreurs', async () => {
  const appels = [];
  const f = async (u, o) => { appels.push({ u, o }); return u.includes('brevo') ? { ok: true, status: 201 } : { ok: false, status: 400, json: async () => ({ error: { message: 'Template name does not exist' } }) }; };
  const base = { motif: 'campagne', titre: 'Promo', message: '-10 %', lien: '/', jeton: J, nom: 'Awa', email: 'a@b.sn', whatsapp: '+221771234567' };
  const r = await envoyerLot([{ ...base, id: 1, canal: 'email' }, { ...base, id: 2, canal: 'whatsapp' }, { ...base, id: 3, canal: 'push', push_endpoint: null }],
    { brevo_cle: 'cle', email_expediteur: 'contact@universnibrace.com', whatsapp_jeton: 'tok', whatsapp_url: 'https://graph.facebook.com/v21.0/123/messages', whatsapp_modele: 'm', secret: 's' }, f);
  assert.deepEqual(r, [
    { id: 1, ok: true, erreur: null, expire: false },
    { id: 2, ok: false, erreur: 'WhatsApp 400 Template name does not exist', expire: false },
    { id: 3, ok: false, erreur: 'notifications désactivées', expire: true }]);
  assert.equal(appels[0].o.headers['api-key'], 'cle');
  assert.match(JSON.parse(appels[0].o.body).headers['List-Unsubscribe'], /api\/rappels\/desinscription\?j=/);
  assert.equal(appels[1].o.headers.Authorization, 'Bearer tok');
  const [sans] = await envoyerLot([{ ...base, id: 4, canal: 'email' }], {}, f);
  assert.equal(sans.erreur, 'email non configuré');
});

test('UN Gestion : promo et réglages', async () => {
  const { campagneValide, reglagesValides } = await import('./rappels.mjs');
  assert.deepEqual(campagneValide({ titre: ' Promo casques ', message: '-10 % cette semaine', lien: 'https://www.universnibrace.com/ordinateurs/accessoires-dakar', canaux: ['push', 'email', 'fax'] }).valeur,
    { titre: 'Promo casques', message: '-10 % cette semaine', lien: '/ordinateurs/accessoires-dakar', canaux: ['email', 'push'] });
  assert.match(campagneValide({ titre: 'Promo', message: 'Texte', lien: 'https://pirate.sn/x', canaux: ['email'] }).erreur, /universnibrace/);
  assert.match(campagneValide({ titre: 'Promo', message: 'Texte', canaux: [] }).erreur, /canal/);
  assert.equal(campagneValide({ titre: 'Promo', message: 'Texte', canaux: ['email'] }).valeur.lien, '/');
  assert.deepEqual(reglagesValides({ actif: true, panier_heures: '5', email_expediteur: 'Contact@UniversNibrace.com', fournisseur: '360dialog', whatsapp_modele: 'rappel_univers_nibrace' }).valeur,
    { actif: true, panier_heures: 5, email_expediteur: 'contact@universnibrace.com', whatsapp_url: 'https://waba-v2.360dialog.io/messages', whatsapp_entete: 'D360-API-KEY', whatsapp_modele: 'rappel_univers_nibrace', whatsapp_langue: 'fr' });
  assert.match(reglagesValides({ whatsapp_modele: 'Rappel Promo' }).erreur, /minuscules/);
  assert.equal(reglagesValides({ panier_heures: 'x' }).valeur.panier_heures, 3);
});

test('clés : un mot de passe est refusé', async () => {
  const { clesValides } = await import('./rappels.mjs');
  assert.match(clesValides('MonMotDePasse123', '').erreur, /xkeysib/);
  assert.match(clesValides('', 'motdepasse').erreur, /WhatsApp/);
  assert.deepEqual(clesValides('', ''), { brevo: null, whatsapp: null });
  assert.equal(clesValides(' xkeysib-0123456789abcdef0123456789abcdef-AbC ', '').brevo, 'xkeysib-0123456789abcdef0123456789abcdef-AbC');
  assert.equal(clesValides('', 'EAAG' + 'x'.repeat(60)).whatsapp.length, 64);
});
