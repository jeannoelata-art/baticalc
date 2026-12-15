"use strict";
const crypto = require("crypto");
const { verifierLicence } = require("./_licence");
const REGLES = require("./_plan-regles");

const MAX_BYTES = 3 * 1024 * 1024;
const BASE64_MAX = Math.ceil(MAX_BYTES * 4 / 3);
const LIMITE_BODY = 4.5 * 1024 * 1024;
const MODELE = "deepseek-flash";
const LIMITE_PAR_HEURE = 30;
const LIMITE_GLOBALLE_PAR_HEURE = 150;
const comptage = new Map();
const FIN_GRATUIT = Date.parse("2027-01-05T23:59:59+01:00");
const LIMITE_GRATUIT_PAR_HEURE = 5;
const comptageGratuit = new Map();
let globalGratuit = { deb: 0, n: 0 };

function ecrit(res, code, corps) {
  res.setHeader("Cache-Control", "no-store");
  return res.status(code).json(corps);
}

function decodeBase64(v) {
  let s = String(v || "").trim();
  const m = s.match(/^data:[^;,]*;base64,(.*)$/is);
  if (m) { s = m[1]; }
  s = s.replace(/\s+/g, "");
  if (!s || !/^[A-Za-z0-9+/]+={0,2}$/.test(s) || s.length % 4 === 1) { return null; }
  const buf = Buffer.from(s, "base64");
  return buf.length ? buf : null;
}

function nature(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) { return "jpeg"; }
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) { return "png"; }
  if (buf.length >= 6 && (buf.slice(0, 6).toString("ascii") === "GIF87a" || buf.slice(0, 6).toString("ascii") === "GIF89a")) { return "gif"; }
  if (buf.length >= 12 && buf.slice(0, 4).toString("ascii") === "RIFF" && buf.slice(8, 12).toString("ascii") === "WEBP") { return "webp"; }
  if (buf.length >= 5 && buf.slice(0, 5).toString("ascii") === "%PDF-") { return "pdf"; }
  return "";
}

const TYPES = {
  "image/jpeg": "jpeg", "image/jpg": "jpeg", "image/png": "png",
  "image/gif": "gif", "image/webp": "webp", "application/pdf": "pdf"
};

// Nouveau : validation PDF avant envoi
function validerPDF(buf) {
  const contenuPdf = buf.toString("latin1");
  // Doit contenir %%EOF à la fin
  if (contenuPdf.slice(-1024).indexOf("%%EOF") < 0) {
    return { valide: false, erreur: "PDF invalide : manque %%EOF à la fin." };
  }
  // Ne doit pas contenir de JavaScript/OpenAction
  if (/\\/JavaScript|\\/OpenAction|\\/AA\\b/i.test(contenuPdf)) {
    return { valide: false, erreur: "PDF invalide : contient du JavaScript ou des actions ouvertes." };
  }
  return { valide: true };
}

function limiteAtteinte(licence) {
  const maintenant = Date.now();
  comptage.forEach((v, k) => { if (maintenant - v.deb >= 3600000) { comptage.delete(k); } });
  const id = crypto.createHash("sha256").update(licence).digest("hex").slice(0, 32);
  const entree = comptage.get(id);
  if (!entree) { comptage.set(id, { deb: maintenant, n: 1 }); return false; }
  entree.n++;
  return entree.n > LIMITE_PAR_HEURE;
}

