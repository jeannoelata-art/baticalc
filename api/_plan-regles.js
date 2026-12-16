"use strict";

const FONDATIONS = [
  [/puits|pie[uù]/i, "p"],
  [/radier/i, "r"],
  [/mixte/i, "m"],
  [/filante|longrine/i, "l"],
  [/isol[eé]e|semelle/i, "i"]
];

const FONDATION_NORMES = {
  "p": { epaisseur_min: 0.8, epaisseur_max: 2.0, comment: "Fondation par pieu : profondeur minimale selon type de sol" },
  "r": { epaisseur_min: 0.5, epaisseur_max: 1.5, comment: "Radier : epaisseur minimale pour repartir les charges" },
  "m": { epaisseur_min: 0.6, epaisseur_max: 2.0, comment: "Fondation mixte : combinaison pieu/radier" },
  "l": { epaisseur_min: 0.5, epaisseur_max: 1.2, comment: "Filante/longrine : dimensions selon charge murale" },
  "i": { epaisseur_min: 0.8, epaisseur_max: 2.5, comment: "Semelle isolée : largeur selon charge colonne/poteau" }
};

const AVERTISSEMENT_PRO = "Plans schématiques et indicatifs : à vérifier et valider par un professionnel avant tout chantier.";

function nettoyerTexte(v, max) {
  if (v === null || v === undefined) { return ""; }
  let s = String(v).replace(/[<>"'`]/g, "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "");
  s = s.replace(/[\n\r\t]+/g, " ").replace(/\s+/g, " ").trim();
  return max > 0 ? s.slice(0, max) : s;
}

function nombre(v) {
  if (typeof v === "number") { return Number.isFinite(v) ? v : NaN; }
  if (typeof v !== "string") { return NaN; }
  const s = v.trim().replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(s) ? parseFloat(s) : NaN;
}

function borne(v, min, max, defaut) {
  const n = nombre(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : defaut;
}

function listeMesures(v, min, max, maxCount) {
  const brut = Array.isArray(v) ? v : String(v === null || v === undefined ? "" : v).split(/[\s;,]+/);
  const out = [];
  let rejete = false;
  for (let i = 0; i < brut.length && out.length < maxCount; i++) {
    const n = nombre(brut[i]);
    if (Number.isFinite(n) && n >= min && n <= max) { out.push(Math.round(n * 100) / 100); }
    else if (String(brut[i]).trim() !== "") { rejete = true; }
  }
  return { valeurs: out, rejete: rejete };
}

function typeDepuis(v) {
  const s = nettoyerTexte(v, 120).toLowerCase();
  if (!s) { return ""; }
  if (/^[fdc]$/.test(s)) { return s; }
  if (/fondation|semelle|radier|fond|longrine|pieu|infra/.test(s)) { return "f"; }
  if (/coffrage|coffre|poutre|dalle|poteau|ferraillage|armature|structure|linteau|chainage/.test(s)) { return "c"; }
  if (/distribution|distrib|plan|pi[eè]ce|rdc|r\s*\+|étage|etage|rez|implantation|masse|amenagement|architect|coupe|facade|elevation|toiture|charpente|plomberie|electri|menuiserie|sous-sol|garage/.test(s)) { return "d"; }
  return "";
}

function niveauxDepuis(v, estimes) {
  const s = nettoyerTexte(v, 80).toLowerCase();
  let m = s.match(/r\s*\+\s*(\d+)/);
  if (m) { return Math.max(1, Math.min(20, parseInt(m[1], 10) + 1)); }
  m = s.match(/(\d+)\s*(?:étage|etage)/);
  if (m) { return Math.max(1, Math.min(20, parseInt(m[1], 10) + 1)); }
  if (/plain.?pied|\brdc\b|rez.?de.?chauss[ée]e/.test(s)) { return 1; }
  const n = nombre(v);
  if (Number.isFinite(n) && n >= 1 && n <= 20) { return Math.round(n); }
  estimes.push("niveaux");
  return 1;
}

function fondationDepuis(v, estimes, avertissements) {
  const s = nettoyerTexte(v, 120);
  if (!s) { estimes.push("fondation"); return ""; }
  for (let i = 0; i < FONDATIONS.length; i++) {
    if (FONDATIONS[i][0].test(s)) { return FONDATIONS[i][1]; }
  }
  avertissements.push("Type de fondation non reconnu : " + s + " - à préciser dans le formulaire.");
  return "";
}

function enumDepuis(v, paires, defaut) {
  const s = nettoyerTexte(v, 100).toLowerCase();
  if (!s) { return defaut; }
  for (let i = 0; i < paires.length; i++) {
    if (paires[i][0].test(s)) { return paires[i][1]; }
  }
  return defaut;
}

function reglesIndicatives(n, fond) {
  const N = Math.max(1, Math.min(20, Math.round(n) || 1));
  let ps = N <= 3 ? 20 : N <= 5 ? 25 : N <= 8 ? 30 : N <= 13 ? 40 : 50;
  const pb = N <= 3 ? 20 : N <= 8 ? 25 : 30;
  const ph = N <= 3 ? 30 : N <= 8 ? 40 : 50;
  let sem;
  if (fond === "p") { sem = 0.9; }
  else if (fond === "x") { sem = 0.5; }
  else if (fond === "l") { sem = N <= 3 ? 0.6 : N <= 8 ? 0.8 : 1.2; }
  else { sem = N <= 3 ? 1 : N <= 5 ? 1.3 : N <= 8 ? 1.6 : N <= 13 ? 2.2 : 2.8; }
  return { ps: ps, pb: pb, ph: ph, sem: sem };
}

function validerContour(v) {
  const points = [];
  if (!Array.isArray(v)) { return { points: points, aire: 0, valide: false }; }
  for (let i = 0; i < v.length && i < 60; i++) {
    const p = v[i];
    if (!Array.isArray(p) || p.length < 2) { continue; }
    const x = nombre(p[0]), y = nombre(p[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 2000 || Math.abs(y) > 2000) { continue; }
    const pt = [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
    const last = points[points.length - 1];
    if (last && Math.abs(last[0] - pt[0]) < 0.01 && Math.abs(last[1] - pt[1]) < 0.01) { continue; }
    points.push(pt);
  }
  if (points.length > 1) {
    const a = points[0], b = points[points.length - 1];
    if (Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01) { points.pop(); }
  }
  // retire les points colinéaires pour stabiliser les formes irrégulières
  while (points.length > 3) {
    const out = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[(i + points.length - 1) % points.length];
      const b = points[i];
      const c = points[(i + 1) % points.length];
      const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(cross) > 0.01) { out.push(b); }
    }
    if (out.length === points.length) { break; }
    points.length = 0;
    Array.prototype.push.apply(points, out);
    if (out.length < 3) { break; }
  }
  if (points.length < 3) { return { points: [], aire: 0, valide: false }; }
  let ar = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    ar += a[0] * b[1] - b[0] * a[1];
  }
  const aire = Math.abs(ar) / 2;
  return { points: points, aire: Math.round(aire * 100) / 100, valide: aire >= 12 };
}

const EQ_ALIAS = [
  [/wc|toilet|w\.?c/i, "wc"],
  [/lavabo|vasque/i, "lavabo"],
  [/douche/i, "douche"],
  [/baignoire|bain/i, "baignoire"],
  [/evier|[ée]vier/i, "evier"],
  [/plaque|cuisini|four|gazini/i, "plaque_cuisson"],
  [/r[ée]frig|frigo/i, "frigo"],
  [/lave.?linge|machine.*laver/i, "lave_linge"],
  [/chauffe.?eau|ballon/i, "chauffe_eau"],
  [/lit/i, "lit"],
  [/armoire|placard|dressing|penderie/i, "armoire"],
  [/table/i, "table"],
  [/chaise/i, "chaise"],
  [/canap|salon(?! de bain)/i, "canape"],
  [/tv|t[ée]l[ée]/i, "tv"],
  [/bureau/i, "bureau"],
  [/porte/i, "porte"],
  [/fen[êe]tre|vitrage/i, "fenetre"],
  [/clim|split/i, "clim"],
  [/lavabo.?double|double.?vasque/i, "lavabo"]
];

function normaliserEquipements(v) {
  const brut = Array.isArray(v) ? v : String(v || "").split(/[,;|]+/);
  const out = [];
  brut.forEach((x) => {
    const s = nettoyerTexte(x, 40).toLowerCase();
    if (!s) { return; }
    let code = "";
    for (let i = 0; i < EQ_ALIAS.length; i++) {
      if (EQ_ALIAS[i][0].test(s)) { code = EQ_ALIAS[i][1]; break; }
    }
    if (!code) { code = s.replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 30); }
    if (code && out.indexOf(code) < 0) { out.push(code); }
  });
  return out.slice(0, 20);
}

