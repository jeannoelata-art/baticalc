"use strict";
const OFFRES = require("./_offres");

async function verifierLicence(cleBrute, cleApi) {
  if (!cleApi) { return { http: 500, corps: { erreur: "Vérification non configurée." } }; }
  const cle = String(cleBrute || "").trim();
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(cle)) {
    return { http: 400, corps: { valide: false, erreur: "Clé non valide." } };
  }
  try {
    const r = await fetch("https://api.chariow.com/v1/licenses?per_page=20&search=" + encodeURIComponent(cle), {
      headers: { "Authorization": "Bearer " + cleApi },
      signal: AbortSignal.timeout(10000)
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error("Chariow licences", r.status);
      return { http: 502, corps: { erreur: "Vérification impossible pour le moment. Réessayez." } };
    }
    const lic = (j.data || []).find((x) => x && x.license && x.license.key === cle);
    if (!lic) {
      return { http: 200, corps: { valide: false, erreur: "Clé introuvable. Vérifiez qu'elle est bien copiée en entier." } };
    }
    const offre = Object.keys(OFFRES).find((k) => OFFRES[k].id === (lic.product && lic.product.id));
    if (!offre) {
      return { http: 200, corps: { valide: false, erreur: "Cette clé ne correspond à aucune offre BatiCalc." } };
    }
    const statut = lic.status || (lic.license && lic.license.status);
    const dateExp = lic.expires_at || (lic.license && lic.license.expires_at);
    const exp = dateExp ? Date.parse(dateExp) : null;
    const expire = exp === null ? false : !Number.isFinite(exp) || exp <= Date.now();
    const valide = (statut === "active" || statut === "pending_activation") && !expire;
    let erreur;
    if (!valide) {
      erreur = statut === "revoked" ? "Cette clé a été annulée."
        : (statut === "expired" || expire) ? "Cette clé a expiré."
        : "Cette clé n'est pas utilisable.";
    }
    return {
      http: 200,
      corps: {
        valide: valide,
        erreur: erreur,
        statut: statut,
        offre: offre,
        jours: OFFRES[offre].jours,
        expire_le: dateExp || null
      }
    };
  } catch (e) {
    console.error("verifier", e && e.name === "TimeoutError" ? "timeout" : "réseau");
    return { http: 502, corps: { erreur: "Service injoignable. Réessayez." } };
  }
}

module.exports = { verifierLicence: verifierLicence };
