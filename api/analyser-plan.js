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
const LIMITE_GRATUIT_PAR_HEURE = 5;
const FIN_GRATUIT = Date.parse("2027-01-05T23:59:59+01:00");
const DELAI_CORRECTION = 25000;
const MAX_CORRECTIONS = 2;
const comptage = new Map();
const comptageGratuit = new Map();
let globalGratuit = { deb: 0, n: 0 };

const TYPES = {
  "image/jpeg": "jpeg", "image/jpg": "jpeg", "image/png": "png",
  "image/gif": "gif", "image/webp": "webp", "application/pdf": "pdf"
};

const SYSTEME = "Tu es un lecteur de plans de construction expert en normes bâtiment RT2012/CCMI pour projets résidentiels en Afrique de l'Ouest (Caméroun, Sénégal, Côte d'Ivoire, etc.). Réponds UNIQUEMENT avec un objet JSON valide, sans texte autour, avec les clés : type_plan, nom, niveaux, fondation, axesX, axesY, semelle, poteau_cm, poutre_largeur_cm, poutre_hauteur_cm, dalle, mur_ext_cm, cloison_cm, hauteur, toiture, couverture, pieces, contour, confiance, champs_manquants, rects. rects est OBLIGATOIRE : la liste de TOUTES les pièces et vérandas du plan, chacune {\"nom\",\"x\",\"y\",\"l\",\"p\"} en mètres, origine en haut à gauche, x vers la droite, y vers le bas, mesurées d'axe en axe des murs à partir des cotes, pièces voisines jointives, noms différents (Chambre 1, Chambre 2, Salle bain, Salon, Cuisine, Couloir, Cellier, Rangement, Terrasse, Véranda) ; une pièce non rectangulaire se donne en plusieurs rectangles de même nom. Ajoute \"surface\" à chaque pièce quand le plan écrit sa surface en m². RÈGLES STRICTES : - Toutes les mesures doivent être en mètres (pas de valeurs en cm non converties). - Largeurs de murs : parpaing 10/12/15/20 cm selon norme locale. - Hauteur plafond minimum 2,20 m dans les pièces habitées. - Épaisseurs de dalle respectant la norme en vigueur (généralement 12-20 cm). - Si une donnée est absente, laisse la clé vide ou mets-la dans champs_manquants, NE JAMAIS inventer ou deviner une valeur. - La surface totale calculée doit correspondre à au moins 95 % des surfaces écrites sur le plan. - Les pièces doivent être disjointes (aucune superposition > 0,25 m entre centres de pièces différentes). - Les axesX et axesY doivent avoir au moins 2 valeurs chacune représentant les cotes du plan. - type_plan doit être l'un des : fondation, élévation, dalle, mur, enduit, couverture. - confiance doit être entre 0 et 1 reflétant la qualité de la lecture. - champs_manquants doit lister les champs obligatoires non lus (type_plan, axesX, axesY, fondation au minimum). - rects ne doit pas être vide : minimum 1 pièce. - dimensions hors-plan (portées, hauteurs) doivent être comprises entre 0,5 m et 30 m. - Si le plan comporte des notes ou légendes, les ignorer sauf si elles contiennent des cotes explicites. - Toutes les pièces doivent avoir des dimensions positives (l > 0 et p > 0). - Les noms de pièces doivent être uniques par type (pas deux pièces 'Chambre' sans identificatif). - Le contour du plan, s'il est fourni, doit former un polygone fermé valide avec aire >= 12 m². Sois concis, précis et impérativement conforme aux normes de construction.";

function ecrit(res, code, corps) {
  res.setHeader("Cache-Control", "no-store");
  return res.status(code).json(corps);
}