function typePieceDepuisEquipements(eq) {
  const e = Array.isArray(eq) ? eq : [];
  if (e.some((x) => ["wc", "lavabo", "douche", "baignoire"].indexOf(x) >= 0)) { return "salle_bain"; }
  if (e.some((x) => ["evier", "plaque_cuisson", "frigo"].indexOf(x) >= 0)) { return "cuisine"; }
  if (e.some((x) => ["lit", "armoire"].indexOf(x) >= 0)) { return "chambre"; }
  if (e.some((x) => ["canape", "tv"].indexOf(x) >= 0)) { return "salon"; }
  if (e.some((x) => ["bureau"].indexOf(x) >= 0)) { return "bureau"; }
  return "";
}

function typePiece(nom, eq) {
  const parEq = typePieceDepuisEquipements(eq);
  if (parEq) { return parEq; }
  const s = nettoyerTexte(nom, 80).toLowerCase();
  if (!s) return "";
  if (/salle.*bain|bain|wc|toilet|sanitaire|douche/.test(s)) return "salle_bain";
  if (/cuisine|kitchen|kit.chen/.test(s)) return "cuisine";
  if (/salon|s[ée]jour|living|sitting/.test(s)) return "salon";
  if (/chambre|bed/.test(s)) return "chambre";
  if (/couloir|hall|entr[ée]e|circulation|d[ée]gagement/.test(s)) return "couloir";
  if (/cellier|pantry|d[ée]barras|buanderie|rangement|linge/.test(s)) return "cellier";
  if (/terrasse|v[ée]randa|balcon/.test(s)) return "terrasse";
  if (/garage|carport/.test(s)) return "garage";
  if (/escalier|stairs/.test(s)) return "escalier";
  if (/bureau|office/.test(s)) return "bureau";
  return "";
}