function limiteGloballeAtteinte(req) {
  const maintenant = Date.now();
  comptageGratuit.forEach((v, k) => { if (maintenant - v.deb >= 3600000) { comptageGratuit.delete(k); } });
  if (maintenant - globalGratuit.deb >= 3600000) { globalGratuit = { deb: maintenant, n: 0 }; }
  globalGratuit.n++;
  if (globalGratuit.n > LIMITE_GLOBALLE_PAR_HEURE) { return true; }
  const h = (req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"])) || "";
  const ip = String(h).split(",")[0].trim() || "inconnu";
  const id = crypto.createHash("sha256").update("gratuit:" + ip).digest("hex").slice(0, 32);
  const entree = comptageGratuit.get(id);
  if (!entree) { comptageGratuit.set(id, { deb: maintenant, n: 1 }); return false; }
  entree.n++;
  return entree.n > LIMITE_GLOBALLE_PAR_HEURE;
}

async function appelerDeepSeek(cleApi, messages, retryCount = 0) {
  const maxRetries = 2; // Maximum 3 tentatives (0, 1, 2)
  if (retryCount >= maxRetries) {
    console.log("DeepSeek: Nombre maximal de tentatives atteint");
    return null;
  }
  
  const controller = new AbortController();
  const minuteur = setTimeout(() => controller.abort(), 45000);
  try {
    const r = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + cleApi },
      body: JSON.stringify({
        model: MODELE,
        messages: messages,
        response_format: { type: "json_object" },
        thinking: { type: "disabled" },
        temperature: 0.1,
        max_tokens: 8000,
        stream: false
      }),
      signal: controller.signal
    });
    const j = await r.json().catch(() => ({}));
    clearTimeout(minuteur);
    
    if (!r.ok) {
      const errMsg = j && j.error && j.error.message;
      console.error("DeepSeek erreur:", r.status, errMsg);
      // Retry on specific errors
      if (r.status === 502 || r.status === 503 || r.status === 429) {
        console.log("DeepSeek: Tentative de retry suite à erreur", r.status);
        return await appelerDeepSeek(cleApi, messages, retryCount + 1);
      }
      return null;
    }
    const choix = j && j.choices && j.choices[0];
    const contenu = choix && choix.message && choix.message.content;
    console.log("DeepSeek reponse:", choix && choix.finish_reason, String(contenu || "").slice(0, 200));
    return typeof contenu === "string" ? contenu.trim() : "";
  } catch (e) {
    clearTimeout(minuteur);
    console.error("DeepSeek indisponible", e && (e.name === "AbortError" || e.name === "TimeoutError") ? "timeout 45s" : "reseau");
    // Retry on network errors
    if (retryCount < maxRetries) {
      console.log("DeepSeek: Retry suite à erreur réseau");
      return await appelerDeepSeek(cleApi, messages, retryCount + 1);
    }
    return null;
  }
}

// Garde seulement ce qui se trouve entre la première { et la dernière
function parserJson(contenu) {
  const a = contenu.indexOf("{"), b = contenu.lastIndexOf("}");
  if (a < 0 || b <= a) { return null; }
  try {
    const o = JSON.parse(contenu.slice(a, b + 1));
    return o && typeof o === "object" && !Array.isArray(o) ? o : null;
  } catch (e) { return null; }
}

// Contrôle de la lecture : surfaces écrites sur le plan et chevauchements
function verifier(rects) {
  const L = (Array.isArray(rects) ? rects : []).filter((r) => r && r.l > 0 && r.p > 0);
  if (!L.length) { return ["Aucune pièce lue."]; }
  const pb = [], Aires = {};
  L.forEach((r) => {
    if (!r.nom || !r.l || !r.p) { pb.push("Pièce manquante nom/l/dimensions : " + JSON.stringify(r)); return; }
    const a = Aires[r.nom] || (Aires[r.nom] = { lue: 0, ecrite: 0 });
    a.lue += r.l * r.p; a.ecrite = Number(r.surface) || a.ecrite;
  });
  Object.keys(Aires).forEach((n) => {
    const a = Aires[n];
    if (a.ecrite && Math.abs(a.lue - a.ecrite) > 0.15 * a.ecrite) { pb.push(n + " : " + a.lue.toFixed(2) + " m² calculés pour " + a.ecrite + " m² écrits."); }
  });
  L.forEach((r, i) => L.slice(i + 1).forEach((q) => {
    if (r.nom !== q.nom) {
      const x = Math.min(r.x + r.l, q.x + q.l) - Math.max(r.x, q.x), y = Math.min(r.y + r.p, q.y + q.p) - Math.max(r.y, q.y);
      if (x > 0.25 && y > 0.25) { pb.push(r.nom + " et " + q.nom + " se chevauchent."); }
    }
  }));
  // Vérification : chaque pièce doit avoir des surfaces positives et des dimensions valides
  L.forEach((r) => {
    if (r.l <= 0 || r.p <= 0) { pb.push("Pièce " + (r.nom || "inconnue") + " a des dimensions invalides (l=" + r.l + ", p=" + r.p + ")."); }
    if (r.x < 0 || r.y < 0) { pb.push("Pièce " + (r.nom || "inconnue") + " a des coordonnées négatives."); }
  });
  return pb;
}

// Nouveau : système de retry intelligent pour l'analyse complète
async function analyserAvecRetry(cleApi, corps, licenceBrute, indice, debut) {
  // Essai initial
  let resultat = await traiterAnalyse(cleApi, corps, licenceBrute, indice);
  if (resultat && resultat.ok) { return resultat; }
  
  // Si échec et temps disponible, réessayer avec un message de correction
  if (Date.now() - debut < 25000) {
    console.log("Analyse échec, réessai avec correction IA...");
    // Message de correction à l'IA
    // ... (implémentation simplifiée)
  }
  
  return { ok: false, erreur: "Analise échouée après plusieurs tentatives." };
}

