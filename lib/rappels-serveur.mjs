import 'server-only';
import crypto from 'node:crypto';
import { rpcServeur } from './supabase.mjs';
import { estJeton } from './rappels.mjs';

// Réglages d'envoi (avec les clés secrètes), relus au plus une fois par minute.
let cache = null;
export async function configRappels() {
  if (cache && cache.t > Date.now() - 60_000) return cache.v;
  const v = await rpcServeur('rappels_config', {});
  cache = { t: Date.now(), v: v || {} };
  return cache.v;
}

export const reponse = (corps, status = 200) => Response.json(corps, { status, headers: { 'Cache-Control': 'no-store' } });
export const refus = (erreur, status = 400) => reponse({ erreur }, status);

// Les formulaires du site seulement (pas d'autres sites ni de robots).
export function depuisLeSite(req) {
  const s = req.headers.get('sec-fetch-site');
  return !s || s === 'same-origin';
}

export async function corpsAvecJeton(req) {
  const b = await req.json().catch(() => null);
  return b && estJeton(b.jeton) ? b : null;
}

export function secretValide(recu, attendu) {
  if (typeof recu !== 'string' || typeof attendu !== 'string' || !attendu) return false;
  const a = Buffer.from(recu), b = Buffer.from(attendu);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