function nomPieceCanonique(nom, eq, indexParType) {
  const t = typePiece(nom, eq);
  const labels = { salle_bain: "Salle d'eau", cuisine: "Cuisine", salon: "Séjour", chambre: "Chambre", couloir: "Couloir", cellier: "Cellier", terrasse: "Terrasse", garage: "Garage", escalier: "Escalier", bureau: "Bureau" };
  const base = labels[t] || nettoyerTexte(nom, 40) || "Pièce";
  if (!t) { return base; }
  indexParType[t] = (indexParType[t] || 0) + 1;
  const n = indexParType[t];
  if (t === "chambre") { return n === 1 ? "Chambre principale" : "Chambre " + n; }
  if (t === "salle_bain") { return n === 1 ? "Salle d'eau" : "Salle d'eau " + n; }
  if (n === 1) { return base; }
  return base + " " + n;
}

function reglesDimensionPiece(nom, l, p) {
  const avertissements = [];
  const type = typePiece(nom);
  if (l <= 0 || l > 30) { avertissements.push("Longueur " + l + " m hors norme pour pièce " + nom); }
  if (p <= 0 || p > 30) { avertissements.push("Profondeur " + p + " m hors norme pour pièce " + nom); }
  if (type === "chambre" && p < 2.5) { avertissements.push("Largeur chambre " + p + " m peut être étroite (minimum 2,50 m)."); }
  if (type === "salle_bain" && l * p > 20) { avertissements.push("Salle de bain " + (l * p).toFixed(1) + " m² grande ; vérifier l'usage."); }
  return avertissements;
}