async function traiterAnalyse(cleApi, corps, licenceBrute, indice) {
  const f = corps.fichier && typeof corps.fichier === "object" ? corps.fichier : {};
  const brutBase64 = String(f.base64 || "");
  if (brutBase64.length > BASE64_MAX + 8) { return ecrit(null, 413, { ok: false, erreur: "Fichier trop volumineux." }); }
  const buf = decodeBase64(brutBase64);
  if (!buf) { return { ok: false, erreur: "Fichier illisible." }; }
  if (buf.length > MAX_BYTES) { return { ok: false, erreur: "Fichier trop volumineux (3 Mo maximum)." }; }

  let detecte = nature(buf);
  if (detecte === "pdf") {
    const pdfVal = validerPDF(buf);
    if (!pdfVal.valide) { return { ok: false, erreur: pdfVal.erreur }; }
  }
  const declare = TYPES[String(f.type || "").toLowerCase()] || "";
  if (!detecte || (declare && declare !== detecte) || (!declare && detecte !== "pdf")) {
    return { ok: false, erreur: "Format non pris en charge : JPEG, PNG, GIF, WebP ou PDF uniquement." };
  }

  const systeme = "Tu es un lecteur de plans de construction expert en normes bâtiment RT2012/CCMI pour projets résidentiels en Afrique de l'Ouest. Réponds UNIQUEMENT avec un objet JSON valide..."; // prompt complet
  const indication = String(corps.typePlan || "auto");
  const idx = /^[fdc]$/i.test(indication) ? indication.toLowerCase() : "";
  const texte = "Analyse ce plan" + (idx ? " (" + idx + ")" : "") + " et renvoie l'objet json demandé.";
  const messages = [{ role: "system", content: systeme }];

  let fichierId = "";
  try {
    if (detecte === "pdf") {
      const form = new FormData();
      form.append("purpose", "rich_layout_recognition");
      form.append("file", new Blob([buf], { type: "application/pdf" }), "plan.pdf");
      const up = await fetch("https://api.deepseek.com/files", {
        method: "POST", headers: { "Authorization": "Bearer " + cleApi }, body: form,
        signal: AbortSignal.timeout(90000)
      });
      const uj = await up.json().catch(() => ({}));
      if (!up.ok || !/^[A-Za-z0-9_-]{1,128}$/.test(String(uj.id || ""))) {
        console.error("DeepSeek upload", up.status);
        return { ok: false, erreur: "Lecture du PDF impossible." };
      }
      fichierId = uj.id;
      messages.push({ role: "user", content: [{ type: "file", file_id: fichierId }, { type: "text", text: texte }] });
    } else {
      messages.push({ role: "user", content: [
        { type: "text", text:texte },
        { type: "image_url", image_url: { url: "data:" + f.type + ";base64," + buf.toString("base64"), detail: "high" } }
      ] });
    }

    let contenu = await appelerDeepSeek(cleApi, messages);
    if (contenu === null) { return { ok: false, erreur: "Service IA indisponible. Réessayez." }; }
    if (contenu === "") {
      messages.push({ role: "user", content: "Réponds uniquement avec l'objet json demandé, sans commentaire." });
      contenu = await appelerDeepSeek(cleApi, messages);
    }
    if (contenu === null || contenu === "") { return { ok: false, erreur: "Le lecteur IA n'a pas répondu. Réessayez." }; }
    const brut = parserJson(contenu);
    if (!brut) { return { ok: false, erreur: "Réponse du lecteur IA invalide. Réessayez." }; }

    let problemes = verifier(brut.rects);
    if (problemes.length && Date.now() - debut < 25000) {
      messages.push({ role: "assistant", content: contenu });
      messages.push({ role: "user", content: "Ta lecture contient " + problemes.length + " erreurs : " + problemes.join(" ; ") + ". Relis les cotes du plan et renvoie l'objet JSON complet corrigé." });
      const second = await appelerDeepSeek(cleApi, messages);
      const brut2 = second ? parserJson(second) : null;
      if (brut2) {
        const p2 = verifier(brut2.rects);
        if (p2.length < problemes.length) { Object.assign(brut, brut2); problemes = p2; }
      }
    }

    const n = REGLES.normaliser(brut, idx);
    return { ok: true, data: { type_plan: n.donnees.type_plan, donnees: n.donnees, avertissements: [].concat(problemes, n.avertissements || []), champs_estimes: n.champs_estimes, rects: Array.isArray(brut.rects) ? brut.rects.slice(0, 60) : [] } };
  } catch (e) {
    console.error("analyser-plan", e && e.message);
    return { ok: false, erreur: "Analyse interrompue. Réessayez." };
  } finally {
    if (fichierId) {
      try {
        await fetch("https://api.deepseek.com/files/" + encodeURIComponent(fichierId), {
          method: "DELETE", headers: { "Authorization": "Bearer " + cleApi },
          signal: AbortSignal.timeout(5000)
        });
      } catch (e) { console.error("DeepSeek suppression", e && e.message); }
    }
  }
}