function echec(code, erreur) {
  return { ok: false, code: code, erreur: erreur };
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

function validerPDF(buf) {
  const contenuPdf = buf.toString("latin1");
  if (contenuPdf.lastIndexOf("%%EOF") < 0) {
    return { valide: false, erreur: "PDF invalide : manque %%EOF à la fin." };
  }
  if (/\/JavaScript|\/OpenAction|\/AA\b/i.test(contenuPdf)) {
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

function limiteGratuiteAtteinte(req) {
  const maintenant = Date.now();
  comptageGratuit.forEach((v, k) => { if (maintenant - v.deb >= 3600000) { comptageGratuit.delete(k); } });
  if (maintenant - globalGratuit.deb >= 3600000) { globalGratuit = { deb: maintenant, n: 0 }; }
  globalGratuit.n++;
  if (globalGratuit.n > LIMITE_GLOBALLE_PAR_HEURE) { return "global"; }
  const h = (req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"])) || "";
  const ip = String(h).split(",")[0].trim() || "inconnu";
  const id = crypto.createHash("sha256").update("gratuit:" + ip).digest("hex").slice(0, 32);
  const entree = comptageGratuit.get(id);
  if (!entree) { comptageGratuit.set(id, { deb: maintenant, n: 1 }); return ""; }
  entree.n++;
  return entree.n > LIMITE_GRATUIT_PAR_HEURE ? "ip" : "";
}

async function appelerDeepSeek(cleApi, messages, tentative = 1) {
  const maxTentatives = 3;
  if (tentative > maxTentatives) { return null; }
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
    if (!r.ok) {
      console.error("DeepSeek erreur:", r.status, j && j.error && j.error.message);
      if ([502, 503, 429].indexOf(r.status) >= 0 && tentative < maxTentatives) {
        return await appelerDeepSeek(cleApi, messages, tentative + 1);
      }
      return null;
    }
    const choix = j && j.choices && j.choices[0];
    const contenu = choix && choix.message && choix.message.content;
    console.log("DeepSeek reponse:", choix && choix.finish_reason, String(contenu || "").slice(0, 200));
    return typeof contenu === "string" ? contenu.trim() : "";
  } catch (e) {
    console.error("DeepSeek indisponible", e && (e.name === "AbortError" || e.name === "TimeoutError") ? "timeout 45s" : "reseau");
    if (tentative < maxTentatives) {
      return await appelerDeepSeek(cleApi, messages, tentative + 1);
    }
    return null;
  } finally {
    clearTimeout(minuteur);
  }
}

function parserJson(contenu) {
  const a = contenu.indexOf("{"), b = contenu.lastIndexOf("}");
  if (a < 0 || b <= a) { return null; }
  try {
    const o = JSON.parse(contenu.slice(a, b + 1));
    return o && typeof o === "object" && !Array.isArray(o) ? o : null;
  } catch (e) { return null; }
}

function verifier(rects) {
  const L = (Array.isArray(rects) ? rects : []).filter((r) => r && r.l > 0 && r.p > 0);
  if (!L.length) { return ["Aucune pièce lue."]; }
  const pb = [], aires = {};
  L.forEach((r) => {
    if (!r.nom || !r.l || !r.p) { pb.push("Pièce manquante nom/l/dimensions : " + JSON.stringify(r)); return; }
    const a = aires[r.nom] || (aires[r.nom] = { lue: 0, ecrite: 0 });
    a.lue += r.l * r.p;
    a.ecrite = Number(r.surface) || a.ecrite;
  });
  Object.keys(aires).forEach((n) => {
    const a = aires[n];
    if (a.ecrite && Math.abs(a.lue - a.ecrite) > 0.15 * a.ecrite) {
      pb.push(n + " : " + a.lue.toFixed(2) + " m² calculés pour " + a.ecrite + " m² écrits.");
    }
  });
  L.forEach((r, i) => L.slice(i + 1).forEach((q) => {
    if (r.nom !== q.nom) {
      const x = Math.min(r.x + r.l, q.x + q.l) - Math.max(r.x, q.x);
      const y = Math.min(r.y + r.p, q.y + q.p) - Math.max(r.y, q.y);
      if (x > 0.25 && y > 0.25) { pb.push(r.nom + " et " + q.nom + " se chevauchent."); }
    }
  }));
  L.forEach((r) => {
    if (r.x < 0 || r.y < 0) {
      pb.push("Pièce " + (r.nom || "inconnue") + " a des coordonnées négatives.");
    }
  });
  return pb;
}

async function traiterAnalyse(cleApi, corps, indice, debut) {
  const f = corps.fichier && typeof corps.fichier === "object" ? corps.fichier : {};
  const brutBase64 = String(f.base64 || "");
  if (brutBase64.length > BASE64_MAX + 8) {
    return echec(413, "Fichier trop volumineux (3 Mo maximum). Exportez-le en image compressée.");
  }
  const buf = decodeBase64(brutBase64);
  if (!buf) { return echec(400, "Fichier illisible."); }
  if (buf.length > MAX_BYTES) {
    return echec(413, "Fichier trop volumineux (3 Mo maximum). Exportez-le en image compressée.");
  }

  let detecte = nature(buf);
  if (detecte === "pdf") {
    const pdfVal = validerPDF(buf);
    if (!pdfVal.valide) { return echec(400, pdfVal.erreur); }
  }
  const declare = TYPES[String(f.type || "").toLowerCase()] || "";
  if (!detecte || (declare && declare !== detecte) || (!declare && detecte !== "pdf")) {
    return echec(400, "Format non pris en charge : JPEG, PNG, GIF, WebP ou PDF uniquement.");
  }

  const texte = "Analyse ce plan" + (indice ? " (" + indice + ")" : "") + " et renvoie l'objet json demandé.";
  const messages = [{ role: "system", content: SYSTEME }];
  let fichierId = "";
  let contenu = "";

  try {
    if (detecte === "pdf") {
      const form = new FormData();
      form.append("purpose", "rich_layout_recognition");
      form.append("file", new Blob([buf], { type: "application/pdf" }), "plan.pdf");
      const up = await fetch("https://api.deepseek.com/files", {
        method: "POST",
        headers: { "Authorization": "Bearer " + cleApi },
        body: form,
        signal: AbortSignal.timeout(90000)
      });
      const uj = await up.json().catch(() => ({}));
      if (!up.ok || !/^[A-Za-z0-9_-]{1,128}$/.test(String(uj.id || ""))) {
        console.error("DeepSeek upload", up.status);
        return echec(502, "Lecture du PDF impossible.");
      }
      fichierId = uj.id;
      messages.push({ role: "user", content: [{ type: "file", file_id: fichierId }, { type: "text", text: texte }] });
    } else {
      messages.push({ role: "user", content: [
        { type: "text", text: texte },
        { type: "image_url", image_url: { url: "data:" + f.type + ";base64," + buf.toString("base64"), detail: "high" } }
      ] });
    }

    contenu = await appelerDeepSeek(cleApi, messages);
    if (contenu === null) { return echec(502, "Service IA indisponible. Réessayez."); }
    if (contenu === "") {
      messages.push({ role: "user", content: "Réponds uniquement avec l'objet json demandé, sans commentaire." });
      contenu = await appelerDeepSeek(cleApi, messages);
    }
    if (contenu === null || contenu === "") {
      return echec(502, "Le lecteur IA n'a pas répondu. Réessayez.");
    }

    let brut = parserJson(contenu);
    if (!brut) { return echec(502, "Réponse du lecteur IA invalide. Réessayez."); }

    let problemes = verifier(brut.rects);
    let corrections = 0;
    while (problemes.length && corrections < MAX_CORRECTIONS && Date.now() - debut < DELAI_CORRECTION) {
      messages.push({ role: "assistant", content: contenu });
      messages.push({
        role: "user",
        content: "Ta lecture contient " + problemes.length + " erreurs : " + problemes.join(" ; ") + ". Relis les cotes du plan et renvoie l'objet JSON complet corrigé."
      });
      const suite = await appelerDeepSeek(cleApi, messages);
      if (suite === null || suite === "") { break; }
      const brutCorrige = parserJson(suite);
      if (!brutCorrige) { break; }
      const problemesCorriges = verifier(brutCorrige.rects);
      if (problemesCorriges.length >= problemes.length) { break; }
      brut = brutCorrige;
      contenu = suite;
      problemes = problemesCorriges;
      corrections++;
    }

    const n = REGLES.normaliser(brut, indice);
    return {
      ok: true,
      type_plan: n.donnees.type_plan,
      donnees: n.donnees,
      avertissements: [].concat(problemes, n.avertissements || []),
      champs_estimes: n.champs_estimes,
      rects: Array.isArray(brut.rects) ? brut.rects.slice(0, 60) : []
    };
  } catch (e) {
    console.error("analyser-plan", e && e.message);
    return echec(500, "Analyse interrompue. Réessayez.");
  } finally {
    if (fichierId) {
      try {
        await fetch("https://api.deepseek.com/files/" + encodeURIComponent(fichierId), {
          method: "DELETE",
          headers: { "Authorization": "Bearer " + cleApi },
          signal: AbortSignal.timeout(5000)
        });
      } catch (e) { console.error("DeepSeek suppression", e && e.message); }
    }
  }
}

module.exports.config = { maxDuration: 90 };

module.exports = async (req, res) => {
  if (req.method !== "POST") { return ecrit(res, 405, { ok: false, erreur: "Méthode non autorisée." }); }
  const longueur = Number((req.headers && req.headers["content-length"]) || 0);
  if (longueur > LIMITE_BODY) {
    return ecrit(res, 413, { ok: false, erreur: "Fichier trop volumineux (3 Mo maximum). Exportez-le en image compressée." });
  }
  const cleApi = process.env.DEEPSEEK_API_KEY;
  if (!cleApi) { return ecrit(res, 500, { ok: false, erreur: "Analyse non configurée." }); }

  const corps = req.body && typeof req.body === "object" ? req.body : {};
  const licenceBrute = String(corps.licence || "").trim();
  const periodeGratuite = Date.now() < FIN_GRATUIT;
  if (!licenceBrute) {
    if (!periodeGratuite) { return ecrit(res, 403, { ok: false, erreur: "Pass 7 jours requis pour l'analyse IA." }); }
    const limite = limiteGratuiteAtteinte(req);
    if (limite === "global") {
      return ecrit(res, 429, { ok: false, erreur: "Limite gratuite momentanément saturée. Réessayez plus tard ou prenez le Pass 7 jours." });
    }
    if (limite === "ip") {
      return ecrit(res, 429, { ok: false, erreur: "Limite gratuite atteinte (5 lectures par heure). Réessayez plus tard ou prenez le Pass 7 jours." });
    }
  } else {
    const v = await verifierLicence(licenceBrute, process.env.CHARIOW_API_KEY);
    if (v.http >= 500) { return ecrit(res, 502, { ok: false, erreur: "Vérification impossible pour le moment. Réessayez." }); }
    if (v.http !== 200 || !v.corps.valide || v.corps.offre !== "p7") {
      return ecrit(res, 403, { ok: false, erreur: "Pass 7 jours actif requis pour l'analyse IA." });
    }
    if (limiteAtteinte(licenceBrute)) {
      return ecrit(res, 429, { ok: false, erreur: "Trop d'analyses (30/heure). Réessayez dans une heure." });
    }
  }

  const indication = String(corps.typePlan || "auto");
  const indice = /^[fdc]$/i.test(indication) ? indication.toLowerCase() : "";
  const debut = Date.now();
  try {
    const resultat = await traiterAnalyse(cleApi, corps, indice, debut);
    if (!resultat.ok) {
      return ecrit(res, resultat.code || 500, { ok: false, erreur: resultat.erreur });
    }
    return ecrit(res, 200, resultat);
  } catch (e) {
    console.error("analyser-plan", e && e.message);
    return ecrit(res, 500, { ok: false, erreur: "Analyse interrompue. Réessayez." });
  }
};