function normaliser(brut, indice) {
  const src = brut && typeof brut === "object" && !Array.isArray(brut) ? brut : {};
  const avertissements = [];
  const estimes = [];
  const manquants = [];
  const d = {
    type_plan: "", nom: "", niveaux: 1, fondation: "", axesX: [], axesY: [], semelle: 1,
    poteau_cm: 20, poutre_largeur_cm: 20, poutre_hauteur_cm: 30, dalle: "", mur_ext_cm: 15,
    cloison_cm: 12, hauteur: 3, toiture: "", couverture: "", pieces: [], pieces_detaillees: [], contour: [],
    contour_aire: 0, confiance: 0, champs_manquants: []
  };

  d.type_plan = indice ? typeDepuis(indice) : typeDepuis(src.type_plan);
  if (!d.type_plan) { manquants.push("type_plan"); }
  d.nom = nettoyerTexte(src.nom, 80);
  d.niveaux = niveauxDepuis(src.niveaux, estimes);
  d.fondation = fondationDepuis(src.fondation, estimes, avertissements);

  const X = listeMesures(src.axesX, 0.5, 30, 30);
  const Y = listeMesures(src.axesY, 0.5, 30, 30);
  d.axesX = X.valeurs;
  d.axesY = Y.valeurs;
  if (X.rejete || Y.rejete) { avertissements.push("Certaines portées étaient hors limites (0,5 à 30 m) et ont été ignorées."); }
  if (!d.axesX.length) { manquants.push("axesX"); }
  if (!d.axesY.length) { manquants.push("axesY"); }

  const reg = reglesIndicatives(d.niveaux, d.fondation);
  const champ = (cle, min, max, defaut) => {
    const v = src[cle];
    if (v === null || v === undefined || v === "" || !Number.isFinite(nombre(v))) { estimes.push(cle); return defaut; }
    return borne(v, min, max, defaut);
  };
  d.semelle = champ("semelle", 0.3, 6, reg.sem);
  d.poteau_cm = champ("poteau_cm", 12, 100, reg.ps);
  d.poutre_largeur_cm = champ("poutre_largeur_cm", 12, 80, reg.pb);
  d.poutre_hauteur_cm = champ("poutre_hauteur_cm", 15, 120, reg.ph);
  d.mur_ext_cm = champ("mur_ext_cm", 10, 40, 15);
  d.cloison_cm = champ("cloison_cm", 5, 20, 12);
  d.hauteur = champ("hauteur", 2.2, 6, 3);

  d.dalle = enumDepuis(src.dalle, [[/corps|creux|nervure/, "c"], [/pleine|massive/, "p"]], "");
  d.toiture = enumDepuis(src.toiture, [[/terrasse/, "t"], [/charpente|toiture|pente/, "c"]], "");
  d.couverture = enumDepuis(src.couverture, [[/tuile/, "tuile"], [/t[ôo]le/, "tole"]], "");
  if (!d.dalle) { estimes.push("dalle"); }
  if (!d.toiture) { estimes.push("toiture"); }

  if (Array.isArray(src.pieces)) {
    for (let i = 0; i < Math.min(src.pieces.length, 20); i++) {
      const ligne = Array.isArray(src.pieces[i]) ? src.pieces[i] : [];
      const rang = [];
      for (let j = 0; j < Math.min(ligne.length, 20); j++) { rang.push(nettoyerTexte(ligne[j], 30) || "Pièce"); }
      if (rang.length) { d.pieces.push(rang); }
    }
  }

  const rectsBruts = Array.isArray(src.rects) ? src.rects : [];
  const indexType = {};
  for (let i = 0; i < Math.min(rectsBruts.length, 80); i++) {
    const r = rectsBruts[i] && typeof rectsBruts[i] === "object" ? rectsBruts[i] : {};
    const x = nombre(r.x), y = nombre(r.y), l = nombre(r.l), p = nombre(r.p);
    if (![x, y, l, p].every(Number.isFinite) || l <= 0 || p <= 0) { continue; }
    const eq = normaliserEquipements(r.eq || r.equipements || r.equipement);
    const nom = nomPieceCanonique(r.nom, eq, indexType);
    const piece = { nom: nom, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, l: Math.round(l * 100) / 100, p: Math.round(p * 100) / 100, eq: eq };
    if (Number.isFinite(nombre(r.surface)) && nombre(r.surface) > 0) { piece.surface = Math.round(nombre(r.surface) * 100) / 100; }
    d.pieces_detaillees.push(piece);
  }
  if (!d.pieces_detaillees.length && d.pieces.length) {
    // fallback grossier: pas de géométrie fiable
  }
  const contour = validerContour(src.contour);
  if (contour.valide) { d.contour = contour.points; d.contour_aire = contour.aire; }
  else if (src.contour) { avertissements.push("Contour libre inexploitable (3 points minimum, 12 m² minimum) : utilisez les portées entre axes."); }

  d.confiance = Math.max(0, Math.min(1, Number.isFinite(nombre(src.confiance)) ? nombre(src.confiance) : 0));
  if (Array.isArray(src.champs_manquants)) {
    for (let i = 0; i < Math.min(src.champs_manquants.length, 30); i++) {
      const s2 = nettoyerTexte(src.champs_manquants[i], 60);
      if (s2 && manquants.indexOf(s2) < 0) { manquants.push(s2); }
    }
  }
  d.champs_manquants = manquants.slice(0, 40);

  if (d.niveaux >= 4) { avertissements.push("À partir de R+3, une étude de structure par un ingénieur est indispensable."); }
  if (estimes.length) {
    avertissements.push("Données non lues dans le plan, complétées par des règles indicatives : " + estimes.join(", ") + ".");
  }
  avertissements.push(AVERTISSEMENT_PRO);

  return { donnees: d, avertissements: avertissements.slice(0, 12), champs_estimes: estimes };
}

module.exports = {
  normaliser: normaliser,
  reglesIndicatives: reglesIndicatives,
  nettoyerTexte: nettoyerTexte,
  validerContour: validerContour,
  AVERTISSEMENT_PRO: AVERTISSEMENT_PRO,
  FONDATION_NORMES: FONDATION_NORMES,
  typePiece: typePiece,
  reglesDimensionPiece: reglesDimensionPiece,
  normaliserEquipements: normaliserEquipements
};