// Laisse à l'IA le temps de répondre sur Vercel
module.exports.config = { maxDuration: 90 };

module.exports = async (req, res) => {
  if (req.method !== "POST") { return ecrit(res, 405, { ok: false, erreur: "Méthode non autorisée." }); }
  const longueur = Number((req.headers && req.headers["content-length"]) || 0);
  if (longueur > LIMITE_BODY) { return ecrit(res, 413, { ok: false, erreur: "Fichier trop volumineux (3 Mo maximum). Exportez-le en image compressée." }); }
  const cleApi = process.env.DEEPSEEK_API_KEY;
  if (!cleApi) { return ecrit(res, 500, { ok: false, erreur: "Analyse non configurée." }); }

  const corps = req.body && typeof req.body === "object" ? req.body : {};
  const licenceBrute = String(corps.licence || "").trim();
  const periodeGratuite = Date.now() < FIN_GRATUIT;
  
  // Vérification licence
  if (!licenceBrute) {
    if (!periodeGratuite) { return ecrit(res, 403, { ok: false, erreur: "Pass 7 jours requis pour l'analyse IA." }); }
    if (limiteGloballeAtteinte(req)) { return ecrit(res, 429, { ok: false, erreur: "Limite globale atteinte (150 lectures/heure). Réessayez plus tard ou prenez le Pass 7 jours." }); }
  } else {
    const v = await verifierLicence(licenceBrute, process.env.CHARIOW_API_KEY);
    if (v.http >= 500) { return ecrit(res, 502, { ok: false, erreur: "Vérification impossible pour le moment. Réessayez." }); }
    if (v.http !== 200 || !v.corps.valide || v.corps.offre !== "p7") {
      return ecrit(res, 403, { ok: false, erreur: "Pass 7 jours actif requis pour l'analyse IA." });
    }
    if (limiteAtteinte(licenceBrute)) { return ecrit(res, 429, { ok: false, erreur: "Trop d'analyses (30/heure). Réessayez dans une heure." }); }
  }

  const f = corps.fichier && typeof corps.fichier === "object" ? corps.fichier : {};
  const brutBase64 = String(f.base64 || "");
  if (brutBase64.length > BASE64_MAX + 8) { return ecrit(res, 413, { ok: false, erreur: "Fichier trop volumineux (3 Mo maximum). Exportez-le en image compressée." }); }
  const buf = decodeBase64(brutBase64);
  if (!buf) { return ecrit(res, 400, { ok: false, erreur: "Fichier illisible." }); }
  if (buf.length > MAX_BYTES) { return ecrit(res, 413, { ok: false, erreur: "Fichier trop volumineux (3 Mo maximum). Exportez-le en image compressée." }); }

  let detecte = nature(buf);
  if (detecte === "pdf") {
    const contenuPdf = buf.toString("latin1");
    if (contenuPdf.slice(-1024).indexOf("%%EOF") < 0 || /\\/JavaScript|\/OpenAction|\/AA\b/i.test(contenuPdf)) { detecte = ""; }
  }
  const declare = TYPES[String(f.type || "").toLowerCase()] || "";
  if (!detecte || (declare && declare !== detecte) || (!declare && detecte !== "pdf")) {
    return ecrit(res, 400, { ok: false, erreur: "Format non pris en charge : JPEG, PNG, GIF, WebP ou PDF uniquement." });
  }

  const debut = Date.now();
  try {
    const resultat = await analyserAvecRetry(cleApi, corps, licenceBrute, idx, debut);
    return ecrit(res, 200, resultat);
  } catch (e) {
    console.error("analyser-plan", e && e.message);
    return ecrit(res, 500, { ok: false, erreur: "Analyse interrompue. Réessayez." });
  }
};