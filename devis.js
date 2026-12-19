// BatiCalc - devis (extrait depuis index.html)

(function () {
  // === À COMPLÉTER AVANT DE PUBLIER : votre nom et votre e-mail ===
  var EDITEUR = "ATA A DJOOH MERVEIL JEAN-NOËL";
  var CONTACT = "jeannoelata@gmail.com";
  // ==================================================================
  // Version Pro : ouverte seulement si une clé de licence valide est enregistrée sur l'appareil.
  var LIC_KEY = "baticalc_licence_v1";
  function lireLic() { try { var r = localStorage.getItem(LIC_KEY); if (r) { var d = JSON.parse(r); if (d && d.cle && d.exp > Date.now()) { return d; } } } catch (er) {} return null; }
  var LIC = lireLic();
  var FIN_GRATUIT = "2027-01-05T23:59:59", FIN_TXT = "5 janvier 2027";
  var OUVERT = Date.now() < Date.parse(FIN_GRATUIT);
  var PRO_DISPONIBLE = !!LIC || OUVERT;
  var NIV = { p7: "T", tm: "T", ta: "T", pp: "P", em: "E", ea: "E" };
  var PLAN_REEL = LIC ? (NIV[LIC.offre] || "T") : "";
  var PLAN = PLAN_REEL !== "" ? PLAN_REEL : (OUVERT ? "E" : "");
  window.__bcLicence = function () { return { cle: LIC && LIC.cle, offre: LIC && LIC.offre, actif: !!LIC, plan: PLAN_REEL }; };
  function niv(x) { return PLAN !== "" && x.indexOf(PLAN) >= 0; }
  function okEl(k) { return (k === "pie" || k === "poum") ? niv("E") : (k === "con" ? niv("TPE") : true); }
  function arOk(part, nm) {
    if (niv("E")) { return true; }
    if (/Pieux|Treillis|Ossature|IPE/i.test(nm)) { return false; }
    if (niv("P")) { return true; }
    if (/Dalle/i.test(nm)) { return false; }
    return part === "elev" || /longrine|Chapeaux|Cadres/i.test(nm);
  }
  var SAC = 50, KEY = "baticalc_v2";
  var MORT = { "10": 0.018, "12": 0.021, "15": 0.025, "20": 0.033 };
  var RUB = { fond: "Fondation", elev: "Élévation", dalle: "Dalle (plancher)", coff: "Coffrage et étaiement", escl: "Escaliers", charp: "Charpente et couverture", enduit: "Enduit (crépissage)", fin: "Finitions et revêtements", libre: "Autres frais" };
  var ORD = ["fond", "elev", "dalle", "coff", "escl", "charp", "enduit"], ORDD = ["fond", "elev", "dalle", "coff", "escl", "charp", "enduit", "fin", "libre"];
  var DOS = [150, 200, 250, 300, 350, 400, 450];
  var MAXT = 10;
  var entries = [], pend = {}, LVL = ["Sous-sol", "RDC", "R+1", "R+2", "R+3", "R+4", "R+5", "R+6", "R+7", "R+8"], LEVELED = ["elev", "dalle", "coff", "escl", "enduit", "fin"], NIVC = "RDC";

  var WL = ["Nombre de murs de ce type", "Longueur (m)", "Hauteur (m)", "Portes et fenêtres à retirer, par mur (m²)"];
  var BX = ["Nombre", "Longueur (m)", "Largeur (m)", "Hauteur (m)"];
  var IPEN = "Masses courantes : IPE 100 = 8,1 ; IPE 140 = 12,9 ; IPE 200 = 22,4 ; IPE 240 = 30,7 ; IPE 300 = 42,2 kg par mètre.";
  function boxVol(c) { return c[0] * c[1] * c[2] * c[3]; }
  function boxTxt(c) { return fmt(c[0], 0) + " x " + fmt(c[1], 2) + " x " + fmt(c[2], 2) + " x " + fmt(c[3], 2) + " m"; }
  function cylVol(c) { return c[0] * Math.PI * c[1] * c[1] / 4 * c[2]; }
  function B(nom, dos, l, v, el, u) { return { nom: nom, t: "b", dos: dos, l: l || BX, v: v, el: el, u: u, vol: boxVol, txt: boxTxt }; }
  function C(nom, dos, el, v) {
    return { nom: nom, t: "b", dos: dos, el: el, l: ["Nombre de " + el + "s de ce type", "Diamètre (m)", "Profondeur (m)"], v: v, vol: cylVol,
      txt: function (c) { return fmt(c[0], 0) + " x diamètre " + fmt(c[1], 2) + " m x profondeur " + fmt(c[2], 2) + " m"; } };
  }
  var FORMES = {
    car: { n: "Carré", nm: "carrés", l: ["Nombre de poteaux de ce type", "Côté (m)", "Hauteur (m)"], v: ["", 0.2, 3],
      vol: function (c) { return c[0] * c[1] * c[1] * c[2]; },
      txt: function (c) { return fmt(c[0], 0) + " x côté " + fmt(c[1], 2) + " m x hauteur " + fmt(c[2], 2) + " m"; } },
    rec: { n: "Rectangulaire", nm: "rectangulaires", l: ["Nombre de poteaux de ce type", "Côté a (m)", "Côté b (m)", "Hauteur (m)"], v: ["", 0.2, 0.15, 3], vol: boxVol, txt: boxTxt },
    cir: { n: "Circulaire", nm: "circulaires", l: ["Nombre de poteaux de ce type", "Diamètre (m)", "Hauteur (m)"], v: ["", 0.25, 3], vol: cylVol,
      txt: function (c) { return fmt(c[0], 0) + " x diamètre " + fmt(c[1], 2) + " m x hauteur " + fmt(c[2], 2) + " m"; } },
    ipe: { n: "Métallique IPE", nm: "métalliques (IPE)", steel: true, note: IPEN, l: ["Nombre de poteaux de ce type", "Hauteur (m)", "Masse du profilé (kg/m)"], v: ["", 3, 22.4],
      vol: function (c) { return c[0] * c[1] * c[2]; },
      txt: function (c) { return fmt(c[0], 0) + " x " + fmt(c[1], 2) + " m x " + fmt(c[2], 1) + " kg/m"; } }
  };
  var CAT = {
    prop: B("Béton de propreté", 150, ["Nombre de zones", "Longueur (m)", "Largeur (m)", "Épaisseur (m)"], [1, "", "", 0.05], "zone", true),
    semi: B("Semelles isolées", 350, ["Nombre de semelles de ce type", "Longueur (m)", "Largeur (m)", "Hauteur (m)"], ["", "", "", 0.3], "semelle"),
    semf: B("Semelles filantes", 350, ["Nombre de tronçons de ce type", "Longueur d'un tronçon (m)", "Largeur (m)", "Hauteur (m)"], [1, "", "", 0.3], "semelle filante"),
    amo: B("Amorces de poteaux", 350, ["Nombre d'amorces de ce type", "Côté a (m)", "Côté b (m)", "Hauteur (m)"], ["", 0.2, 0.2, ""], "amorce"),
    lon: B("Longrines", 350, ["Nombre de longrines de ce type", "Longueur (m)", "Largeur (m)", "Hauteur (m)"], ["", "", 0.2, 0.3], "longrine"),
    sou: { nom: "Mur de soubassement", t: "m", dos: 300, el: "mur", l: WL, v: [1, "", "", 0] },
    chb: B("Chaînage bas", 350, ["Nombre", "Longueur totale (m)", "Largeur (m)", "Hauteur (m)"], [1, "", 0.15, 0.2], "chaînage", true),
    rad: B("Radier général", 350, ["Nombre de radiers", "Longueur (m)", "Largeur (m)", "Épaisseur (m)"], [1, "", "", 0.2], "radier", true),
    ner: B("Nervures et bêches du radier", 350, ["Nombre de nervures de ce type", "Longueur (m)", "Largeur (m)", "Hauteur (m)"], ["", "", 0.2, 0.4], "nervure"),
    pui: C("Puits", 350, "puits", ["", 0.8, 3]),
    pie: C("Pieux", 350, "pieu", ["", 0.4, 8]),
    chev: B("Semelles de liaison (chevêtres)", 350, ["Nombre de chevêtres de ce type", "Longueur (m)", "Largeur (m)", "Hauteur (m)"], ["", "", "", 0.6], "chevêtre"),
    pot: { nom: "Poteaux", t: "b", dos: 350, el: "poteau", pot: true },
    pou: B("Poutres", 350, ["Nombre de poutres de ce type", "Longueur (m)", "Largeur (m)", "Hauteur (m)"], ["", "", 0.15, 0.3], "poutre"),
    poum: { nom: "Poutres métalliques (IPE)", t: "b", dos: 0, el: "poutre", steel: true, note: IPEN, l: ["Nombre de poutres de ce type", "Longueur (m)", "Masse du profilé (kg/m)"], v: ["", "", 22.4],
      vol: function (c) { return c[0] * c[1] * c[2]; },
      txt: function (c) { return fmt(c[0], 0) + " x " + fmt(c[1], 2) + " m x " + fmt(c[2], 1) + " kg/m"; } },
    chh: B("Chaînage haut", 350, ["Nombre", "Longueur totale (m)", "Largeur (m)", "Hauteur (m)"], [1, "", 0.15, 0.2], "chaînage", true),
    chv: B("Chaînages verticaux (raidisseurs)", 350, ["Nombre de raidisseurs de ce type", "Largeur (m)", "Épaisseur (m)", "Hauteur (m)"], ["", 0.15, 0.15, 3], "raidisseur"),
    lin: B("Linteaux", 350, ["Nombre de linteaux de ce type", "Longueur (m)", "Largeur (m)", "Hauteur (m)"], ["", 1.2, 0.15, 0.2], "linteau"),
    dal: B("Dalle pleine", 350, ["Nombre de dalles", "Longueur (m)", "Largeur (m)", "Épaisseur (m)"], [1, "", "", 0.12], "dalle", true),
    con: B("Consoles", 350, ["Nombre de consoles de ce type", "Longueur (m)", "Largeur (m)", "Hauteur (m)"], ["", 0.5, 0.2, 0.2], "console"),
    mur: { nom: "Murs en parpaings", t: "m", dos: 300, el: "mur", l: WL, v: [1, "", "", 0] },
    cyc: B("Béton cyclopéen (béton + moellons)", 250, ["Nombre", "Longueur (m)", "Largeur (m)", "Hauteur (m)"], [1, "", "", ""], "massif"),
    her: { nom: "Hérissonnage (pierres sous dallage)", t: "v", ep: 20, per: 10, mats: ["heri", "moel"] },
    rem: { nom: "Remblai (latérite ou tout-venant)", t: "v", ep: 30, per: 20, mats: ["lat", "gtv"] }
  };
  CAT.cyc.cyc = true;
  var TYPES = {
    fond: [
      { nom: "Semelles isolées + longrines", d: "Une semelle sous chaque poteau, reliées par des longrines. Très courant pour les maisons à poteaux et poutres.", el: ["prop", "semi", "amo", "lon", "sou", "rem", "her"] },
      { nom: "Semelles filantes (sous les murs)", d: "Une semelle continue sous chaque mur porteur. La fondation la plus répandue pour les petites constructions.", el: ["prop", "semf", "cyc", "amo", "sou", "chb", "rem", "her"] },
      { nom: "Mixte : semelles isolées + filantes", d: "Semelles isolées sous les poteaux et semelles filantes sous certains murs.", el: ["prop", "semi", "semf", "cyc", "amo", "lon", "sou", "chb", "rem", "her"] },
      { nom: "Radier général", d: "Dalle épaisse sous tout le bâtiment, pour les sols faibles, humides ou inondables.", el: ["prop", "rad", "ner", "amo", "sou", "chb", "rem", "her"] },
      { nom: "Puits + longrines (semi-profonde)", d: "Puits en béton jusqu'au bon sol, reliés par des longrines.", el: ["pui", "cyc", "chev", "amo", "lon", "sou", "rem", "her"] },
      { nom: "Pieux + longrines (profonde)", d: "Pieux forés ou battus jusqu'au sol résistant, avec semelles de liaison et longrines. Plus coûteux.", el: ["pie", "chev", "amo", "lon", "sou", "rem", "her"] }
    ],
    elev: [
      { nom: "Poteaux-poutres + murs de remplissage", d: "La structure la plus courante : poteaux et poutres en béton, murs en parpaings entre eux.", el: ["pot", "pou", "chh", "lin", "con", "mur", "dal"] },
      { nom: "Murs porteurs en parpaings chaînés", d: "Les murs portent le bâtiment, renforcés par des chaînages horizontaux et verticaux.", el: ["mur", "chv", "chh", "lin", "con", "dal"] },
      { nom: "Mixte : murs porteurs + poteaux", d: "Des murs porteurs et quelques poteaux, avec poutres et chaînages.", el: ["mur", "pot", "pou", "chv", "chh", "lin", "con", "dal"] },
      { nom: "Ossature métallique (IPE) + remplissage", d: "Poteaux et poutres en profilés d'acier, murs de remplissage en parpaings.", el: ["pot", "poum", "mur", "lin"] }
    ]
  };
  // ===== DÉBLAI, REMBLAI, DALLES ET COFFRAGE =====
  function cl(x) { return Math.ceil(x - 1e-9); }
  function LN(lab, u, key, q) {
    var qq = u === "u" ? cl(q) : q, pu = n0(key);
    return [lab, (u === "u" ? fmt(qq, 0) : fmt(qq, 2)) + " " + u, pu, qq * pu, u === "m³" ? vx(qq) : "", key, qq];
  }
  function G(nom, f, fn, o) {
    o = o || {};
    return { nom: nom, t: "g", u: true, f: f, s: o.s || [], fn: fn, beton: o.b || 0, per: o.per != null ? o.per : 5, pl: o.pl, note: o.note, fr: o.fr, cf: o.cf };
  }
  var ENT = { "p-hrd": "Hourdis béton", "p-hrt": "Hourdis terre cuite", "p-hrp": "Entrevous polystyrène" };
  var ENS = ["en", "Entrevous (hourdis)", [["p-hrd", ENT["p-hrd"]], ["p-hrt", ENT["p-hrt"]], ["p-hrp", ENT["p-hrp"]]], "p-hrd"];
  var CFN = { "p-cofb": "planches de coffrage", "p-cp": "contreplaqué", "p-cofm": "coffrage métallique" };
  var CFS = ["mt", "Matériau du coffrage", [["p-cofb", "Planches de coffrage (bois)"], ["p-cp", "Contreplaqué"], ["p-cofm", "Coffrage métallique (location)"]], "p-cofb"];
  var CFR = ["Nombre de réutilisations du coffrage", 3];
  function cfl(S, re, pf, mt, sup) {
    var r2 = Math.max(re, 1), l = [["Coffrage : " + CFN[mt], "m²", mt, S * pf / r2]];
    if (mt !== "p-cofm") {
      if (sup) { l.push(["Chevrons et bois de soutien", "ml", "p-chev", S * 1.2 / r2]); }
      l.push(["Pointes et clous", "kg", "p-clou", S * 0.12]);
    }
    l.push(["Huile de décoffrage", "L", "p-huile", S * 0.1]);
    return l;
  }
  function cfd0(S, re) { return "Surface à coffrer : " + fmt(S, 2) + " m² (coffrage réutilisé " + fmt(re, 0) + " fois)"; }

  // --- Terrassement (fondation) ---
  CAT.deb = G("Déblai (terrassement, fouilles)", [["Nombre de fouilles ou de zones", 1], ["Longueur (m)", ""], ["Largeur (m)", ""], ["Profondeur (m)", ""]], function (v, s, pf) {
    var V = v[0] * v[1] * v[2] * v[3], Vf = V * pf, c = n0("p-cam") || 10;
    return { det: ["Volume en place : " + fmt(V, 2) + " m³", "Volume foisonné à évacuer ou à stocker : " + fmt(Vf, 2) + " m³ (≈ " + fmt(Vf / c, 2) + " camion(s))"],
      l: [["Déblai (main d'œuvre ou engin)", "m³", "p-deb", V, 1]] };
  }, { per: 25, pl: "Foisonnement des terres (%)" });
  CAT.deb.ordv = -3;
  CAT.reb = G("Remblai (par volume)", [["Nombre de zones", 1], ["Longueur (m)", ""], ["Largeur (m)", ""], ["Hauteur (m)", ""]], function (v, s, pf) {
    var V = v[0] * v[1] * v[2] * v[3] * pf;
    return { det: ["Volume à remblayer, avec tassement : " + fmt(V, 2) + " m³"], l: [[matn(s.mt), "m³", "p-" + s.mt, V]] };
  }, { per: 20, pl: "Tassement et pertes (%)", s: [["mt", "Matériau de remblai", [["lat", "Latérite"], ["gtv", "Tout-venant"]], "lat"]] });
  CAT.reb.ordv = -2;

  // --- Dalles ---
  CAT.dcc = G("Dalle à corps creux (poutrelles + hourdis)", [["Portée des poutrelles (m)", ""], ["Largeur à couvrir, perpendiculaire aux poutrelles (m)", ""], ["Entraxe des poutrelles (m)", 0.6],
    ["Largeur d'un entrevous, dans le sens de la poutrelle (m)", 0.2], ["Épaisseur de la dalle de compression (cm)", 5], ["Béton de remplissage des nervures (m³ par m²)", 0.025]], function (v, s, pf) {
    var sp = v[0], W = v[1], rows = cl(W / v[2]), lp = sp + 0.1, per = cl(sp / v[3]), nE = rows * per, S = sp * W;
    return { vb: S * (v[4] / 100 + v[5]) * pf,
      det: ["Surface : " + fmt(S, 2) + " m²", rows + " poutrelles de " + fmt(lp, 2) + " m (appui de 5 cm de chaque côté) = " + fmt(rows * lp, 2) + " m",
        per + " entrevous par rangée x " + rows + " rangées = " + nE + " entrevous", "Dalle de compression de " + fmt(v[4], 0) + " cm sur corps creux de " + s.hc + " cm"],
      l: [["Poutrelles", "ml", s.po, rows * lp], [ENT[s.en] + " " + s.hc + " cm", "u", s.en, nE * pf], ["Treillis soudé (dalle de compression)", "m²", "p-treillis", S * 1.1]] };
  }, { b: 350, note: "Les poutrelles sont posées dans le sens de la plus petite portée. Doublez les poutrelles sous les cloisons parallèles.",
    s: [["hc", "Hauteur du corps creux", [["12", "12 cm"], ["16", "16 cm"], ["20", "20 cm"], ["25", "25 cm"]], "16"],
      ["po", "Type de poutrelle", [["p-pout", "Poutrelle béton armé ou précontrainte"], ["p-pouts", "Poutrelle à treillis raidi"]], "p-pout"], ENS] });
  CAT.dnv = G("Dalle nervurée (nervures coulées en place)", [["Longueur (m)", ""], ["Largeur (m)", ""], ["Entraxe des nervures (m)", 0.6], ["Largeur d'une nervure (cm)", 12],
    ["Hauteur totale de la dalle (cm)", 20], ["Épaisseur de la table de compression (cm)", 5], ["Longueur d'un entrevous (m)", 0.5]], function (v, s, pf) {
    var S = v[0] * v[1], w = v[3] / 100, e = v[2], t = v[5] / 100, H = v[4] / 100, nE;
    if (w >= e || t >= H) { return { err: "Vérifiez les mesures : la nervure doit être plus étroite que l'entraxe, et la table moins épaisse que la dalle." }; }
    nE = S / (v[6] * (e - w));
    return { vb: S * (t + (H - t) * w / e) * pf,
      det: ["Surface : " + fmt(S, 2) + " m²", "Entrevous perdus : ≈ " + fmt(cl(nE), 0) + " (hauteur " + fmt((H - t) * 100, 0) + " cm)", "Armatures des nervures : onglet Acier, partie Dalle"],
      l: [[ENT[s.en] + " (entrevous perdus)", "u", s.en, nE * pf], ["Treillis soudé (table de compression)", "m²", "p-treillis", S * 1.1]] };
  }, { b: 350, fr: 70, s: [ENS] });
  CAT.dco = G("Dalle collaborante (bac acier + béton)", [["Longueur (m)", ""], ["Largeur (m)", ""], ["Épaisseur de béton au-dessus du bac (cm)", 8],
    ["Béton dans les ondes du bac (m³ par m²)", 0.03], ["Goujons connecteurs par m²", 4]], function (v, s, pf) {
    var S = v[0] * v[1];
    return { vb: S * (v[2] / 100 + v[3]) * pf, det: ["Surface : " + fmt(S, 2) + " m²", "Poutres porteuses en acier : élément « Poutres métalliques (IPE) »"],
      l: [["Bac acier collaborant", "m²", "p-bac", S * pf], ["Goujons connecteurs", "u", "p-gouj", S * v[4]], ["Treillis soudé", "m²", "p-treillis", S * 1.1]] };
  }, { b: 350 });
  CAT.dpt = G("Tubes PTR (ossature de plancher)", [["Nombre de pièces", ""], ["Longueur d'une pièce (m)", ""], ["Côté a (mm)", 40], ["Côté b (mm)", 40], ["Épaisseur t (mm)", 2]], function (v, s, pf) {
    var m = 2 * v[4] * (v[2] + v[3] - 2 * v[4]) * 0.00785, ml = v[0] * v[1];
    if (!(m > 0)) { return { err: "Vérifiez les dimensions du tube : l'épaisseur est trop grande." }; }
    return { det: ["PTR " + fmt(v[2], 0) + " x " + fmt(v[3], 0) + " x " + fmt(v[4], 1) + " mm : " + fmt(m, 2) + " kg/m", fmt(ml, 2) + " m au total, soit ≈ " + cl(ml / 6) + " barres de 6 m"],
      l: [["Tubes PTR (acier)", "kg", "p-acier", ml * m * pf]] };
  });
  CAT.dme = G("Plancher métallique (solives IPE + platelage)", [["Longueur du plancher, sens des solives (m)", ""], ["Largeur du plancher (m)", ""], ["Entraxe des solives (m)", 1], ["Masse d'une solive (kg/m)", 12.9]], function (v, s, pf) {
    var S = v[0] * v[1], n = cl(v[1] / v[2]) + 1, PL = { "p-bac": "Bac acier ou tôle nervurée", "p-tole": "Tôle larmée", "p-cp": "Contreplaqué ou OSB" };
    return { det: ["Surface : " + fmt(S, 2) + " m²", n + " solives de " + fmt(v[0], 2) + " m, espacées de " + fmt(v[2], 2) + " m"],
      l: [["Solives métalliques (IPE)", "kg", "p-acier", n * v[0] * v[3] * pf], [PL[s.pl], "m²", s.pl, S * pf]] };
  }, { note: IPEN, s: [["pl", "Platelage", [["p-bac", "Bac acier ou tôle nervurée"], ["p-tole", "Tôle larmée"], ["p-cp", "Contreplaqué ou OSB"]], "p-bac"]] });
  CAT.dbo = G("Plancher en bois (solivage + platelage)", [["Longueur du plancher, sens des solives (m)", ""], ["Largeur du plancher (m)", ""], ["Entraxe des solives (m)", 0.4],
    ["Section d'une solive : largeur (cm)", 5], ["Section d'une solive : hauteur (cm)", 15]], function (v, s, pf) {
    var S = v[0] * v[1], n = cl(v[1] / v[2]) + 1, hm = v[0] * 100 / 20, d = ["Surface : " + fmt(S, 2) + " m²", n + " solives de " + fmt(v[0], 2) + " m, section " + fmt(v[3], 0) + " x " + fmt(v[4], 0) + " cm"];
    d.push("Hauteur de solive indicative : environ " + fmt(hm, 0) + " cm (portée divisée par 20)" + (v[4] < hm ? ". Votre solive est plus basse : faites valider la section." : ""));
    return { det: d, l: [["Solives en bois", "ml", "p-sol", n * v[0] * pf], [s.pt === "p-cp" ? "Contreplaqué ou OSB" : "Planches de plancher", "m²", s.pt, S * pf], ["Pointes et clous", "kg", "p-clou", S * 0.15]] };
  }, { s: [["pt", "Platelage", [["p-plat", "Planches de plancher"], ["p-cp", "Contreplaqué ou OSB"]], "p-plat"]] });
  CAT.ddal = G("Dallage sur terre-plein", [["Surface du dallage (m²)", ""], ["Épaisseur du béton (cm)", 10]], function (v, s, pf) {
    return { vb: v[0] * v[1] / 100 * pf, det: ["Hérissonnage et remblai : onglet Fondation ou éléments ci-dessus"],
      l: [["Film polyane", "m²", "p-poly", v[0] * 1.15], ["Treillis soudé", "m²", "p-treillis", v[0] * 1.1]] };
  }, { b: 300 });
  CAT.dpr = G("Dalle préfabriquée (prédalle ou alvéolaire)", [["Surface à couvrir (m²)", ""], ["Épaisseur de béton coulé sur place (cm)", 5]], function (v, s, pf) {
    return { vb: v[0] * v[1] / 100 * pf, det: ["Levage par grue ou engin : non chiffré", "Étais provisoires : onglet Coffrage"],
      l: [[s.pn === "p-alv" ? "Dalle alvéolaire précontrainte" : "Prédalle béton", "m²", s.pn, v[0] * pf], ["Treillis soudé", "m²", "p-treillis", v[0] * 1.1]] };
  }, { b: 350, s: [["pn", "Type de panneau", [["p-pred", "Prédalle béton"], ["p-alv", "Dalle alvéolaire précontrainte"]], "p-pred"]] });
  CAT.acr = B("Acrotère (rebord de dalle)", 350, ["Nombre", "Longueur totale (m)", "Épaisseur (m)", "Hauteur (m)"], [1, "", 0.1, 0.4], "acrotère", true);
  CAT.esc = B("Escalier : paillasse (béton)", 350, ["Nombre de volées de ce type", "Longueur inclinée (m)", "Largeur (m)", "Épaisseur (m)"], ["", "", 1, 0.15], "volée");

  // --- Coffrage ---
  CAT.cfs = G("Coffrage des semelles, longrines et chaînages", [["Nombre d'éléments", ""], ["Longueur d'un élément (m)", ""], ["Hauteur du coffrage (m)", 0.3], ["Largeur (m), semelle isolée seulement", 0, 1], CFR], function (v, s, pf) {
    var iso = s.ty === "i", S;
    if (iso && !(v[3] > 0)) { return { err: "Pour une semelle isolée, entrez aussi la largeur." }; }
    S = iso ? v[0] * 2 * (v[1] + v[3]) * v[2] : v[0] * 2 * v[1] * v[2];
    return { det: [cfd0(S, v[4])], l: cfl(S, v[4], pf, s.mt, 1) };
  }, { s: [["ty", "Élément à coffrer", [["f", "Longrine, semelle filante, chaînage (2 côtés)"], ["i", "Semelle isolée (4 côtés)"]], "f"], CFS] });
  CAT.cfp = G("Coffrage des poteaux", [["Nombre de poteaux", ""], ["Côté a (m)", 0.2], ["Côté b (m)", 0.2], ["Hauteur (m)", 3], CFR], function (v, s, pf) {
    var S = v[0] * 2 * (v[1] + v[2]) * v[3];
    return { det: [cfd0(S, v[4]), "4 faces par poteau"], l: cfl(S, v[4], pf, s.mt, 1) };
  }, { s: [CFS] });
  CAT.cfb = G("Coffrage des poutres et chaînages", [["Nombre de poutres", ""], ["Longueur (m)", ""], ["Largeur b (m)", 0.15], ["Hauteur h (m)", 0.3], CFR], function (v, s, pf) {
    var S = v[0] * v[1] * (2 * v[3] + (s.fd === "1" ? v[2] : 0));
    return { det: [cfd0(S, v[4]), s.fd === "1" ? "2 côtés + fond (poutre sur étais : calculez les étais dans « Coffrage et étaiement de dalle »)" : "2 côtés seulement (chaînage sur mur)"], l: cfl(S, v[4], pf, s.mt, 1) };
  }, { s: [["fd", "Fond du coffrage", [["1", "Avec fond (poutre)"], ["0", "Sans fond (chaînage sur mur)"]], "1"], CFS] });
  CAT.cfv = G("Coffrage des voiles, murs et acrotères", [["Nombre d'éléments", ""], ["Longueur (m)", ""], ["Hauteur (m)", ""], CFR], function (v, s, pf) {
    var S = v[0] * v[1] * v[2] * 2;
    return { det: [cfd0(S, v[3]), "2 faces par élément"], l: cfl(S, v[3], pf, s.mt, 1) };
  }, { s: [CFS] });
  CAT.cfd = G("Coffrage et étaiement de dalle", [["Longueur de la dalle (m)", ""], ["Largeur de la dalle (m)", ""], ["Épaisseur de la dalle (cm)", 12], ["Hauteur sous dalle (m)", 2.8], ["Espacement des étais (m)", 1], CFR], function (v, s, pf) {
    var L = v[0], l = v[1], full = s.td === "p", Sd = L * l, rv = 2 * (L + l) * v[2] / 100, Sc = full ? Sd + rv : rv, rows = cl(l / v[4]) + 1, cols = cl(L / v[4]) + 1,
      nEt = rows * cols, re = Math.max(v[5], 1), ls = cfl(Sc, v[5], pf, s.mt, 0), d;
    ls.push([s.et === "p-etai" ? "Étais métalliques réglables" : "Étais en bois ou rondins", "u", s.et, nEt], ["Madriers porteurs (files d'étais)", "ml", "p-madr", rows * L / re]);
    if (full) { ls.push(["Chevrons de support (tous les 40 cm)", "ml", "p-chev", (cl(L / 0.4) + 1) * l / re]); }
    ls.push(["Cales d'enrobage des armatures", "u", "p-cale", Sd * 4]);
    d = ["Dalle : " + fmt(Sd, 2) + " m² ; rives : " + fmt(rv, 2) + " m² (hauteur = épaisseur de la dalle)", cfd0(Sc, v[5]),
      "Étais : " + nEt + " (" + rows + " files de " + cols + " étais, espacés de " + fmt(v[4], 2) + " m), hauteur sous dalle " + fmt(v[3], 2) + " m",
      full ? "Dalle pleine : coffrage plein sous la dalle, posé sur chevrons puis madriers" : "Corps creux ou nervurée : coffrage des rives seulement ; les poutrelles reposent sur les madriers des files d'étais"];
    if (v[3] > 3.5) { d.push("Hauteur sous dalle élevée : prévoir des croisillons de contreventement entre les étais."); }
    return { det: d, l: ls };
  }, { s: [["td", "Type de dalle à coffrer", [["p", "Dalle pleine (coffrage plein)"], ["c", "Corps creux ou nervurée (rives + étais)"]], "p"], CFS, ["et", "Étais", [["p-etai", "Étais métalliques réglables (location)"], ["p-etaib", "Étais en bois ou rondins"]], "p-etai"]] });

  TYPES.fond.forEach(function (t) { t.el.unshift("deb"); t.el.splice(t.el.indexOf("rem"), 0, "reb"); });
  TYPES.elev.forEach(function (t) { t.el = t.el.filter(function (k) { return k !== "dal"; }); });
  TYPES.dalle = [
    { nom: "Dalle pleine en béton armé", d: "Béton coulé sur un coffrage plein, avec deux nappes d'acier. Pour terrasses, balcons, auvents et grandes charges.", el: ["dal", "acr", "esc"] },
    { nom: "Dalle à corps creux (poutrelles + hourdis)", d: "Poutrelles préfabriquées, hourdis (entrevous) et dalle de compression. La plus courante : légère et économique.", el: ["dcc", "acr", "esc"] },
    { nom: "Dalle nervurée (nervures coulées en place)", d: "Nervures et table coulées sur place avec des entrevous perdus. Pour de plus grandes portées.", el: ["dnv", "acr", "esc"] },
    { nom: "Dalle collaborante (bac acier + béton)", d: "Bac acier posé sur des poutres métalliques, puis béton. Rapide, sans coffrage.", el: ["poum", "dco", "acr"] },
    { nom: "Plancher métallique (solives IPE, PTR, tôle)", d: "Ossature en profilés d'acier (IPE, tubes PTR) avec platelage en bac, tôle ou contreplaqué.", el: ["poum", "dpt", "dme"] },
    { nom: "Plancher en bois (solivage + platelage)", d: "Solives en bois recouvertes de planches ou de contreplaqué. Léger, pour petites portées.", el: ["dbo"] },
    { nom: "Dallage sur terre-plein (rez-de-chaussée)", d: "Dalle coulée directement sur le sol, sur hérissonnage, remblai et film polyane.", el: ["her", "rem", "ddal"] },
    { nom: "Dalle préfabriquée (prédalle ou alvéolaire)", d: "Panneaux livrés prêts à poser, avec une couche de béton coulée sur place. Levage nécessaire.", el: ["dpr", "acr"] }
  ];
  TYPES.coff = [
    { nom: "Coffrage des fondations", d: "Semelles, longrines, chaînages bas et soubassement.", el: ["cfs", "cfv"] },
    { nom: "Coffrage des élévations", d: "Poteaux, poutres, chaînages et voiles en béton.", el: ["cfp", "cfb", "cfv"] },
    { nom: "Coffrage et étaiement de dalle", d: "Panneaux ou rives, étais, madriers, chevrons et cales d'enrobage.", el: ["cfd"] },
    { nom: "Tous les éléments à coffrer", d: "Fondations, poteaux, poutres, voiles et dalle.", el: ["cfs", "cfp", "cfb", "cfv", "cfd"] }
  ];
  // ===== COFFRAGE ET FERRAILLAGE DE CHAQUE ÉLÉMENT =====
  function cfBlock(r, p) {
    return (p.cf ? sel(r, "cfi", "Option : ajouter le coffrage de cet élément", [["0", "Non (par défaut)"], ["p-cofb", "Oui : planches de coffrage"], ["p-cp", "Oui : contreplaqué"], ["p-cofm", "Oui : coffrage métallique (location)"]], "0") +
      inp(r, "cfr", "Nombre de réutilisations du coffrage", 3) : "") +
      inp(r, "fer", "Option : ferraillage estimé, en kg d'acier par m³ de béton (0 = aucun ; valeur conseillée " + p.fr + ")", 0) +
      '<div class="info">Par défaut, aucun coffrage et aucun acier ne sont comptés. Ils ne s\'ajoutent au devis que si vous les choisissez ici. Pour un calcul précis, utilisez plutôt les onglets Acier et Coffrage, sans doubler le poste.</div>';
  }
  function addCF(r, e, V, S, pf) {
    var mt = $(r + "-cfi") ? $(r + "-cfi").value : "0", fr = $(r + "-fer") ? n0(r + "-fer") : 0, re = ($(r + "-cfr") ? n0(r + "-cfr") : 0) || 3, kg;
    e.lines = e.lines || []; e.mat = e.mat || [];
    var add = function (a) { var ln = LN(a[0], a[1], a[2], a[3]); e.lines.push(ln); e.mat.push([a[0], ln[6], a[1]]); };
    if (mt !== "0" && S > 0) { cfl(S, re, pf, mt, 1).forEach(add); e.det.push("Coffrage de cet élément : " + fmt(S, 2) + " m² (réutilisé " + fmt(re, 0) + " fois)"); }
    if (fr > 0 && V > 0) {
      kg = V * fr; add(["Acier d'armature (estimation)", "kg", "p-arm", kg]); add(["Fil d'attache", "kg", "p-fil", kg * 0.01]);
      e.det.push("Ferraillage estimé : " + fmt(fr, 0) + " kg/m³ x " + fmt(V, 2) + " m³ = " + fmt(kg, 0) + " kg");
    }
  }
  function cfx(k, f, fr) { CAT[k].cf = f; CAT[k].fr = fr; }
  cfx("semi", function (c) { return c[0] * 2 * (c[1] + c[2]) * c[3]; }, 80);
  cfx("semf", function (c) { return c[0] * 2 * c[1] * c[3]; }, 70);
  cfx("amo", function (c) { return c[0] * 2 * (c[1] + c[2]) * c[3]; }, 120);
  cfx("lon", function (c) { return c[0] * 2 * c[1] * c[3]; }, 110);
  cfx("chb", function (c) { return c[0] * 2 * c[1] * c[3]; }, 100);
  cfx("chh", function (c) { return c[0] * 2 * c[1] * c[3]; }, 100);
  cfx("rad", function (c) { return c[0] * 2 * (c[1] + c[2]) * c[3]; }, 90);
  cfx("ner", function (c) { return c[0] * 2 * c[1] * c[3]; }, 100);
  cfx("chev", function (c) { return c[0] * 2 * (c[1] + c[2]) * c[3]; }, 90);
  cfx("pou", function (c) { return c[0] * c[1] * (2 * c[3] + c[2]); }, 130);
  cfx("chv", function (c) { return c[0] * 2 * (c[1] + c[2]) * c[3]; }, 120);
  cfx("lin", function (c) { return c[0] * c[1] * (2 * c[3] + c[2]); }, 100);
  cfx("con", function (c) { return c[0] * c[1] * (2 * c[3] + c[2]); }, 120);
  cfx("dal", function (c) { return c[0] * (c[1] * c[2] + 2 * (c[1] + c[2]) * c[3]); }, 80);
  cfx("acr", function (c) { return c[0] * 2 * c[1] * c[3]; }, 80);
  CAT.pot.fr = 150;
  FORMES.car.cf = function (c) { return c[0] * 4 * c[1] * c[2]; };
  FORMES.rec.cf = function (c) { return c[0] * 2 * (c[1] + c[2]) * c[3]; };
  FORMES.cir.cf = function (c) { return c[0] * Math.PI * c[1] * c[2]; };

  // ===== ESCALIERS =====
  var SHP = [["d", "Droit (une volée)"], ["q", "Quart tournant (palier d'angle)"], ["h", "Demi-tournant (deux volées et palier)"], ["b", "À marches balancées"], ["dq", "Double quart tournant (deux paliers, en U carré)"], ["y", "Impérial (une volée centrale puis deux volées en Y)"], ["c", "Hélicoïdal (colimaçon)"]];
  var SF4 = [["Hauteur à franchir, sol fini à sol fini (m)", 2.8], ["Hauteur d'une contremarche visée (m)", 0.17], ["Giron : profondeur d'une marche (m)", 0.28], ["Largeur de l'escalier (m)", 1]];
  var HEL = [["Diamètre extérieur (m), hélicoïdal seulement", 1.4, 1], ["Diamètre de la colonne centrale (m), hélicoïdal seulement", 0.2, 1], ["Marches par tour complet, hélicoïdal seulement", 14, 1]];
  var SGC = [["gc", "Garde-corps et main courante", [["0", "Sans garde-corps"], ["p-gcb", "Bois"], ["p-gca", "Acier (tubes, fer)"], ["p-gci", "Inox"]], "p-gca"], ["gs", "Côtés équipés", [["1", "Un côté"], ["2", "Deux côtés"]], "1"]];
  var GCN = { "p-gcb": "bois", "p-gca": "acier", "p-gci": "inox" };
  function stg(H, hc, g, w, D, cc, mpt, sh) {
    var nm = Math.max(2, Math.round(H / hc)), h2 = H / nm, nt = nm - 1, o = { nm: nm, h2: h2, nt: nt, hel: sh === "c", pal: 0, pe: 0, L: 0, det: [] }, run, R, r, th, rho;
    if (o.hel) {
      R = D / 2; r = cc / 2; th = 2 * Math.PI / mpt;
      if (!(R > r) || !(mpt > 2)) { o.err = "Hélicoïdal : le diamètre extérieur doit dépasser celui de la colonne, et il faut plus de 2 marches par tour."; return o; }
      rho = r + 0.6 * (R - r);
      o.R = R; o.r = r; o.th = th; o.A = nm * th / 2 * (R * R - r * r);
      o.det.push(nm + " marches de " + fmt(h2 * 100, 1) + " cm de haut, " + fmt(nm / mpt, 2) + " tour(s)", "Giron à la ligne de foulée : " + fmt(th * rho, 2) + " m (confort : 0,22 à 0,30 m) ; largeur utile " + fmt(R - r, 2) + " m");
      return o;
    }
    run = nt * g; o.L = Math.sqrt(run * run + H * H);
    o.pal = sh === "q" ? w * w : (sh === "h" ? w * (2 * w + 0.1) : (sh === "dq" ? 2 * w * w : (sh === "y" ? 1.5 * w * w : 0)));
    o.pe = sh === "q" ? 4 * w : (sh === "h" ? 2 * (3 * w + 0.1) : (sh === "dq" ? 7 * w : (sh === "y" ? 5 * w : 0)));
    o.det.push(nm + " marches (" + nt + " girons) de " + fmt(h2 * 100, 1) + " cm de haut et " + fmt(g * 100, 0) + " cm de giron", "Longueur développée de la volée : " + fmt(o.L, 2) + " m",
      "Formule de Blondel : 2 x hauteur + giron = " + fmt(2 * h2 + g, 2) + " m (confort entre 0,60 et 0,64 m)",
      sh === "d" ? "Emprise au sol : " + fmt(run, 2) + " x " + fmt(w, 2) + " m" : sh === "q" ? "Emprise au sol : environ " + fmt(run / 2 + w, 2) + " x " + fmt(run / 2 + w, 2) + " m" :
        sh === "h" ? "Emprise au sol : environ " + fmt(run / 2 + w, 2) + " x " + fmt(2 * w + 0.1, 2) + " m" : sh === "dq" ? "Emprise au sol : environ " + fmt(run / 3 + w, 2) + " x " + fmt(2 * w + 0.1, 2) + " m (trois volées, deux paliers)" : sh === "y" ? "Emprise au sol : environ " + fmt(run / 2 + w, 2) + " x " + fmt(2 * w + 0.1, 2) + " m (une volée centrale, deux volées de départ)" : "Marches balancées : le giron se réduit dans le virage, vérifiez-le sur plan");
    return o;
  }
  function gcl(s, o) {
    var sd = parseInt(s.gs, 10), ml;
    if (s.gc === "0") { return []; }
    ml = o.hel ? o.nm * o.th * (o.R + (sd === 2 ? o.r : 0)) : (o.L + o.pe / 2) * sd;
    return [["Garde-corps et main courante : " + GCN[s.gc], "ml", s.gc, ml]];
  }
  function MAR(s, n) { return s.mc === "p-mverre" ? ["Marches en verre feuilleté", "u", "p-mverre", n] : ["Marches en bois", "u", "p-mbois", n]; }
  var RVN = { "p-rpierre": "pierre naturelle", "p-rmarbre": "marbre ou granite", "p-carr": "carrelage" };
  var STS = ["sh", "Forme de l'escalier", SHP, "d"];
  CAT.eba = G("Escalier en béton armé (toutes formes)", SF4.concat([["Épaisseur de la paillasse ou de la marche (m)", 0.15]], HEL), function (v, s, pf) {
    var o = stg(v[0], v[1], v[2], v[3], v[5], v[6], v[7], s.sh), ep = v[4], vb, cf;
    if (o.err) { return o; }
    if (o.hel) {
      vb = (o.A * (ep + o.h2 / 2) + Math.PI * v[6] * v[6] / 4 * v[0]) * pf;
      cf = o.A + o.nm * o.th * (o.R + o.r) * (ep + o.h2) + o.nm * (o.R - o.r) * o.h2;
    } else {
      vb = (o.L * v[3] * ep + o.nm * 0.5 * v[2] * o.h2 * v[3] + o.pal * ep) * (s.sh === "b" ? 1.05 : 1) * pf;
      cf = o.L * v[3] + o.pal + 2 * o.L * (ep + o.h2) + o.nm * v[3] * o.h2 + o.pe * ep;
    }
    o.det.push("Surface de coffrage estimée : " + fmt(cf, 2) + " m²");
    return { vb: vb, cfS: cf, det: o.det, l: gcl(s, o) };
  }, { b: 350, fr: 90, cf: 1, s: [STS].concat(SGC) });
  CAT.ebo = G("Escalier en bois", SF4.concat(HEL), function (v, s, pf) {
    var o = stg(v[0], v[1], v[2], v[3], v[4], v[5], v[6], s.sh), l = [];
    if (o.err) { return o; }
    if (o.hel) { l.push(["Marches en bois", "u", "p-mbois", o.nm * pf], ["Poteau central (colonne)", "u", "p-newel", 1], ["Pointes, vis et boulons", "kg", "p-clou", o.nm * 0.05]); }
    else {
      l.push(["Marches en bois", "u", "p-mbois", o.nt * pf]);
      if (s.cm === "1") { l.push(["Contremarches en bois", "m²", "p-plat", o.nt * v[3] * o.h2 * pf]); }
      l.push(["Limons en bois", "ml", "p-limon", o.L * (s.st === "c" ? 1 : 2) * 1.05 * pf]);
      if (o.pal > 0) { l.push(["Palier en bois", "m²", "p-plat", o.pal * pf]); }
      l.push(["Poteaux et newels", "u", "p-newel", 2 + (o.pal > 0 ? 2 : 0)], ["Pointes, vis et boulons", "kg", "p-clou", o.nt * 0.05]);
    }
    return { det: o.det, l: l.concat(gcl(s, o)) };
  }, { s: [STS, ["st", "Structure", [["l", "Deux limons latéraux"], ["c", "Limon central"]], "l"], ["cm", "Contremarches", [["1", "Avec contremarches"], ["0", "Sans (escalier ajouré)"]], "1"]].concat(SGC) });
  CAT.eac = G("Escalier en acier (métallique)", SF4.concat(HEL, [["Masse d'un limon (kg/m)", 12.9], ["Masse de la colonne centrale (kg/m), hélicoïdal seulement", 20, 1]]), function (v, s, pf) {
    var o = stg(v[0], v[1], v[2], v[3], v[4], v[5], v[6], s.sh), l = [], kg, tole = s.mc === "p-tole";
    if (o.err) { return o; }
    if (o.hel) {
      kg = (v[0] * v[8] + o.nm * o.th * o.R * v[7]) * pf;
      l.push(["Colonne centrale et limon hélicoïdal", "kg", "p-acier", kg], tole ? ["Marches en tôle larmée", "m²", "p-tole", o.A * 1.05 * pf] : MAR(s, o.nm * pf));
    } else {
      kg = o.L * (s.st === "c" ? 1 : 2) * v[7] * pf;
      l.push(["Limons métalliques", "kg", "p-acier", kg]);
      l.push(tole ? ["Marches en tôle larmée", "m²", "p-tole", (o.nt * v[2] * v[3] + o.pal) * 1.05 * pf] : MAR(s, o.nt * pf));
      if (o.pal > 0 && !tole) { l.push(s.mc === "p-mverre" ? ["Palier en verre feuilleté", "m²", "p-verre", o.pal * pf] : ["Palier en bois", "m²", "p-plat", o.pal * pf]); }
    }
    l.push(["Cornières, platines et soudure (10 %)", "kg", "p-acier", kg * 0.1], ["Peinture antirouille (2 couches)", "L", "p-peint", kg * 1.1 * 0.01]);
    return { det: o.det.concat(["Acier : " + fmt(kg, 0) + " kg"]), l: l.concat(gcl(s, o)) };
  }, { note: IPEN, s: [STS, ["st", "Limons", [["l", "Deux limons latéraux"], ["c", "Un limon central"]], "l"], ["mc", "Marches", [["p-tole", "Tôle larmée"], ["p-mbois", "Bois"]], "p-tole"]].concat(SGC) });
  CAT.egl = G("Escalier en verre (limons en acier, marches en verre feuilleté)", CAT.eac.f, function (v, s, pf) {
    return CAT.eac.fn(v, Object.assign({}, s, { mc: "p-mverre" }), pf);
  }, { note: IPEN, s: [STS, ["st", "Limons", [["l", "Deux limons latéraux"], ["c", "Un limon central"]], "l"]].concat(SGC) });
  CAT.epi = G("Escalier en béton revêtu (pierre, marbre, granite, carrelage)", CAT.eba.f, function (v, s, pf) {
    var r = CAT.eba.fn(v, s, pf), o = stg(v[0], v[1], v[2], v[3], v[5], v[6], v[7], s.sh), sf;
    if (r.err) { return r; }
    sf = o.hel ? o.A * 1.1 + o.nm * (o.R - o.r) * o.h2 : (o.nt * v[3] * (v[2] + o.h2) + o.pal) * 1.1;
    r.l = r.l.concat([["Revêtement des marches : " + RVN[s.rv], "m²", s.rv, sf * pf]]);
    return r;
  }, { b: 350, fr: 90, cf: 1, s: [STS, ["rv", "Revêtement des marches", [["p-rpierre", "Pierre naturelle"], ["p-rmarbre", "Marbre ou granite"], ["p-carr", "Carrelage"]], "p-rmarbre"]].concat(SGC) });
  CAT.epe = G("Perron et marches d'entrée (béton)", [["Nombre de marches", 3], ["Hauteur d'une marche (m)", 0.15], ["Giron (m)", 0.3], ["Largeur (m)", 1.5]], function (v, s, pf) {
    return { vb: v[1] * v[2] * v[3] * v[0] * (v[0] + 1) / 2 * pf, det: ["Marches pleines empilées : le remblai sous le perron peut réduire le béton"], l: [] };
  }, { b: 300 });
  CAT.epr = G("Rampe d'accès (béton)", [["Longueur (m)", ""], ["Largeur (m)", 1.2], ["Épaisseur (m)", 0.12], ["Dénivelé à rattraper (m)", 0.3]], function (v, s, pf) {
    var pe = v[3] / v[0] * 100;
    return { vb: v[0] * v[1] * v[2] * pf, det: ["Pente : " + fmt(pe, 1) + " %" + (pe > 8 ? ". Pente forte : au-delà de 8 % la rampe devient difficile pour les fauteuils roulants" : "")], l: [] };
  }, { b: 300 });
  CAT.egc = G("Garde-corps et main courante (seuls)", [["Longueur totale (m)", ""]], function (v, s, pf) {
    return { det: ["Longueur : " + fmt(v[0], 2) + " m"], l: s.gc === "0" ? [] : [["Garde-corps et main courante : " + GCN[s.gc], "ml", s.gc, v[0]]] };
  }, { s: [["gc", "Matériau", [["p-gcb", "Bois"], ["p-gca", "Acier (tubes, fer)"], ["p-gci", "Inox"]], "p-gca"]] });

  // ===== CHARPENTE ET COUVERTURE =====
  var RF = [["Longueur du bâtiment (m)", ""], ["Largeur du bâtiment, portée (m)", ""], ["Pente de la toiture (%)", 30], ["Débord du toit (m)", 0.5]];
  var RS = ["tf", "Forme de la toiture", [["2", "Deux pentes"], ["1", "Une pente (monopente)"], ["4", "Quatre pentes (croupe)"]], "2"];
  var FFN = { s: "Ferme simple", p: "Ferme à poinçon", pc: "Ferme à poinçon et contrefiches", w: "Ferme en W (Fink)", n: "Ferme en N (Pratt)", m: "Ferme en M (Fink double)" };
  var FF = ["ff", "Forme de la ferme (portées indicatives)", [["s", "Simple : entrait et arbalétriers (jusqu'à 5 m)"], ["p", "À poinçon (jusqu'à 8 m)"], ["pc", "À poinçon et contrefiches (6 à 10 m)"], ["w", "En W : Fink ou fermette (6 à 14 m)"], ["n", "En N : Pratt (8 à 16 m)"], ["m", "En M : Fink double (12 à 20 m)"]], "pc"];
  function webs(f, l, h, tf) {
    var m = tf === "1", L = m ? 2 * l : l, d = function (a, b) { return Math.sqrt(a * a + b * b); }, x = 0;
    if (f === "p") { x = h; }
    else if (f === "pc") { x = h + 2 * d(L / 4, h / 2); }
    else if (f === "w") { x = 2 * (d(L / 12, h / 2) + d(L / 6, h)); }
    else if (f === "n") { x = 2 * h + 2 * d(L / 4, h / 2); }
    else if (f === "m") { x = h + 2 * (d(L / 12, h / 3) + d(L / 12, 2 * h / 3) + d(L / 6, 2 * h / 3)); }
    return m ? x / 2 : x;
  }
  function rg(L, l, p, d, sh) {
    var t = p / 100, c = 1 / Math.sqrt(1 + t * t), Lt = L + 2 * d, lt = l + 2 * d, half = sh === "1" ? lt : lt / 2, o = { t: t, c: c, Lt: Lt, lt: lt, R: half / c, S: Lt * lt / c, h: t * (sh === "1" ? l : l / 2), hip: 0 };
    if (sh === "1") { o.ridge = Lt; o.eaves = Lt; o.rives = 2 * o.R; }
    else if (sh === "2") { o.ridge = Lt; o.eaves = 2 * Lt; o.rives = 4 * o.R; }
    else { o.ridge = Math.max(L - l, 0); o.hip = 4 * (lt / 2) * Math.sqrt(2 + t * t); o.eaves = 2 * (Lt + lt); o.rives = 0; }
    o.det = "Surface de toiture : " + fmt(o.S, 2) + " m² ; rampant " + fmt(o.R, 2) + " m ; pente " + fmt(Math.atan(t) * 180 / Math.PI, 1) + " degrés ; faîtage " + fmt(o.ridge, 2) + " m";
    return o;
  }
  function rgv(v, s) { return rg(v[0], v[1], v[2], v[3], s.tf); }
  var PTRF = function (a, b, t) { return 2 * t * (a + b - 2 * t) * 0.00785; };
  var STL = function (kg) { return [["Platines, boulons et soudure (8 %)", "kg", "p-acier", kg * 0.08], ["Peinture antirouille (2 couches)", "L", "p-peint", kg * 1.08 * 0.01]]; };
  CAT.cht = G("Charpente en bois", RF.concat([["Entraxe des fermes (m)", 2.5], ["Entraxe des pannes (m)", 1], ["Entraxe des chevrons (m), tuiles seulement", 0.5], ["Entraxe des liteaux (m), tuiles seulement", 0.33]]), function (v, s, pf) {
    var g = rgv(v, s), nf = cl(v[0] / v[4]) + 1, wb = webs(s.ff, v[1], g.h, s.tf), mlf = (s.tf === "1" ? 1 : 2) * g.R + v[1] + wb, l = [], d = [g.det, FFN[s.ff] + " : " + nf + " fermes de " + fmt(mlf, 2) + " m de bois chacune (arbalétriers, entrait et " + fmt(wb, 2) + " m de poinçon, diagonales ou montants)"];
    l.push(["Bois de ferme", "ml", "p-bois", nf * mlf * pf], ["Pannes en bois", "ml", "p-bois", g.S / v[5] * pf]);
    if (s.cv === "u") { l.push(["Chevrons en bois", "ml", "p-chev", g.S / v[6] * pf], ["Liteaux en bois", "ml", "p-lit", g.S / v[7] * pf]); d.push("Tuiles : chevrons et liteaux ajoutés"); }
    l.push(["Pointes, équerres et boulons", "kg", "p-clou", g.S * 0.2]);
    return { det: d, l: l };
  }, { s: [RS, FF, ["cv", "Couverture prévue", [["t", "Tôles ou bacs (posés sur les pannes)"], ["u", "Tuiles (chevrons et liteaux)"]], "t"]] });
  CAT.chp = G("Charpente métallique : fermes tubulaires PTR", RF.concat([["Entraxe des fermes (m)", 3], ["Côté a des tubes (mm)", 50], ["Côté b des tubes (mm)", 50], ["Épaisseur t (mm)", 2], ["Majoration pour assemblages et chutes (coefficient)", 1.1], ["Entraxe des pannes (m)", 1], ["Masse d'une panne (kg/m)", 2.4]]), function (v, s, pf) {
    var g = rgv(v, s), nf = cl(v[0] / v[4]) + 1, m = PTRF(v[5], v[6], v[7]), wb = webs(s.ff, v[1], g.h, s.tf), mlf = ((s.tf === "1" ? g.R : 2 * g.R) + v[1] + wb) * v[8], k1, k2;
    if (!(m > 0)) { return { err: "Vérifiez les dimensions du tube : l'épaisseur est trop grande." }; }
    k1 = nf * mlf * m * pf; k2 = g.S / v[9] * v[10] * pf;
    return { det: [g.det, FFN[s.ff] + " : " + nf + " fermes de " + fmt(mlf, 1) + " m de tube (" + fmt(m, 2) + " kg/m)", "Acier : fermes " + fmt(k1, 0) + " kg + pannes " + fmt(k2, 0) + " kg"],
      l: [["Fermes en tubes PTR", "kg", "p-acier", k1], ["Pannes métalliques", "kg", "p-acier", k2]].concat(STL(k1 + k2)) };
  }, { s: [RS, FF] });
  CAT.cpi = G("Charpente métallique : portiques IPE (hangar)", RF.concat([["Hauteur des poteaux (m)", 4], ["Entraxe des portiques (m)", 5], ["Masse du profilé des portiques (kg/m)", 42.2], ["Entraxe des pannes (m)", 1.5], ["Masse d'une panne (kg/m)", 6.5]]), function (v, s, pf) {
    var g = rgv(v, s), np = cl(v[0] / v[5]) + 1, k1 = np * (2 * v[4] + (s.tf === "1" ? g.R : 2 * g.R)) * v[6] * pf, k2 = g.S / v[7] * v[8] * pf;
    return { det: [g.det, np + " portiques, acier : portiques " + fmt(k1, 0) + " kg + pannes " + fmt(k2, 0) + " kg"],
      l: [["Portiques métalliques (IPE)", "kg", "p-acier", k1], ["Pannes métalliques", "kg", "p-acier", k2]].concat(STL(k1 + k2)) };
  }, { note: IPEN, s: [RS] });
  CAT.cpl = G("Charpente légère PTR (pannes et chevrons)", RF.concat([["Côté a des tubes (mm)", 40], ["Côté b des tubes (mm)", 40], ["Épaisseur t (mm)", 2], ["Entraxe des pannes (m)", 1.2], ["Entraxe des chevrons (m), 0 = sans", 0.6, 1]]), function (v, s, pf) {
    var g = rgv(v, s), m = PTRF(v[4], v[5], v[6]), ml = g.S / v[7] + (v[8] > 0 ? g.S / v[8] : 0), kg = ml * m * pf;
    if (!(m > 0)) { return { err: "Vérifiez les dimensions du tube : l'épaisseur est trop grande." }; }
    return { det: [g.det, "Tubes : " + fmt(ml, 1) + " m soit ≈ " + cl(ml / 6) + " barres de 6 m (" + fmt(m, 2) + " kg/m)"], l: [["Tubes PTR (pannes et chevrons)", "kg", "p-acier", kg]].concat(STL(kg)) };
  }, { s: [RS] });
  CAT.cba = G("Charpente en béton armé (fermes ou portiques)", RF.concat([["Entraxe des fermes (m)", 4], ["Largeur de la section des barres (m)", 0.2], ["Hauteur de la section des barres (m)", 0.3]]), function (v, s, pf) {
    var g = rgv(v, s), nf = cl(v[0] / v[4]) + 1, wb = webs(s.ff, v[1], g.h, s.tf), mlf = (s.tf === "1" ? 1 : 2) * g.R + v[1] + wb, ml = nf * mlf;
    return { vb: ml * v[5] * v[6] * pf, cfS: ml * 2 * (v[5] + v[6]), det: [g.det, FFN[s.ff] + " : " + nf + " fermes de " + fmt(mlf, 2) + " m de barres en béton (" + fmt(ml, 1) + " m en tout)", "Les pannes (en béton ou en acier) se comptent à part"], l: [] };
  }, { b: 350, fr: 120, cf: 1, s: [RS, FF] });
  var COV = { "p-tbac": ["Tôle bac aluzinc", "m²", 1.1], "p-tond": ["Tôle ondulée galvanisée", "m²", 1.15], "p-tuib": ["Tuiles béton", "u", 10.5], "p-tuit": ["Tuiles en terre cuite", "u", 12],
    "p-bard": ["Bardeau bitumé (shingle)", "m²", 1.1], "p-sand": ["Panneaux sandwich", "m²", 1.05], "p-fibr": ["Plaques de fibrociment", "m²", 1.15], "p-chau": ["Chaume, paille ou raphia", "m²", 1.1] };
  CAT.cov = G("Couverture (tôles, tuiles, bardeau, sandwich...)", RF, function (v, s, pf) {
    var g = rgv(v, s), c = COV[s.cv], l = [], fx = g.ridge + g.hip + g.rives, vis = ["p-tbac", "p-tond", "p-sand", "p-fibr"].indexOf(s.cv) >= 0;
    l.push([c[0], c[1], s.cv, g.S * c[2] * pf]);
    if (vis) { l.push(["Vis ou clous de toiture avec rondelles", "u", "p-vis", g.S * 6]); }
    if (fx > 0) { l.push(["Faîtage, arêtiers et rives", "ml", "p-fait", fx]); }
    if (s.gt === "1") { l.push(["Gouttières", "ml", "p-gout", g.eaves], ["Descentes d'eau pluviale", "u", "p-desc", Math.max(2, cl(g.eaves / 10))]); }
    if (s.so !== "0") { l.push([s.so === "p-film" ? "Film réflecteur ou pare-pluie" : "Isolant sous toiture", "m²", s.so, g.S * 1.1]); }
    return { det: [g.det, "Égouts (bas de toit) : " + fmt(g.eaves, 2) + " m ; rives : " + fmt(g.rives, 2) + " m", "La charpente se calcule à part (fermes, pannes)"], l: l };
  }, { s: [RS, ["cv", "Type de couverture", Object.keys(COV).map(function (k) { return [k, COV[k][0]]; }), "p-tbac"], ["gt", "Gouttières et descentes", [["1", "Oui, sur les égouts"], ["0", "Non"]], "1"],
    ["so", "Sous-toiture", [["0", "Aucune"], ["p-film", "Film réflecteur ou pare-pluie"], ["p-iso", "Isolant (laine ou polystyrène)"]], "0"]] });
  CAT.ttr = G("Toiture terrasse (forme de pente + étanchéité)", [["Surface de la terrasse (m²)", ""], ["Périmètre de la terrasse (m)", ""], ["Épaisseur moyenne du béton de pente (cm)", 6], ["Hauteur des relevés d'étanchéité (m)", 0.25]], function (v, s, pf) {
    var S = v[0], l = [], ET = { "p-etb": "Étanchéité bitumineuse bicouche", "p-etm": "Membrane d'étanchéité PVC ou EPDM", "p-etr": "Résine d'étanchéité" };
    if (s.io !== "0") { l.push(["Isolant de toiture terrasse", "m²", "p-iso", S * 1.05]); }
    l.push([ET[s.et], "m²", s.et, (S + v[1] * v[3]) * 1.1]);
    if (s.pr === "gr") { l.push([matn("g1525") + " (protection)", "m³", "p-g1525", S * 0.04]); }
    if (s.pr === "p-carr") { l.push(["Dalles ou carrelage de protection", "m²", "p-carr", S * 1.05]); }
    l.push(["Descentes d'eau pluviale", "u", "p-desc", Math.max(2, cl(S / 50))]);
    return { vb: S * v[2] / 100 * pf, det: ["Surface : " + fmt(S, 2) + " m² ; relevés : " + fmt(v[1] * v[3], 2) + " m²", "La dalle porteuse se calcule dans l'onglet Dalle ; l'acrotère aussi"], l: l };
  }, { b: 250, s: [["io", "Isolation", [["0", "Sans isolant"], ["p-iso", "Avec isolant"]], "0"], ["et", "Étanchéité", [["p-etb", "Bitume bicouche"], ["p-etm", "Membrane PVC ou EPDM"], ["p-etr", "Résine"]], "p-etb"],
    ["pr", "Protection", [["0", "Aucune"], ["gr", "Gravillons"], ["p-carr", "Dalles ou carrelage"]], "0"]] });

  TYPES.dalle.forEach(function (t) { t.el = t.el.filter(function (k) { return k !== "esc"; }); });
  TYPES.escl = [
    { nom: "Escalier en béton armé", d: "Droit, quart tournant, demi-tournant, double quart tournant, impérial, balancé ou hélicoïdal. Béton, coffrage, acier et garde-corps.", el: ["eba"] },
    { nom: "Escalier en béton revêtu de pierre, marbre ou carrelage", d: "Escalier en béton armé dont les marches sont habillées de pierre naturelle, de marbre, de granite ou de carrelage. Toutes les formes.", el: ["epi"] },
    { nom: "Escalier en bois", d: "Marches, limons, contremarches, newels et garde-corps. Toutes les formes, y compris le colimaçon.", el: ["ebo"] },
    { nom: "Escalier en acier (métallique)", d: "Limons en acier, marches en tôle larmée ou en bois, toutes les formes, y compris l'hélicoïdal.", el: ["eac"] },
    { nom: "Escalier en verre", d: "Limons en acier et marches en verre feuilleté de sécurité. Toutes les formes, y compris l'hélicoïdal.", el: ["egl"] },
    { nom: "Perron et rampe d'accès", d: "Marches d'entrée en béton et rampe pour poussettes ou fauteuils roulants.", el: ["epe", "epr"] },
    { nom: "Garde-corps et main courante", d: "Garde-corps seuls en bois, acier ou inox (balcon, terrasse, escalier existant).", el: ["egc"] }
  ];
  TYPES.charp = [
    { nom: "Charpente en bois + couverture", d: "Fermes en bois (simple, à poinçon, en W, en N, en M), pannes, et chevrons et liteaux pour les tuiles, puis la couverture.", el: ["cht", "cov"] },
    { nom: "Charpente métallique : fermes tubulaires PTR + couverture", d: "Fermes en tubes PTR (simple, à poinçon, en W, en N, en M) et pannes métalliques, puis la couverture.", el: ["chp", "cov"] },
    { nom: "Charpente légère en PTR (pannes et chevrons) + couverture", d: "Pannes et chevrons en tubes PTR, sans fermes, pour petites toitures.", el: ["cpl", "cov"] },
    { nom: "Charpente métallique : hangar en portiques IPE + couverture", d: "Portiques en profilés IPE avec pannes métalliques, pour grands volumes.", el: ["cpi", "cov"] },
    { nom: "Charpente en béton armé + couverture", d: "Fermes ou portiques en béton armé (simple, à poinçon, en W, en N, en M) avec coffrage et acier, puis la couverture.", el: ["cba", "cov"] },
    { nom: "Toiture terrasse (étanchéité)", d: "Béton de pente, isolation, étanchéité, protection et descentes d'eau, avec acrotère.", el: ["ttr", "acr"] },
    { nom: "Couverture seule (charpente existante)", d: "Tôles, tuiles, bardeau, sandwich, chaume, avec faîtage, gouttières et sous-toiture.", el: ["cov"] }
  ];
  var POSTES = { enduit: [{ nom: "Crépissage (enduit)", t: "e", dos: 350 }] };
  var PRIX = [
    ["p-mo", "Main d'œuvre (total)", 0],
    ["p-10c", "Parpaing 10 creux", 350], ["p-10p", "Parpaing 10 plein", 450],
    ["p-12c", "Parpaing 12 creux", 370], ["p-12p", "Parpaing 12 plein", 470], ["p-15c", "Parpaing 15 creux", 400], ["p-15p", "Parpaing 15 plein", 500],
    ["p-20c", "Parpaing 20 creux", 500], ["p-20p", "Parpaing 20 plein", 600],
    ["p-acier", "Acier profilé IPE et tubes PTR (kg)", 900],
    ["p-arm", "Acier d'armature (kg)", 800], ["p-fil", "Fil d'attache (kg)", 1200],
    ["p-colle", "Colle carrelage (sac 25 kg)", 6500], ["p-joint", "Joint carrelage (sac 5 kg)", 3000],
    ["p-brou", "Capacité d'une brouette (m³)", 0.065], ["p-cam", "Capacité d'un camion (m³)", 10],
    ["p-deb", "Déblai (terrassement) : prix du m³", 2500],
    ["p-pout", "Poutrelle béton armé ou précontrainte : prix du mètre", 2500], ["p-pouts", "Poutrelle à treillis raidi : prix du mètre", 3000],
    ["p-hrd", "Hourdis béton : prix de l'unité", 500], ["p-hrt", "Hourdis terre cuite : prix de l'unité", 600], ["p-hrp", "Entrevous polystyrène : prix de l'unité", 1200],
    ["p-treillis", "Treillis soudé : prix du m²", 2200], ["p-bac", "Bac acier ou tôle nervurée : prix du m²", 9000], ["p-gouj", "Goujon connecteur : prix de l'unité", 300],
    ["p-tole", "Tôle larmée : prix du m²", 12000], ["p-pred", "Prédalle béton : prix du m²", 15000], ["p-alv", "Dalle alvéolaire précontrainte : prix du m²", 25000],
    ["p-sol", "Solive en bois : prix du mètre", 2500], ["p-plat", "Planches de plancher : prix du m²", 6000], ["p-cp", "Contreplaqué ou OSB : prix du m²", 5500],
    ["p-clou", "Pointes et clous : prix du kg", 1200], ["p-poly", "Film polyane : prix du m²", 300],
    ["p-cofb", "Planches de coffrage : prix du m²", 3500], ["p-cofm", "Coffrage métallique (location) : prix du m²", 2000],
    ["p-chev", "Chevron, bois de soutien : prix du mètre", 1200], ["p-madr", "Madrier : prix du mètre", 2000],
    ["p-etai", "Étai métallique (location) : prix de l'unité", 1500], ["p-etaib", "Étai en bois ou rondin : prix de l'unité", 1000],
    ["p-huile", "Huile de décoffrage : prix du litre", 1500], ["p-cale", "Cale d'enrobage : prix de l'unité", 50],
    ["p-bois", "Bois de charpente : prix du mètre", 3000], ["p-lit", "Liteau en bois : prix du mètre", 500], ["p-vis", "Vis ou clou de toiture : prix de l'unité", 50],
    ["p-fait", "Faîtage, arêtiers et rives : prix du mètre", 2500], ["p-gout", "Gouttière : prix du mètre", 3500], ["p-desc", "Descente d'eau pluviale : prix de l'unité", 6000],
    ["p-tbac", "Tôle bac aluzinc : prix du m²", 5500], ["p-tond", "Tôle ondulée galvanisée : prix du m²", 3500], ["p-tuib", "Tuile béton : prix de l'unité", 400],
    ["p-tuit", "Tuile en terre cuite : prix de l'unité", 500], ["p-bard", "Bardeau bitumé : prix du m²", 7000], ["p-sand", "Panneau sandwich : prix du m²", 14000],
    ["p-fibr", "Plaque de fibrociment : prix du m²", 4500], ["p-chau", "Chaume, paille ou raphia : prix du m²", 1500], ["p-film", "Film réflecteur ou pare-pluie : prix du m²", 1200],
    ["p-iso", "Isolant (laine, polystyrène) : prix du m²", 4500], ["p-etb", "Étanchéité bitume bicouche : prix du m²", 6500], ["p-etm", "Membrane PVC ou EPDM : prix du m²", 9000],
    ["p-etr", "Résine d'étanchéité : prix du m²", 7500], ["p-carr", "Dalles ou carrelage de protection : prix du m²", 6000], ["p-peint", "Peinture antirouille : prix du litre", 3500],
    ["p-mbois", "Marche d'escalier en bois : prix de l'unité", 15000], ["p-limon", "Limon d'escalier en bois : prix du mètre", 6000], ["p-newel", "Poteau ou newel d'escalier : prix de l'unité", 12000],
    ["p-mverre", "Marche en verre feuilleté : prix de l'unité", 45000], ["p-verre", "Verre feuilleté de sécurité (palier) : prix du m²", 40000], ["p-rpierre", "Pierre naturelle pour marches : prix du m²", 18000], ["p-rmarbre", "Marbre ou granite pour marches : prix du m²", 25000],
    ["p-gcb", "Garde-corps en bois : prix du mètre", 12000], ["p-gca", "Garde-corps en acier : prix du mètre", 15000], ["p-gci", "Garde-corps en inox : prix du mètre", 35000]
  ];
  var MATS = [
    { k: "c325", g: "c", n: "Ciment 32,5 (portland composé)", p: 6000, free: 1 },
    { k: "c425", g: "c", n: "Ciment 42,5 (haute performance)", p: 6500, free: 1 },
    { k: "c525", g: "c", n: "Ciment 52,5 (haute résistance)", p: 8000 },
    { k: "sg", g: "s", n: "Sable grossier (béton)", p: 12000, free: 1 },
    { k: "sm", g: "s", n: "Sable moyen (mortier)", p: 12000, free: 1 },
    { k: "sf", g: "s", n: "Sable fin (enduit, finition)", p: 14000, free: 1 },
    { k: "ssan", g: "s", n: "Sable de la Sanaga", p: 12000, free: 1 },
    { k: "sl", g: "s", n: "Sable lavé de rivière", p: 15000 },
    { k: "sc", g: "s", n: "Sable concassé de carrière", p: 13000 },
    { k: "g38", g: "g", n: "Gravillon 3/8", p: 20000 },
    { k: "g515", g: "g", n: "Gravier 5/15", p: 20000, free: 1 },
    { k: "g1525", g: "g", n: "Gravier 15/25", p: 20000, free: 1 },
    { k: "g2540", g: "g", n: "Gravier 25/40", p: 18000, free: 1 },
    { k: "gr", g: "g", n: "Gravier roulé de rivière", p: 18000 },
    { k: "gtv", g: "g", n: "Tout-venant", p: 10000, free: 1 },
    { k: "moel", g: "p", n: "Moellons", p: 15000, free: 1 },
    { k: "heri", g: "p", n: "Pierres de hérissonnage", p: 12000, free: 1 },
    { k: "lat", g: "p", n: "Latérite (remblai)", p: 5000, free: 1 }
  ];
  var MATBY = {};
  MATS.forEach(function (m) { MATBY[m.k] = m; });
  MATBY.smix = { k: "smix", n: "Mélange sable fin + sable de la Sanaga" };
  PRIX = MATS.map(function (m) { return ["p-" + m.k, m.n + (m.g === "c" ? " : prix du sac de 50 kg" : " : prix du m³"), m.p]; }).concat(PRIX);
  function matn(k, d) { return (MATBY[k] || MATBY[d] || { n: "Matériau" }).n; }
  function matSel(r, id, label, g, cur) {
    var o = MATS.filter(function (m) { return m.g === g && (m.free || (typeof PRO !== "undefined" && PRO && PRO.on)); }).map(function (m) { return [m.k, m.n]; });
    if (g === "s" && r === "elev") { o.unshift(["smix", MATBY.smix.n]); cur = "smix"; }
    return sel(r, id, label, o, cur);
  }

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(id) {
    var n = parseFloat(String($(id).value).replace(/\s/g, "").replace(",", "."));
    return isNaN(n) ? NaN : n;
  }
  function n0(id) { var n = num(id); return isNaN(n) ? 0 : n; }
  function fmt(n, d) { return n.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function sacs(kg) { return Math.ceil(Math.round((kg / SAC) * 100) / 100); }
  function money(n, devise) {
    // Essayer d'utiliser la devise sélectionnée dans l'application principale
    // Vérifier d'abord window.bcDevise défini par l'index.html
    let deviseChoisie = "XAF";
    try {
      if (window.bcDevise && window.bcDevise.courante) {
        deviseChoisie = window.bcDevise.courante;
      }
    } catch (er) {}
    
    // Si une devise différente de XAF est sélectionnée, essayer de la convertir
    if (deviseChoisie !== "XAF") {
      // Essayer d'obtenir le taux depuis window.bcTaux
      const taux = window.bcTaux && window.bcTaux[deviseChoisie];
      if (taux && !isNaN(taux) && taux > 0) {
        const montantConverti = Math.round(n / taux);
        // Formater avec le bon symbole
        const symbole = window.bcSymbole && window.bcSymbole[deviseChoisie] || 
          {EUR: "€", USD: "$", XOF: "CFA", CAD: "C$", GBP: "£", CHF: "CHF", MAD: "د.م.", NGN: "₦", GHS: "₵"}[deviseChoisie] || "?";
        try {
          return new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(montantConverti) + " " + symbole;
        } catch (e) {
          return fmt(montantConverti, 0) + " " + symbole;
        }
      }
    }
    // Par défaut: afficher en FCFA
    return fmt(Math.round(n), 0) + " FCFA";
  }
  function vx(v) { var b = n0("p-brou") || 0.065, c = n0("p-cam") || 10; return "≈ " + fmt(Math.ceil(v / b - 1e-9), 0) + " brouettes · " + fmt(v / c, 2) + " camion(s)"; }
  function sandParts(e) { if (e.smix) { return [["sf", e.sable * e.smix.sf], ["ssan", e.sable * e.smix.ssan]]; } return e.sable > 0 ? [[e.ts || "sg", e.sable]] : []; }
  function plab(k) { return "parpaing " + k.slice(0, -1) + " cm " + (k.slice(-1) === "c" ? "creux" : "plein"); }

  function inp(r, id, label, val) {
    return '<label for="' + r + "-" + id + '">' + esc(label) + '</label><input id="' + r + "-" + id +
      '" type="text" inputmode="decimal" value="' + esc(String(val).replace(".", ",")) + '">';
  }
  function sel(r, id, label, opts, cur) {
    var h = '<label for="' + r + "-" + id + '">' + esc(label) + '</label><select id="' + r + "-" + id + '">';
    opts.forEach(function (o) {
      h += '<option value="' + o[0] + '"' + (String(o[0]) === String(cur) ? " selected" : "") + ">" + esc(o[1]) + "</option>";
    });
    return h + "</select>";
  }
  function dosSel(r, label, cur) {
    return sel(r, "dos", label, DOS.map(function (d) { return [d, d + " kg/m³"]; }), cur);
  }
  function plist(r) {
    return r === "enduit" ? POSTES.enduit : TYPES[r][$("typ-" + r).selectedIndex].el.filter(okEl).map(function (k) { return CAT[k]; });
  }
  if (!niv("PE")) { TYPES.fond = [{ nom: "Longrines", d: "Poutres de liaison entre les fondations. Les autres éléments de fondation (béton de propreté, semelles, radier, puits, soubassement, remblai...) sont réservés aux offres Pass Projet et Entreprise.", el: ["lon"] }]; }
  if (!niv("PE")) {
    TYPES.dalle = [{ nom: "Dalle (offres Pass Projet et Entreprise)", d: "Tous les types de dalle sont réservés aux offres Pass Projet et Entreprise. Voir l'onglet Version Pro.", el: ["dal"] }];
    TYPES.coff = [{ nom: "Coffrage (offres Pass Projet et Entreprise)", d: "Le coffrage et l'étaiement sont réservés aux offres Pass Projet et Entreprise. Voir l'onglet Version Pro.", el: ["cfs"] }];
  }
  if (!niv("PE")) {
    TYPES.escl = [{ nom: "Escalier (offres Pass Projet et Entreprise)", d: "Les escaliers sont réservés aux offres Pass Projet et Entreprise. Voir l'onglet Version Pro.", el: ["eba"] }];
    TYPES.charp = [{ nom: "Charpente (offres Pass Projet et Entreprise)", d: "La charpente et la couverture sont réservées aux offres Pass Projet et Entreprise. Voir l'onglet Version Pro.", el: ["cov"] }];
  }
  Object.keys(CAT).forEach(function (k) { CAT[k].k = k; });
  var ORDEL = ["prop", "pui", "pie", "rad", "ner", "semi", "semf", "cyc", "chev", "amo", "lon", "chb", "sou", "rem", "her", "pot", "poum", "mur", "chv", "pou", "chh", "lin", "dal", "con", "dcc", "dnv", "dco", "dpt", "dme", "dbo", "ddal", "dpr", "acr", "esc", "cfs", "cfp", "cfb", "cfv", "cfd", "eba", "ebo", "eac", "epe", "epr", "egc", "cht", "chp", "cpi", "cpl", "cov", "ttr"];
  function ordre(r) {
    var a = [];
    entries.forEach(function (e, i) { if (e.rub === r) { a.push(i); } });
    a.sort(function (x, y) {
      var kx = entries[x].ord != null ? entries[x].ord : 500 + x, ky = entries[y].ord != null ? entries[y].ord : 500 + y;
      return kx - ky || x - y;
    });
    return a;
  }
  function cur(r) { return plist(r)[$("sel-" + r).selectedIndex]; }
  function F(r, p, fm) {
    if (!p.pot) { return p; }
    return FORMES[fm || ($(r + "-fm") ? $(r + "-fm").value : "car")];
  }

  function fillDef(r) {
    if (!$(r + "-dos")) { return; }
    var p = cur(r), dos = parseFloat($(r + "-dos").value);
    var d = (p.t === "b" || p.t === "g") ? { sa: 0.4, gr: 0.8, ea: 175 } : { sa: 1, ea: 200 };
    Object.keys(d).forEach(function (k) { $(r + "-" + k).value = String(d[k]).replace(".", ","); });
    $(r + "-info").textContent = "Pour 1 m³ à " + dos + " kg/m³ : ciment " + dos + " kg (" + fmt(dos / SAC, 1) +
      " sacs de 50 kg). Les quantités de sable, " + ((p.t === "b" || p.t === "g") ? "gravier " : "") + "et eau ci-dessous sont modifiables.";
  }
  function rd(r, id, def) { var n = num(r + "-" + id); return n >= 0 ? n : def; }

  function pfBox(r) { return r === "elev" ? '<div id="elev-pfbox">' + inp(r, "pf", "Part de sable fin dans le mélange (%) ; le reste est du sable de la Sanaga", 50) + "</div>" : ""; }
  function ntSel(r) {
    var o = [], k;
    for (k = 1; k <= (PLAN === "" ? 1 : MAXT); k++) { o.push([k, String(k)]); }
    return sel(r, "nt", "Nombre de types différents (" + (PLAN === "" ? "1 seul en version gratuite" : "maximum " + MAXT) + ")", o, 1) + '<div id="' + r + '-types"></div>';
  }
  function buildTypes(r) {
    var p = cur(r), f = F(r, p), n = p.u ? 1 : (parseInt($(r + "-nt").value, 10) || 1), old = {}, h = "", t, i, id;
    var els = $(r + "-types").querySelectorAll("input, select");
    for (i = 0; i < els.length; i++) { old[els[i].id] = els[i].value; }
    if (f.note) { h += '<div class="info">' + esc(f.note) + "</div>"; }
    for (t = 0; t < n; t++) {
      h += '<div class="typ"><h3>' + esc(p.u ? Cap(p.el) : Cap(p.el) + " " + String.fromCharCode(65 + t)) + "</h3>";
      for (i = 0; i < f.l.length; i++) {
        id = r + "-t" + t + "f" + i;
        h += inp(r, "t" + t + "f" + i, f.l[i], old[id] !== undefined ? old[id] : f.v[i]);
      }
      if (p.t === "m") {
        h += sel(r, "t" + t + "ep", "Épaisseur du parpaing de ce type de mur", [["10", "10 cm"], ["12", "12 cm"], ["15", "15 cm"], ["20", "20 cm"]], old[r + "-t" + t + "ep"] !== undefined ? old[r + "-t" + t + "ep"] : "15") +
          sel(r, "t" + t + "ty", "Type de parpaing", [["c", "Creux"], ["p", "Plein"]], old[r + "-t" + t + "ty"] !== undefined ? old[r + "-t" + t + "ty"] : "c");
      }
      h += "</div>";
    }
    $(r + "-types").innerHTML = h;
  }

  function buildForm(r) {
    var fm = $(r + "-fm") ? $(r + "-fm").value : "car";
    var p = cur(r), h = "", f = F(r, p, fm);
    if (p.t === "b") {
      if (p.pot) { h += sel(r, "fm", "Forme du poteau", Object.keys(FORMES).map(function (k) { return [k, FORMES[k].n]; }), fm); }
      h += p.u ? '<div class="info">Élément unique : une seule section pour tout l\'ouvrage.</div><div id="' + r + '-types"></div>' : ntSel(r);
      if (!f.steel) {
        h += dosSel(r, "Dosage du béton", p.dos) + '<div class="info" id="' + r + '-info"></div>' +
          matSel(r, "tc", "Type de ciment", "c", "c425") + matSel(r, "ts", "Type de sable", "s", "sg") + pfBox(r) +
          matSel(r, "tg", "Type de gravier", "g", r === "fond" ? "g1525" : "g515") +
          inp(r, "sa", "Sable par m³ de béton (m³)", 0.4) + inp(r, "gr", "Gravier par m³ de béton (m³)", 0.8) +
          inp(r, "ea", "Eau par m³ de béton (litres)", 175) + (p.cyc ? inp(r, "mo", "Part de moellons dans le volume (%)", 40) : "") + (p.fr !== undefined ? cfBlock(r, p.pot ? { cf: f.cf, fr: p.fr } : p) : "");
      }
      h += inp(r, "per", f.steel ? "Perte et chutes (%)" : "Perte (%)", 5);
    } else if (p.t === "m") {
      h += ntSel(r) +
        dosSel(r, "Dosage du mortier de pose", p.dos) + '<div class="info" id="' + r + '-info"></div>' +
        matSel(r, "tc", "Type de ciment", "c", "c425") + matSel(r, "ts", "Type de sable", "s", "sm") + pfBox(r) +
        inp(r, "sa", "Sable par m³ de mortier (m³)", 1) + inp(r, "ea", "Eau par m³ de mortier (litres)", 200) +
        inp(r, "per", "Casse et perte (%)", 5);
    } else if (p.t === "g") {
      if (p.note) { h += '<div class="info">' + esc(p.note) + "</div>"; }
      p.s.forEach(function (x) { h += sel(r, x[0], x[1], x[2], x[3]); });
      p.f.forEach(function (x, i) { h += inp(r, "g" + i, x[0], x[1]); });
      if (p.beton) {
        h += dosSel(r, "Dosage du béton", p.beton) + '<div class="info" id="' + r + '-info"></div>' +
          matSel(r, "tc", "Type de ciment", "c", "c425") + matSel(r, "ts", "Type de sable", "s", "sg") + matSel(r, "tg", "Type de gravier", "g", "g515") +
          inp(r, "sa", "Sable par m³ de béton (m³)", 0.4) + inp(r, "gr", "Gravier par m³ de béton (m³)", 0.8) + inp(r, "ea", "Eau par m³ de béton (litres)", 175) + (p.fr !== undefined ? cfBlock(r, p) : "");
      }
      h += inp(r, "per", p.pl || "Perte (%)", p.per);
    } else if (p.t === "v") {
      h += inp(r, "S", "Surface (m²)", "") + inp(r, "ep", "Épaisseur (cm)", p.ep) +
        sel(r, "mt", "Matériau", p.mats.map(function (k) { return [k, MATBY[k].n]; }), p.mats[0]) +
        inp(r, "per", "Foisonnement et pertes (%)", p.per);
    } else {
      h += inp(r, "S", "Surface à enduire (m²)", "") + inp(r, "e", "Épaisseur (cm)", 2) +
        dosSel(r, "Dosage du mortier", p.dos) + '<div class="info" id="' + r + '-info"></div>' +
        matSel(r, "tc", "Type de ciment", "c", "c325") + matSel(r, "ts", "Type de sable", "s", "sf") +
        inp(r, "sa", "Sable par m³ de mortier (m³)", 1) + inp(r, "ea", "Eau par m³ de mortier (litres)", 200) +
        inp(r, "per", "Perte (%)", 10);
    }
    $("form-" + r).innerHTML = h;
    if (p.t === "b" || p.t === "m") {
      buildTypes(r);
      if ($(r + "-nt")) { $(r + "-nt").addEventListener("change", function () { buildTypes(r); }); }
    }
    if ($(r + "-fm")) { $(r + "-fm").addEventListener("change", function () { buildForm(r); }); }
    if (r === "elev" && $("elev-ts") && $("elev-pfbox")) { var tgp = function () { $("elev-pfbox").style.display = $("elev-ts").value === "smix" ? "" : "none"; }; $("elev-ts").addEventListener("change", tgp); tgp(); }
    fillDef(r);
    if ($(r + "-dos")) { $(r + "-dos").addEventListener("change", function () { fillDef(r); }); }
    $("res-" + r).className = "res";
    $("add-" + r).disabled = true;
    pend[r] = null;
  }

  function bad(r, msg) {
    var x = $("res-" + r);
    x.className = "res err show";
    x.textContent = msg;
    if (!tourFait()) { x.insertAdjacentHTML("beforeend", '<p><b>Conseil de professionnel :</b> il manque une information. Cela arrive souvent quand on n\'a pas suivi la visite guidée de 2 minutes, qui explique chaque case pour exploiter BatiCalc à 100 %.</p><button type="button" class="btn bleu" data-tour-resume>Reprendre la visite guidée</button>'); }
    pend[r] = null;
    $("add-" + r).disabled = true;
  }
  function out(r, e) {
    var rows = [];
    Object.keys(e.parp).forEach(function (k) { rows.push([Cap(plab(k)), fmt(e.parp[k], 0)]); });
    if (e.acier) { rows.push(["Acier (profilés)", fmt(e.acier, 0) + " kg"]); } else if (e.kg > 0 || !e.lines) {
      rows.push([matn(e.tc, "c325"), fmt(e.kg, 0) + " kg (" + sacs(e.kg) + " sacs)"]);
      sandParts(e).forEach(function (s2) { rows.push([matn(s2[0]), fmt(s2[1], 2) + " m³", vx(s2[1])]); });
      if (e.gravier > 0) { rows.push([matn(e.tg, "g515"), fmt(e.gravier, 2) + " m³", vx(e.gravier)]); }
      rows.push(["Eau (environ)", fmt(e.eau, 0) + " litres"]);
    }
    (e.lines || []).forEach(function (x) { rows.push([x[0], x[1], x[4]]); });
    var h = "<b>" + esc(e.nom) + "</b>";
    (e.det || []).forEach(function (x) { h += "<div><small>" + esc(x) + "</small></div>"; });
    h += "<table>";
    rows.forEach(function (x) { h += "<tr><td>" + esc(x[0]) + "</td><td>" + esc(x[1]) + (x[2] ? "<br><small>" + esc(x[2]) + "</small>" : "") + "</td></tr>"; });
    var box = $("res-" + r);
    box.className = "res show";
    box.innerHTML = h + "</table>";
    e.rub = e.rub || r;
    pend[r] = e;
    $("add-" + r).disabled = false;
  }
  function Cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function calc(r) {
    if (["dalle", "coff", "escl", "charp"].indexOf(r) >= 0 && !niv("PE")) { return bad(r, "La dalle, le coffrage, les escaliers et la charpente sont réservés aux offres Pass Projet et Entreprise. Voir l'onglet Version Pro."); }
    if (r !== "enduit" && /Pieux|Ossature/.test(TYPES[r][$("typ-" + r).selectedIndex].nom) && !niv("E")) { return bad(r, "Les pieux et l'ossature métallique sont réservés à l'offre Entreprise. Voir l'onglet Version Pro."); }
    var p = cur(r), f = F(r, p), P = n0(r + "-per"), dos = $(r + "-dos") ? parseFloat($(r + "-dos").value) : 0, e, V, S, i, t, c, lt, det = [];
    var n = (p.t === "e" || p.t === "v" || p.u) ? 1 : (parseInt($(r + "-nt").value, 10) || 1);
    if (p.t === "b") {
      var V0 = 0, cfS = 0, vv, nm = p.nom + (p.pot ? " " + f.nm : "");
      for (t = 0; t < n; t++) {
        lt = p.u ? "" : " " + String.fromCharCode(65 + t);
        c = [];
        for (i = 0; i < f.l.length; i++) { c.push(num(r + "-t" + t + "f" + i)); }
        if (!c.every(function (x) { return x > 0; })) { return bad(r, "Remplissez toutes les cases (" + Cap(p.el) + lt + ") avec des nombres supérieurs à 0."); }
        vv = f.vol(c);
        V0 += vv;
        if (f.cf || p.cf) { cfS += (f.cf || p.cf)(c); }
        det.push(Cap(p.el) + lt + " : " + f.txt(c) + " = " + fmt(vv, 2) + (f.steel ? " kg" : " m³"));
      }
      V = V0 * (1 + P / 100);
      if (f.steel) {
        e = { nom: nm + " (" + fmt(V, 0) + " kg avec perte)", det: det, kg: 0, sable: 0, gravier: 0, eau: 0, parp: {}, acier: V };
      } else {
        var mo2 = p.cyc ? Math.min(Math.max(n0(r + "-mo"), 0), 70) / 100 : 0, vb = V * (1 - mo2);
        e = { nom: nm + " " + dos + " kg/m³ (" + (p.u ? "" : n + (n > 1 ? " types, " : " type, ")) + fmt(V, 2) + " m³ avec perte)", det: det,
              kg: vb * dos, sable: vb * rd(r, "sa", 0.4), gravier: vb * rd(r, "gr", 0.8), eau: vb * rd(r, "ea", 175), parp: {} };
        if (mo2 > 0) {
          var vm = V * mo2, pmo = n0("p-moel");
          e.lines = [["Moellons", fmt(vm, 2) + " m³", pmo, vm * pmo, vx(vm)]];
          e.mat = [["Moellons", vm, "m³"]];
          e.det.push(fmt(mo2 * 100, 0) + " % de moellons : " + fmt(vm, 2) + " m³ de moellons et " + fmt(vb, 2) + " m³ de béton");
        }
        if (p.fr !== undefined) { addCF(r, e, V, cfS, 1 + P / 100); }
      }
    } else if (p.t === "m") {
      var q, L, H, O, s, ept, tyt, kk, mort = 0, pk = {}, lbl = [], lb1;
      S = 0;
      for (t = 0; t < n; t++) {
        lt = String.fromCharCode(65 + t);
        q = num(r + "-t" + t + "f0"); L = num(r + "-t" + t + "f1"); H = num(r + "-t" + t + "f2"); O = n0(r + "-t" + t + "f3");
        if (!(q > 0) || !(L > 0) || !(H > 0)) { return bad(r, "Mur " + lt + " : entrez le nombre, la longueur et la hauteur (nombres supérieurs à 0)."); }
        s = q * (L * H - O);
        if (!(s > 0)) { return bad(r, "Mur " + lt + " : les portes et fenêtres sont plus grandes que le mur."); }
        ept = $(r + "-t" + t + "ep").value; tyt = $(r + "-t" + t + "ty").value; kk = ept + tyt;
        lb1 = ept + " cm " + (tyt === "c" ? "creux" : "plein");
        if (lbl.indexOf(lb1) < 0) { lbl.push(lb1); }
        S += s; mort += s * MORT[ept];
        pk[kk] = (pk[kk] || 0) + Math.ceil(s * 12.5 * (1 + P / 100));
        det.push("Mur " + lt + " : " + fmt(q, 0) + " x " + fmt(L, 2) + " m x " + fmt(H, 2) + " m, ouvertures " + fmt(O, 2) + " m² = " + fmt(s, 2) + " m², parpaing " + lb1);
      }
      e = { nom: p.nom + " " + lbl.join(" + ") + " (" + fmt(S, 2) + " m², mortier " + dos + ")", det: det,
            kg: mort * dos, sable: mort * rd(r, "sa", 1), gravier: 0, eau: mort * rd(r, "ea", 200), parp: pk };
    } else if (p.t === "g") {
      var gv = [], gs = {}, gok = true, o2, pf2 = 1 + P / 100;
      p.f.forEach(function (x, i) { var q = num(r + "-g" + i); if (isNaN(q) || q < 0 || (q === 0 && !x[2])) { gok = false; } gv.push(isNaN(q) ? 0 : q); });
      if (!gok) { return bad(r, "Remplissez toutes les cases avec des nombres supérieurs à 0."); }
      p.s.forEach(function (x) { gs[x[0]] = $(r + "-" + x[0]).value; });
      o2 = p.fn(gv, gs, pf2);
      if (o2.err) { return bad(r, o2.err); }
      e = { nom: p.nom, det: o2.det.slice(), kg: 0, sable: 0, gravier: 0, eau: 0, parp: {}, lines: [], mat: [] };
      o2.l.forEach(function (q) { var ln = LN(q[0], q[1], q[2], q[3]); e.lines.push(ln); if (!q[4]) { e.mat.push([q[0], ln[6], q[1]]); } });
      if (o2.vb > 0) {
        e.kg = o2.vb * dos; e.sable = o2.vb * rd(r, "sa", 0.4); e.gravier = o2.vb * rd(r, "gr", 0.8); e.eau = o2.vb * rd(r, "ea", 175);
        e.det.push("Béton : " + fmt(o2.vb, 2) + " m³ à " + dos + " kg/m³ (avec perte)");
        if (p.fr !== undefined) { addCF(r, e, o2.vb, o2.cfS || 0, pf2); }
      }
    } else if (p.t === "v") {
      S = num(r + "-S");
      var epv = num(r + "-ep"), mk = $(r + "-mt").value;
      if (!(S > 0) || !(epv > 0)) { return bad(r, "Entrez la surface et l'épaisseur (nombres supérieurs à 0)."); }
      V = S * epv / 100 * (1 + P / 100);
      var pk2 = n0("p-" + mk);
      e = { nom: p.nom + " " + fmt(S, 1) + " m² sur " + fmt(epv, 0) + " cm", det: ["Volume avec foisonnement et pertes : " + fmt(V, 2) + " m³"],
            kg: 0, sable: 0, gravier: 0, eau: 0, parp: {}, lines: [[MATBY[mk].n, fmt(V, 2) + " m³", pk2, V * pk2, vx(V)]], mat: [[MATBY[mk].n, V, "m³"]] };
    } else {
      S = num(r + "-S");
      var ee = num(r + "-e");
      if (!(S > 0) || !(ee > 0)) { return bad(r, "Entrez la surface et l'épaisseur (nombres supérieurs à 0)."); }
      V = (S * ee / 100) * (1 + P / 100);
      e = { nom: p.nom + " " + fmt(S, 1) + " m² sur " + fmt(ee, 1) + " cm (" + dos + " kg/m³)", kg: V * dos, sable: V * rd(r, "sa", 1), gravier: 0, eau: V * rd(r, "ea", 200), parp: {} };
    }
    if ($(r + "-tc")) { e.tc = $(r + "-tc").value; }
    if ($(r + "-ts")) { e.ts = $(r + "-ts").value; }
    if (e.ts === "smix") { var pf = Math.min(Math.max(n0(r + "-pf"), 0), 100) / 100; e.smix = { sf: pf, ssan: 1 - pf }; }
    if ($(r + "-tg")) { e.tg = $(r + "-tg").value; }
    e.det = e.det || [];
    var mt = [];
    if (e.tc && e.kg > 0) { mt.push(matn(e.tc)); }
    if (e.ts && e.sable > 0) { mt.push(matn(e.ts)); }
    if (e.tg && e.gravier > 0) { mt.push(matn(e.tg)); }
    if (mt.length) { e.det.push("Matériaux : " + mt.join(", ")); }
    if (e.smix) { e.det.push("Sable : " + fmt(e.smix.sf * 100, 0) + " % sable fin + " + fmt(e.smix.ssan * 100, 0) + " % sable de la Sanaga"); }
    if (r !== "enduit") { e.det.unshift("Type : " + TYPES[r][$("typ-" + r).selectedIndex].nom); }
    out(r, e);
  }

  function mat(e) {
    var s = [];
    Object.keys(e.parp).forEach(function (k) { s.push(fmt(e.parp[k], 0) + " " + plab(k)); });
    if (e.acier) { s.push(fmt(e.acier, 0) + " kg d'acier"); return s.join(" · "); }
    s.push(fmt(e.kg / SAC, 1) + " sacs de ciment", fmt(e.sable, 2) + " m³ de sable");
    if (e.gravier > 0) { s.push(fmt(e.gravier, 2) + " m³ de gravier"); }
    s.push(fmt(e.eau, 0) + " L d'eau");
    return s.join(" · ");
  }

  function save() {
    try {
      var p = {};
      PRIX.forEach(function (x) { p[x[0]] = $(x[0]).value; });
      p["p-client"] = $("p-client").value;
      ["p-moi-nom", "p-moi-tel", "p-moi-mail"].forEach(function (id) { p[id] = $(id).value; });
      localStorage.setItem(KEY, JSON.stringify({ entries: entries, p: p }));
    } catch (er) {}
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) { return; }
      var d = JSON.parse(raw);
      if (d && Array.isArray(d.entries)) { entries = d.entries; }
      if (d && d.p) { Object.keys(d.p).forEach(function (id) { if ($(id)) { $(id).value = d.p[id]; } }); }
    } catch (er) {}
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function pcs(x) { return String(pnum(x)).replace(".", ","); }
  function pnum(x) { var n = parseFloat(String(x).replace(",", ".")); return isNaN(n) ? 0 : n; }
  function dlines(e) {
    if (e.libre) { return [[e.nom, fmt(e.qte, e.qte % 1 ? 2 : 0) + (e.unite ? " " + e.unite : ""), e.pu, e.qte * e.pu]]; }
    var L = [], sc = e.kg / SAC;
    Object.keys(e.parp).forEach(function (k) { L.push([Cap(plab(k)), fmt(e.parp[k], 0) + " u", n0("p-" + k), e.parp[k] * n0("p-" + k)]); });
    if (e.kg > 0) { var kc = e.tc || "c325"; L.push([matn(kc) + " (sac de 50 kg)", fmt(sc, 1) + " sacs", n0("p-" + kc), sc * n0("p-" + kc)]); }
    sandParts(e).forEach(function (s2) { L.push([matn(s2[0]), fmt(s2[1], 2) + " m³", n0("p-" + s2[0]), s2[1] * n0("p-" + s2[0]), vx(s2[1])]); });
    if (e.gravier > 0) { var kq = e.tg || "g515"; L.push([matn(kq), fmt(e.gravier, 2) + " m³", n0("p-" + kq), e.gravier * n0("p-" + kq), vx(e.gravier)]); }
    if (e.acier > 0) { L.push(["Acier profilé IPE", fmt(e.acier, 0) + " kg", n0("p-acier"), e.acier * n0("p-acier")]); }
    (e.lines || []).forEach(function (x) { if (x[5]) { var pu = n0(x[5]); L.push([x[0], x[1], pu, x[6] * pu, x[4]]); } else { L.push(x); } });
    if (niv("E") && e.mo > 0) { L.push(["Main d'œuvre", "forfait", e.mo, e.mo]); }
    return L;
  }
  var BUY = [];
  function renderDevis() {
    pxUI();
    var cl = $("p-client").value, d = new Date(), co = "";
    var mn = $("p-moi-nom").value.trim(), mt = $("p-moi-tel").value.trim(), me = $("p-moi-mail").value.trim();
    var by = [mn, mt ? "Tél : " + mt : "", me ? "E-mail : " + me : ""].filter(Boolean).map(esc).join("<br>");
    if (niv("E") && (PRO.nom || PRO.logo)) {
      co = '<div class="co">' + (PRO.logo ? '<img src="' + esc(PRO.logo) + '" alt="">' : "") + "<div><b>" + esc(PRO.nom) + "</b>" +
        (PRO.adr ? "<br>" + esc(PRO.adr) : "") + (PRO.niu ? "<br>N° contribuable / RCCM : " + esc(PRO.niu) : "") + "</div></div>";
      by = esc(PRO.nom) + (PRO.adr ? "<br>" + esc(PRO.adr) : "") + (mn ? "<br>Responsable : " + esc(mn) : "") +
        (mt ? "<br>Tél : " + esc(mt) : "") + (me ? "<br>E-mail : " + esc(me) : "");
    }
    $("dv-head").innerHTML = (PLAN_REEL === "" ? '<div class="fait">Fait avec BatiCalc</div>' : "") + co + '<div class="dvt">DEVIS ESTIMATIF</div><table class="dv dvi"><tr><td>Client / chantier</td><td><b>' + esc(cl || "à préciser") +
      "</b></td></tr><tr><td>Date</td><td>" + d.toLocaleDateString("fr-FR") + "</td></tr>" + (niv("E") ? "<tr><td>Référence</td><td>BC-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "</td></tr>" : "") + (by ? "<tr><td>Établi par</td><td>" + by + "</td></tr>" : "") + "</table>";
    BUY = [];
    if (!entries.length) {
      $("dv-body").innerHTML = '<p class="aide">Aucun poste ajouté. Faites un calcul dans Fondation, Élévation, Dalle, Coffrage ou Enduit, puis appuyez sur « Ajouter au devis ».</p>';
      return;
    }
    var h = "", recap = [], tot = 0, k = 0, TH = '<tr><th>Désignation</th><th class="n">Quantité</th><th class="n">P.U.</th><th class="n">Montant</th></tr>';
    function GROUPS() {
      var out = [], STN = 0, q;
      try { STN = parseInt(localStorage.getItem("baticalc_struct_v1"), 10) || 0; } catch (er) { STN = 0; }
      if (!STN) {
        ORDD.forEach(function (r0) { (LEVELED.indexOf(r0) >= 0 ? LVL : [null]).forEach(function (nv) {
          out.push({ ttl: RUB[r0] + (nv ? " · " + nv : ""), idx: ordre(r0).filter(function (i) { return nv === null || (entries[i].niv || "RDC") === nv; }) });
        }); });
        return out;
      }
      var defs = [["Fondation", function (e) { return e.rub === "fond"; }]], used = {}, n = 0;
      for (q = 0; q < STN; q++) { (function (q) { var lv = LVL[q + 1]; defs.push([STN === 1 ? "Élévation" : q === 0 ? "Rez-de-chaussée" : "Niveau " + q, function (e) { return LEVELED.indexOf(e.rub) >= 0 && (e.niv || "RDC") === lv; }]); })(q); }
      defs.push(["Couverture (toiture)", function (e) { return e.rub === "charp"; }], ["Autres postes", function () { return true; }]);
      defs.forEach(function (g) {
        var idx = [];
        ORDD.forEach(function (r0) { ordre(r0).forEach(function (i) { if (!used[i] && g[1](entries[i])) { idx.push(i); used[i] = 1; } }); });
        if (idx.length) { n++; out.push({ ttl: n + ". " + g[0], idx: idx }); }
      });
      return out;
    }
    GROUPS().forEach(function (G) {
      var ttl = G.ttl, s = 0, rows = "";
      G.idx.forEach(function (i) {
        var e = entries[i];
        if (e.libre) {
          var mtl = e.qte * e.pu; s += mtl;
          rows += "<tr><td>" + esc(e.nom) + '</td><td class="n">' + esc(fmt(e.qte, e.qte % 1 ? 2 : 0) + (e.unite ? " " + e.unite : "")) + '</td><td class="n">' + fmt(Math.round(e.pu), 0) + '</td><td class="n">' + fmt(Math.round(mtl), 0) + "</td></tr>" +
            '<tr class="noprint"><td colspan="4" style="text-align:right"><button type="button" class="sup" data-del="' + i + '">Retirer cette ligne</button></td></tr>';
          return;
        }
        k++;
        var L = dlines(e), c = 0, info = (e.det || []).slice();
        L.forEach(function (x) { c += x[3]; });
        s += c;
        if (e.eau > 0) { info.push("Eau nécessaire : " + fmt(e.eau, 0) + " litres (non chiffrée)"); }
        rows += '<tr class="pt"><td colspan="3">' + k + ". " + esc(e.nom) + '</td><td class="n">' + fmt(Math.round(c), 0) + "</td></tr>" +
          '<tr><td colspan="4"><small>' + info.map(esc).join("<br>") + "</small></td></tr>";
        L.forEach(function (x) {
          rows += "<tr><td>" + esc(x[0]) + '</td><td class="n">' + esc(x[1]) + (x[4] ? "<br><small>" + esc(x[4]) + "</small>" : "") + '</td><td class="n">' + fmt(Math.round(x[2]), 0) + '</td><td class="n">' + fmt(Math.round(x[3]), 0) + "</td></tr>";
        });
        if (niv("E")) {
          rows += '<tr class="noprint"><td colspan="4">Main d\'œuvre de ce poste (FCFA) : <input type="text" inputmode="decimal" data-mo="' + i + '" value="' + (e.mo || "") + '" style="width:150px;display:inline-block"></td></tr>';
        }
        rows += '<tr class="noprint"><td colspan="4" style="text-align:right">' + (e.saisie ? '<button type="button" class="sup" data-edit="' + i + '">Modifier</button> ' : "") + '<button type="button" class="sup" data-del="' + i + '">Retirer ce poste</button></td></tr>';
      });
      if (!rows) { return; }
      h += "<h3>" + ttl + '</h3><div class="sc"><table class="dv">' + TH + rows +
        '<tr class="tot"><td colspan="3">TOTAL ' + ttl.toUpperCase() + '</td><td class="n">' + fmt(Math.round(s), 0) + "</td></tr></table></div>";
      recap.push([ttl, s]);
      tot += s;
    });
    var mo = n0("p-mo"), base = tot + mo, net = base, lab = "TOTAL ESTIMATIF";
    h += '<h3>Récapitulatif</h3><div class="sc"><table class="dv">';
    recap.forEach(function (x) { h += "<tr><td>" + x[0] + '</td><td class="n">' + money(x[1]) + "</td></tr>"; });
    if (mo > 0) { h += "<tr><td>Main d'œuvre générale</td><td class=\"n\">" + money(mo) + "</td></tr>"; }
    if (niv("E")) {
      var mg = base * pnum(PRO.marge) / 100, sub = base + mg, rm = sub * pnum(PRO.remise) / 100, ht = sub - rm, tv = ht * pnum(PRO.tva) / 100;
      h += '<tr class="tot"><td>Total des travaux</td><td class="n">' + money(base) + "</td></tr>";
      if (mg) { h += "<tr><td>Marge (" + pcs(PRO.marge) + ' %)</td><td class="n">+ ' + money(mg) + "</td></tr>"; }
      if (rm) { h += "<tr><td>Remise (" + pcs(PRO.remise) + ' %)</td><td class="n">- ' + money(rm) + "</td></tr>"; }
      net = ht;
      if (tv) {
        h += '<tr class="tot"><td>Total hors taxes</td><td class="n">' + money(ht) + "</td></tr><tr><td>TVA (" + pcs(PRO.tva) + ' %)</td><td class="n">' + money(tv) + "</td></tr>";
        net = ht + tv; lab = "TOTAL TTC";
      }
    }
    h += '<tr class="tg"><td>' + lab + '</td><td class="n">' + money(net) + "</td></tr></table></div>";

    var T = { c: {}, s: {}, g: {}, eau: 0, acier: 0, parp: {}, x: {} };
    entries.forEach(function (e) {
      T.acier += e.acier || 0; T.eau += e.eau;
      if (e.kg > 0) { var a1 = e.tc || "c325"; T.c[a1] = (T.c[a1] || 0) + e.kg; }
      sandParts(e).forEach(function (s2) { T.s[s2[0]] = (T.s[s2[0]] || 0) + s2[1]; });
      if (e.gravier > 0) { var a3 = e.tg || "g515"; T.g[a3] = (T.g[a3] || 0) + e.gravier; }
      Object.keys(e.parp).forEach(function (q) { T.parp[q] = (T.parp[q] || 0) + e.parp[q]; });
      (e.mat || []).forEach(function (m) { var z = T.x[m[0]] || (T.x[m[0]] = { q: 0, u: m[2], m: 0, lc: 12 }); z.q += m[1]; if (m[3]) { z.m += m[3]; z.lc = m[4] || 12; } });
    });
    h += '<h3>Liste des matériaux à acheter</h3><div class="sc"><table class="dv"><tr><th>Désignation</th><th class="n">Quantité</th></tr>';
    var brow = function (a, b) { BUY.push("- " + a + " : " + b); h += "<tr><td>" + esc(a) + '</td><td class="n">' + b + "</td></tr>"; };
    Object.keys(T.parp).forEach(function (q) { brow(Cap(plab(q)), fmt(T.parp[q], 0)); });
    Object.keys(T.c).forEach(function (q) { brow(matn(q) + " (sacs de 50 kg)", fmt(sacs(T.c[q]), 0) + " sacs"); });
    Object.keys(T.s).forEach(function (q) { brow(matn(q), fmt(T.s[q], 2) + " m³ (" + vx(T.s[q]) + ")"); });
    Object.keys(T.g).forEach(function (q) { brow(matn(q), fmt(T.g[q], 2) + " m³ (" + vx(T.g[q]) + ")"); });
    if (T.eau > 0) { brow("Eau (environ)", fmt(T.eau, 0) + " litres"); }
    if (T.acier > 0) { brow("Acier profilé IPE", fmt(T.acier, 0) + " kg"); }
    Object.keys(T.x).forEach(function (a) {
      var z = T.x[a];
      brow(a, z.u === "kg" ? fmt(z.q, 0) + " kg" + (/^pointes/i.test(a) ? " (≈ " + Math.ceil(z.q * 1.1 / 25 - 1e-9) + " carton(s) de pointes de 70, cartons de 25 kg, 10 % de marge comprise)" : "") + (z.m > 0 ? " (≈ " + Math.ceil(z.m / z.lc - 1e-9) + " barres de " + fmt(z.lc, 0) + " m)" : "") : z.u === "u" ? fmt(Math.ceil(z.q - 1e-9), 0) + " pièces" : z.u === "sacs" ? fmt(Math.ceil(z.q - 1e-9), 0) + " sacs" : fmt(z.q, 2) + " " + z.u + (z.u === "m³" ? " (" + vx(z.q) + ")" : ""));
    });
    $("dv-body").innerHTML = h + "</table></div>";
  }

  function go(tab) {
    var ps = document.querySelectorAll(".panel"), bs = document.querySelectorAll("#tabs button"), i;
    for (i = 0; i < ps.length; i++) { ps[i].classList.remove("on"); }
    for (i = 0; i < bs.length; i++) { bs[i].classList.toggle("on", bs[i].getAttribute("data-tab") === tab); }
    $(tab).classList.add("on");
    if (tab === "devis") { renderDevis(); }
    window.scrollTo(0, 0);
  }

  function fillPostes(r) {
    var o = "";
    plist(r).forEach(function (p, i) {
      o += '<option value="' + i + '">' + esc(p.nom + (p.t === "e" || p.t === "v" || p.t === "g" ? "" : p.u ? " (unique)" : " (plusieurs types possibles)")) + "</option>";
    });
    $("sel-" + r).innerHTML = o;
    if (r !== "enduit") { $("td-" + r).textContent = TYPES[r][$("typ-" + r).selectedIndex].d; }
    buildForm(r);
  }
  var AIDE = {
    fond: "1) Choisissez le type de fondation. 2) Calculez les éléments un par un, puis « Ajouter au devis ». Mesures en mètres.",
    elev: "1) Choisissez le type de structure. 2) Calculez les éléments un par un, puis « Ajouter au devis ». Mesures en mètres.",
    dalle: "1) Choisissez le type de dalle. 2) Calculez chaque élément (poutrelles, hourdis, béton, solives, tôle...), puis « Ajouter au devis ». Les armatures sont dans l'onglet Acier (partie Dalle). Mesures en mètres.",
    coff: "1) Choisissez ce que vous coffrez. 2) Calculez la surface, les étais, les madriers et les chevrons, puis « Ajouter au devis ». Pour la dalle, indiquez la hauteur sous dalle et l'espacement des étais.",
    escl: "1) Choisissez le matériau de l'escalier. 2) Choisissez la forme (droit, tournant, balancé, hélicoïdal), entrez la hauteur à franchir et la largeur, puis « Calculer ». Le site calcule le nombre de marches et vérifie le confort.",
    charp: "1) Choisissez le type de toiture. 2) Calculez la charpente, puis la couverture : entrez la longueur, la largeur, la pente et le débord. Le site calcule la surface de toit, le faîtage et les gouttières.",
    enduit: "Entrez la surface à crépir et l'épaisseur de l'enduit."
  };
  var html = "";
  ORD.forEach(function (r) {
    html += '<section class="panel' + (r === "fond" ? " on" : "") + '" id="' + r + '"><h2>' + RUB[r] + '</h2><p class="aide">' + AIDE[r] +
      '</p>' + (r === "enduit" ? "" : '<label for="typ-' + r + '">Type de ' + (r === "fond" ? "fondation" : r === "dalle" ? "dalle" : r === "coff" ? "coffrage" : r === "escl" ? "escalier" : r === "charp" ? "toiture" : "structure") + '</label><select id="typ-' + r + '"></select><p class="aide" id="td-' + r + '"></p>') +
      '<label for="sel-' + r + '">Élément à calculer</label><select id="sel-' + r + '"></select><div id="form-' + r + '"></div>' +
      '<button type="button" class="btn" id="go-' + r + '">Calculer</button><div class="res" id="res-' + r + '"></div>' +
      '<button type="button" class="btn bleu" id="add-' + r + '" disabled>Ajouter au devis</button>' +
      '<div class="promo">L\'acier (armatures), les revêtements et d\'autres options seront dans la <b>version Pro</b> (bientôt disponible, voir l\'onglet « Version Pro »).</div></section>';
  });
  $("devis").insertAdjacentHTML("beforebegin", html);

  var ph = "";
  PRIX.forEach(function (x) {
    ph += '<div><label for="' + x[0] + '">' + x[1] + '</label><input id="' + x[0] + '" type="text" inputmode="decimal" value="' + x[2] + '"></div>';
  });
  $("prix").innerHTML = ph;

  ORD.forEach(function (r) {
    if (r !== "enduit") {
      var tt = "";
      TYPES[r].forEach(function (x, i) { tt += '<option value="' + i + '">' + esc(x.nom) + "</option>"; });
      $("typ-" + r).innerHTML = tt;
      $("typ-" + r).addEventListener("change", function () { fillPostes(r); });
    }
    $("sel-" + r).addEventListener("change", function () { buildForm(r); });
    fillPostes(r);
    $("go-" + r).addEventListener("click", function () { calc(r); });
    $("add-" + r).addEventListener("click", function () {
      if (!pend[r]) { return; }
      pend[r].saisie = capture(r);
      var cc = cur(r), kel = cc ? (cc.ordv != null ? cc.ordv : ORDEL.indexOf(cc.k)) : -1;
      if (cc && (cc.ordv != null || kel >= 0)) { pend[r].ord = kel; }
      if (EDIT && EDIT.r === r && entries[EDIT.i] && entries[EDIT.i].rub === r) {
        pend[r].mo = entries[EDIT.i].mo || 0; pend[r].niv = entries[EDIT.i].niv; entries[EDIT.i] = pend[r]; EDIT = null; editBan(r, false);
        pend[r] = null; $("add-" + r).disabled = true; save(); renderDevis(); go("devis"); return;
      }
      pend[r].niv = NIVC;
      entries.push(pend[r]);
      pend[r] = null;
      $("add-" + r).disabled = true;
      $("res-" + r).innerHTML += "<p><b>Ajouté au devis.</b> Ouvrez « Mon devis » pour voir le total.</p>";
      save();
      renderDevis();
    });
  });

  var bs = document.querySelectorAll("#tabs button");
  for (var i = 0; i < bs.length; i++) {
    bs[i].addEventListener("click", function (ev) { go(ev.currentTarget.getAttribute("data-tab")); });
  }
  PRIX.map(function (x) { return x[0]; }).concat(["p-client", "p-moi-nom", "p-moi-tel", "p-moi-mail"]).forEach(function (id) {
    $(id).addEventListener("input", function () { renderDevis(); save(); });
  });
  $("dv-body").addEventListener("click", function (ev) {
    var d = ev.target.getAttribute ? ev.target.getAttribute("data-del") : null;
    if (d !== null && d !== undefined) { entries.splice(parseInt(d, 10), 1); save(); renderDevis(); }
  });
  $("dv-print").addEventListener("click", function () { renderDevis(); window.print(); });
  var vcT = null;
  $("dv-clear").addEventListener("click", function () {
    var bt = $("dv-clear");
    if (vcT) { window.clearTimeout(vcT); vcT = null; bt.textContent = "Vider le devis"; try { localStorage.removeItem("baticalc_struct_v1"); } catch (er) {} entries = []; save(); renderDevis(); return; }
    bt.textContent = "Appuyez encore pour vider tout le devis";
    vcT = window.setTimeout(function () { vcT = null; bt.textContent = "Vider le devis"; }, 4000);
  });
  var nn = document.querySelectorAll(".lg-nom"), mm = document.querySelectorAll(".lg-mail"), q;
  for (q = 0; q < nn.length; q++) { nn[q].textContent = EDITEUR; }
  for (q = 0; q < mm.length; q++) { mm[q].textContent = CONTACT; }
  var gl = document.querySelectorAll("[data-go]");
  for (q = 0; q < gl.length; q++) {
    gl[q].addEventListener("click", function (ev) { ev.preventDefault(); go(ev.currentTarget.getAttribute("data-go")); });
  }
  // ===== PRIX : alerte, enregistrement automatique, confirmation =====
  var PXKEY = "baticalc_prix_v1", PXS = { ok: {}, maj: 0 };
  try { var pr0 = JSON.parse(localStorage.getItem(PXKEY) || "null"); if (pr0 && pr0.ok) { PXS = pr0; } } catch (er) {}
  function pxSave() { try { localStorage.setItem(PXKEY, JSON.stringify(PXS)); } catch (er) {} }
  function pxNb() { return PRIX.filter(function (x) { return !PXS.ok[x[0]]; }).length; }
  function pxUI() {
    var n = pxNb();
    PRIX.forEach(function (x) { $(x[0]).className = PXS.ok[x[0]] ? "" : "ex"; });
    $("px-alerte").innerHTML = n ? '<div class="px-al"><b>⚠ Prix à régler.</b> ' + n + ' prix sont encore des prix d\'exemple. Entrez le prix exact de chaque matériau dans votre ville avant de présenter un devis.<button type="button" class="btn" id="px-go">Régler mes prix</button></div>' : "";
    $("px-etat").textContent = n ? n + " prix en orange sont encore des exemples : modifiez-les, ou appuyez sur « Je confirme mes prix » s'ils sont déjà exacts."
      : "✔ Vos prix sont réglés et enregistrés automatiquement" + (PXS.maj ? " (dernière modification : " + new Date(PXS.maj).toLocaleDateString("fr-FR") + ")" : "") + ". Si un prix augmente, corrigez simplement la case concernée.";
    $("px-ok").style.display = n ? "" : "none";
  }
  function pxInit() {
    var first = true;
    try { first = localStorage.getItem(PXKEY) === null; } catch (er) {}
    if (first) {
      PRIX.forEach(function (x) { if (String($(x[0]).value) !== String(x[2])) { PXS.ok[x[0]] = true; } });
      pxSave();
    }
  }
  PRIX.forEach(function (x) {
    $(x[0]).addEventListener("input", function () {
      if (String($(x[0]).value).trim() !== "") { PXS.ok[x[0]] = true; PXS.maj = Date.now(); } else { delete PXS.ok[x[0]]; }
      pxSave(); pxUI();
    });
  });
  $("px-ok").addEventListener("click", function () { PRIX.forEach(function (x) { PXS.ok[x[0]] = true; }); PXS.maj = Date.now(); pxSave(); pxUI(); });
  document.addEventListener("click", function (ev) { if (ev.target.id === "px-go") { $("px-det").open = true; try { $("px-det").scrollIntoView({ block: "start" }); } catch (er) {} } });
  // ===== MODIFIER UN POSTE =====
  var EDIT = null, ADDTXT = {};
  function capture(r) {
    var o = { r: r, typ: r !== "enduit" ? $("typ-" + r).value : null, k: cur(r) ? cur(r).k : null, v: [] }, els = $("form-" + r).querySelectorAll("input, select"), j;
    for (j = 0; j < els.length; j++) { if (els[j].id) { o.v.push([els[j].id, els[j].value]); } }
    return o;
  }
  function restore(o) {
    var r = o.r, ix = -1, pass;
    go(r);
    if (r !== "enduit") { $("typ-" + r).value = o.typ; fillPostes(r); }
    plist(r).forEach(function (p, j) { if (p.k === o.k) { ix = j; } });
    if (ix < 0) { return false; }
    $("sel-" + r).selectedIndex = ix; buildForm(r);
    for (pass = 0; pass < 4; pass++) {
      o.v.forEach(function (x) {
        var el = $(x[0]);
        if (el && el.value !== x[1]) { el.value = x[1]; el.dispatchEvent(new Event("change")); el.dispatchEvent(new Event("input")); }
      });
    }
    return true;
  }
  function editBan(r, on) {
    var b = $("edit-" + r);
    if (b) { b.parentNode.removeChild(b); }
    if (!ADDTXT[r]) { ADDTXT[r] = $("add-" + r).textContent; }
    if (!on) { $("add-" + r).textContent = ADDTXT[r]; return; }
    b = document.createElement("div"); b.id = "edit-" + r; b.className = "px-al noprint";
    b.innerHTML = '<b>✏️ Vous modifiez un poste du devis.</b> Corrigez les mesures, appuyez sur « Calculer », puis sur « Mettre à jour le devis ». <button type="button" class="btn rouge" data-edit-cancel="' + r + '">Annuler la modification</button>';
    $("form-" + r).parentNode.insertBefore(b, $("form-" + r));
    $("add-" + r).textContent = "Mettre à jour le devis";
  }
  function startEdit(i) {
    var e = entries[i];
    if (!e || !e.saisie) { return; }
    if (EDIT) { editBan(EDIT.r, false); EDIT = null; }
    if (!restore(e.saisie)) { window.alert("Ce poste ne peut pas être rouvert avec votre offre. Retirez-le, puis refaites le calcul."); return; }
    calc(e.saisie.r);
    EDIT = { r: e.saisie.r, i: i };
    editBan(e.saisie.r, true);
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target, ed = t.getAttribute ? t.getAttribute("data-edit") : null, ca = t.getAttribute ? t.getAttribute("data-edit-cancel") : null;
    if (ed !== null) { startEdit(parseInt(ed, 10)); }
    if (ca !== null) { EDIT = null; editBan(ca, false); }
  });
  // ===== LIGNE LIBRE =====
  $("lib-add").addEventListener("click", function () {
    var nom = $("lib-nom").value.trim(), q = n0("lib-q"), p = n0("lib-p"), m = $("lib-msg");
    if (!nom || !(q > 0) || !(p > 0)) { m.style.color = "#b42318"; m.textContent = "Écrivez la désignation, puis une quantité et un prix supérieurs à 0."; return; }
    entries.push({ rub: "libre", libre: true, nom: nom, qte: q, unite: $("lib-u").value.trim(), pu: p, parp: {}, kg: 0, sable: 0, gravier: 0, eau: 0, acier: 0, det: [], mat: [], mo: 0 });
    save(); renderDevis();
    $("lib-nom").value = ""; $("lib-p").value = ""; $("lib-q").value = "1"; $("lib-u").value = "";
    m.style.color = "#157f3b"; m.textContent = "✔ Ligne ajoutée au devis.";
  });
  // ================= MODE PRO (TEST GRATUIT) =================
  var PKEY = "baticalc_pro_v1";
  var PRO = { on: false, nom: "", adr: "", niu: "", logo: "", tva: "0", marge: "0", remise: "0", ch: {}, ps: {} };
  function psave() { try { localStorage.setItem(PKEY, JSON.stringify(PRO)); } catch (er) {} }
  function pload() {
    try {
      var raw = localStorage.getItem(PKEY);
      if (raw) { var d = JSON.parse(raw); Object.keys(d).forEach(function (k) { PRO[k] = d[k]; }); }
    } catch (er) {}
  }
  var MS = { "5": 0.154, "6": 0.222, "8": 0.395, "10": 0.617, "12": 0.888, "14": 1.208, "16": 1.578, "20": 2.466, "25": 3.853, "32": 6.313 };
  function mkg(v) { return MS[String(v).replace(/\D/g, "")]; }
  function dl(v) { return v.slice(0, 2) + " " + v.slice(2); }
  var DIA = [["HA6", "HA 6"], ["HA8", "HA 8"], ["HA10", "HA 10"], ["HA12", "HA 12"], ["HA14", "HA 14"], ["HA16", "HA 16"], ["HA20", "HA 20"], ["HA25", "HA 25"], ["HA32", "HA 32"],
    ["RL6", "Rond lisse 6"], ["RL8", "Rond lisse 8"], ["RL10", "Rond lisse 10"]];
  var MESH = [[5, 100], [5, 150], [5, 200], [6, 100], [6, 150], [6, 200], [8, 100], [8, 150], [8, 200], [10, 150], [10, 200]];
  var AR = {
    fond: [["Semelle isolée", "slab"], ["Semelle filante", "strip"], ["Longrine", "beam"], ["Chaînage bas", "beam"], ["Radier général", "slab"], ["Amorces de poteaux", "beam"],
      ["Chevêtre (semelle de liaison)", "beam"], ["Nervures du radier", "beam"], ["Puits", "cage"], ["Pieux", "cage"], ["Cadres seuls (longrine, chaînage)", "cadre"], ["Chapeaux et barres d'attente", "bars"], ["Treillis soudé (dallage, radier)", "mesh"]],
    elev: [["Poteau carré ou rectangulaire", "beam"], ["Poteau circulaire", "cage"], ["Poutre", "beam"], ["Linteau", "beam"], ["Chaînage haut", "beam"],
      ["Chaînage vertical (raidisseur)", "beam"], ["Console", "beam"], ["Cadres seuls (poteau, poutre, linteau)", "cadre"], ["Chapeaux et barres d'attente", "bars"], ["Treillis soudé", "mesh"]],
    dalle: [["Dalle pleine (nappes)", "slab"], ["Nervures et poutrelles coulées en place", "beam"], ["Poutre de rive, chaînage de dalle", "beam"], ["Escalier : paillasse (nappes)", "slab"],
      ["Acrotère (cadres et barres)", "beam"], ["Cadres seuls (poutre, nervure)", "cadre"], ["Chapeaux et barres d'attente", "bars"], ["Treillis soudé (dalle de compression, dallage)", "mesh"]]
  };
  var DD = {
    "Poteau carré ou rectangulaire": { b: 20, h: 20, nb: 4, d1: "HA12", es: 15 }, "Poutre": { b: 15, h: 30, nb: 6, d1: "HA12", es: 15 },
    "Longrine": { b: 20, h: 30, nb: 6, d1: "HA12", es: 15 }, "Linteau": { b: 15, h: 20, nb: 4, d1: "HA10", es: 15 },
    "Chaînage haut": { b: 15, h: 20, nb: 4, d1: "HA10", es: 20 }, "Chaînage bas": { b: 15, h: 20, nb: 4, d1: "HA10", es: 20 },
    "Radier général": { nap: 2, d1: "HA12", e1: 20, d2: "HA12", e2: 20 }, "Puits": { D: 80, nb: 8, d1: "HA12", es: 20 }, "Pieux": { D: 40, nb: 6, d1: "HA14", es: 15 },
    "Poteau circulaire": { D: 25, nb: 6, d1: "HA12", es: 15 },
    "Dalle pleine (nappes)": { nap: 2, d1: "HA10", e1: 15, d2: "HA10", e2: 15, h: 0.12, c: 2.5 }
  };
  function dd(nm, key, def) { var o = DD[nm]; return o && o[key] !== undefined ? o[key] : def; }
  function diaSel(r, id, label, cur) { return sel(r, id, label, DIA.map(function (x) { return [x[0], x[1] + " mm"]; }), cur); }

  function barGroups(r, nm, dnb, dd1) {
    return inp(r, "nb", "Barres 1 : nombre", dd(nm, "nb", dnb)) + diaSel(r, "d1", "Barres 1 : diamètre", dd(nm, "d1", dd1)) +
      inp(r, "nb2", "Barres 2 (facultatif) : nombre", "") + diaSel(r, "dg2", "Barres 2 : diamètre", "HA10") +
      inp(r, "nb3", "Barres 3 (facultatif) : nombre", "") + diaSel(r, "dg3", "Barres 3 : diamètre", "HA8");
  }
  function compo(g) { return g.map(function (x) { return fmt(x[0], 0) + " " + dl(x[1]); }).join(" + "); }
  function buildAr() {
    var part = $("ar-part").value, el = AR[part][+$("ar-el").value], k = el[1], nm = el[0], h = "", r = "ar";
    if (k === "beam") {
      h += inp(r, "n", "Nombre d'éléments de ce type", "") + inp(r, "L", "Longueur ou hauteur d'un élément (m)", "") +
        inp(r, "b", "Largeur b de la section (cm)", dd(nm, "b", 20)) + inp(r, "h", "Hauteur h de la section (cm)", dd(nm, "h", 20)) +
        inp(r, "c", "Enrobage (cm)", 3) + barGroups(r, nm, 4, "HA12") + diaSel(r, "d2", "Diamètre des cadres", "RL6") +
        inp(r, "es", "Espacement des cadres (cm)", dd(nm, "es", 15));
    } else if (k === "slab") {
      h += inp(r, "n", "Nombre d'éléments de ce type", "") + inp(r, "L", "Longueur (m)", "") + inp(r, "l", "Largeur (m)", "") +
        inp(r, "h", "Hauteur ou épaisseur (m)", dd(nm, "h", 0.3)) + inp(r, "c", "Enrobage (cm)", dd(nm, "c", 5)) +
        diaSel(r, "d1", "Barres dans le sens de la longueur", dd(nm, "d1", "HA10")) + inp(r, "e1", "Espacement de ces barres (cm)", dd(nm, "e1", 15)) +
        diaSel(r, "d2", "Barres dans le sens de la largeur", dd(nm, "d2", "HA10")) + inp(r, "e2", "Espacement de ces barres (cm)", dd(nm, "e2", 15)) +
        sel(r, "nap", "Nombre de nappes", [["1", "1 nappe (en bas)"], ["2", "2 nappes (bas et haut)"]], String(dd(nm, "nap", 1)));
    } else if (k === "strip") {
      h += inp(r, "L", "Longueur totale (m)", "") + inp(r, "l", "Largeur de la semelle (m)", "") + inp(r, "h", "Hauteur de la semelle (m)", 0.3) +
        inp(r, "c", "Enrobage (cm)", 5) + barGroups(r, nm, 4, "HA10") +
        diaSel(r, "d2", "Diamètre des barres transversales", "HA10") + inp(r, "es", "Espacement des barres transversales (cm)", 20);
    } else if (k === "cadre") {
      h += sel(r, "forme", "Forme du cadre", [["rect", "Cadre rectangulaire ou carré"], ["circ", "Cadre circulaire (cerce)"], ["tri", "Cadre triangulaire"], ["ep", "Épingle"]], "rect") +
        inp(r, "n", "Nombre d'éléments (poteaux, poutres, linteaux...)", "") + inp(r, "L", "Longueur ou hauteur d'un élément (m)", "") +
        inp(r, "b", "Largeur b de la section (cm)", 20) + inp(r, "h", "Hauteur h de la section (cm)", 20) + inp(r, "D", "Diamètre D (cm), pour un cadre circulaire seulement", 25) +
        inp(r, "c", "Enrobage (cm)", 3) + diaSel(r, "d2", "Diamètre du fer des cadres", "RL6") + inp(r, "es", "Espacement des cadres (cm)", 15) +
        inp(r, "nep", "Nombre d'épingles par position (épingles seulement)", 1);
    } else if (k === "bars") {
      h += inp(r, "n", "Nombre de barres", "") + inp(r, "L", "Longueur d'une barre (m)", "") + diaSel(r, "d1", "Diamètre des barres", "HA12");
    } else if (k === "cage") {
      h += inp(r, "n", "Nombre d'éléments de ce type", "") + inp(r, "L", "Profondeur ou hauteur (m)", "") + inp(r, "D", "Diamètre (cm)", dd(nm, "D", 40)) +
        inp(r, "c", "Enrobage (cm)", 4) + barGroups(r, nm, 6, "HA12") +
        diaSel(r, "d2", "Diamètre des cerces ou spirales", "RL6") + inp(r, "es", "Espacement des cerces (cm)", dd(nm, "es", 20));
    } else {
      h += inp(r, "S", "Surface à armer (m²)", "") +
        sel(r, "mesh", "Treillis soudé (maille, diamètre du fil)", MESH.map(function (x, i) { return [i, "Maille " + x[1] + " x " + x[1] + " mm, fil " + x[0] + " mm"]; }), 4) +
        sel(r, "nap", "Nombre de nappes", [["1", "1 nappe"], ["2", "2 nappes"]], "1");
    }
    if (k !== "mesh") { h += inp(r, "fil", "Fil d'attache (% du poids d'acier)", 1); }
    if (k !== "mesh") { h += inp(r, "lc", "Longueur des barres du commerce (m)", 12); }
    h += inp(r, "rec", "Recouvrements et pertes (%)", 10);
    $("form-acier").innerHTML = h;
    $("res-acier").className = "res";
    $("add-acier").disabled = true;
    pend.acier = null;
  }

  function calcAr() {
    var part = $("ar-part").value, el = AR[part][+$("ar-el").value], k = el[1], M = {}, info = [], rec = 1 + n0("ar-rec") / 100;
    var pa = n0("p-arm"), pf = n0("p-fil"), tot = 0, nom = el[0], n, L, l, b, h, c, cm, nb, es, d1, d2, e1, e2, nap, hk;
    var add = function (v, kg) { var key = "Acier " + dl(v); M[key] = (M[key] || 0) + kg; };
    var LEN = {}, lc = ($("ar-lc") ? n0("ar-lc") : 12) || 12;
    var addm = function (v, m) { var key = "Acier " + dl(v); LEN[key] = (LEN[key] || 0) + m; add(v, m * mkg(v)); };
    var G = function () { var g = [[nb, d1]]; if ($("ar-nb2")) { g.push([n0("ar-nb2"), $("ar-dg2").value], [n0("ar-nb3"), $("ar-dg3").value]); } return g.filter(function (x) { return x[0] > 0; }); };
    var bad1 = function () { return bad("acier", "Remplissez toutes les cases avec des nombres supérieurs à 0 (l'enrobage doit rester petit par rapport à la section)."); };
    if (k === "beam") {
      n = num("ar-n"); L = num("ar-L"); b = num("ar-b"); h = num("ar-h"); c = n0("ar-c"); nb = num("ar-nb"); es = num("ar-es"); d1 = $("ar-d1").value; d2 = $("ar-d2").value;
      if (!(n > 0 && L > 0 && b > 2 * c && h > 2 * c && nb > 0 && es > 0)) { return bad1(); }
      var nc = Math.ceil(L * 100 / es) + 1, pc = 2 * ((b - 2 * c) + (h - 2 * c)) / 100 + 0.2;
      G().forEach(function (g) { addm(g[1], n * g[0] * L * rec); }); addm(d2, n * nc * pc);
      nom += " " + fmt(b, 0) + " x " + fmt(h, 0) + " cm (" + fmt(n, 0) + " élément" + (n > 1 ? "s" : "") + " de " + fmt(L, 2) + " m)";
      info.push("Barres longitudinales : " + compo(G()) + " par élément");
      info.push("Cadres : " + nc + " cadres " + dl(d2) + " par élément, espacés de " + fmt(es, 0) + " cm (" + fmt(pc, 2) + " m chacun)");
    } else if (k === "slab") {
      n = num("ar-n"); L = num("ar-L"); l = num("ar-l"); h = num("ar-h"); c = n0("ar-c"); cm = c / 100; e1 = num("ar-e1"); e2 = num("ar-e2");
      d1 = $("ar-d1").value; d2 = $("ar-d2").value; nap = parseInt($("ar-nap").value, 10) || 1;
      if (!(n > 0 && L > 2 * cm && l > 2 * cm && h > 0 && e1 > 0 && e2 > 0)) { return bad1(); }
      hk = 2 * Math.max(h - 2 * cm, 0);
      var nL = Math.floor((l - 2 * cm) / (e1 / 100)) + 1, lenL = (L - 2 * cm) + hk, nl = Math.floor((L - 2 * cm) / (e2 / 100)) + 1, lenl = (l - 2 * cm) + hk;
      addm(d1, n * nap * nL * lenL * rec); addm(d2, n * nap * nl * lenl * rec);
      nom += " " + fmt(L, 2) + " x " + fmt(l, 2) + " m (" + fmt(n, 0) + " élément" + (n > 1 ? "s" : "") + ")";
      info.push("Sens de la longueur : " + nL + " barres " + dl(d1) + " de " + fmt(lenL, 2) + " m, espacées de " + fmt(e1, 0) + " cm");
      info.push("Sens de la largeur : " + nl + " barres " + dl(d2) + " de " + fmt(lenl, 2) + " m, espacées de " + fmt(e2, 0) + " cm");
      info.push(nap + " nappe" + (nap > 1 ? "s" : "") + " par élément");
    } else if (k === "strip") {
      L = num("ar-L"); l = num("ar-l"); h = num("ar-h"); c = n0("ar-c"); cm = c / 100; nb = num("ar-nb"); es = num("ar-es"); d1 = $("ar-d1").value; d2 = $("ar-d2").value;
      if (!(L > 0 && l > 2 * cm && h > 0 && nb > 0 && es > 0)) { return bad1(); }
      var nt = Math.ceil(L * 100 / es) + 1, lt = (l - 2 * cm) + 2 * Math.max(h - 2 * cm, 0);
      G().forEach(function (g) { addm(g[1], g[0] * L * rec); }); addm(d2, nt * lt * rec);
      nom += " " + fmt(L, 2) + " m x " + fmt(l, 2) + " m";
      info.push("Barres longitudinales : " + compo(G()) + " sur " + fmt(L, 2) + " m");
      info.push("Barres transversales : " + nt + " " + dl(d2) + " de " + fmt(lt, 2) + " m, espacées de " + fmt(es, 0) + " cm");
    } else if (k === "cadre") {
      n = num("ar-n"); L = num("ar-L"); b = num("ar-b"); h = num("ar-h"); c = n0("ar-c"); es = num("ar-es"); d2 = $("ar-d2").value;
      var fm = $("ar-forme").value, Dc = num("ar-D"), nep = n0("ar-nep"), pc2, fnom, bw = b - 2 * c, hw = h - 2 * c;
      if (!(n > 0 && L > 0 && es > 0)) { return bad1(); }
      if (fm === "circ") { if (!(Dc > 2 * c)) { return bad1(); } pc2 = Math.PI * (Dc - 2 * c) / 100 + 0.2; fnom = "cadres circulaires de diamètre " + fmt(Dc, 0) + " cm"; }
      else if (fm === "tri") { if (!(bw > 0 && hw > 0)) { return bad1(); } pc2 = (bw + 2 * Math.sqrt(bw * bw / 4 + hw * hw)) / 100 + 0.2; fnom = "cadres triangulaires " + fmt(b, 0) + " x " + fmt(h, 0) + " cm"; }
      else if (fm === "ep") { if (!(bw > 0 && nep > 0)) { return bad1(); } pc2 = bw / 100 + 0.2; fnom = "épingles pour largeur " + fmt(b, 0) + " cm"; }
      else { if (!(bw > 0 && hw > 0)) { return bad1(); } pc2 = 2 * (bw + hw) / 100 + 0.2; fnom = "cadres " + fmt(b, 0) + " x " + fmt(h, 0) + " cm"; }
      var nc2 = Math.ceil(L * 100 / es) + 1, per = fm === "ep" ? nep : 1;
      addm(d2, n * nc2 * per * pc2 * rec);
      nom += " : " + fnom + " (" + fmt(n, 0) + " élément" + (n > 1 ? "s" : "") + " de " + fmt(L, 2) + " m)";
      info.push(nc2 * per + " " + (fm === "ep" ? "épingles" : "cadres") + " " + dl(d2) + " par élément, espacés de " + fmt(es, 0) + " cm (" + fmt(pc2, 2) + " m chacun, crochets compris)");
    } else if (k === "bars") {
      n = num("ar-n"); L = num("ar-L"); d1 = $("ar-d1").value;
      if (!(n > 0 && L > 0)) { return bad1(); }
      addm(d1, n * L * rec);
      nom += " : " + fmt(n, 0) + " barres " + dl(d1) + " de " + fmt(L, 2) + " m";
    } else if (k === "cage") {
      n = num("ar-n"); L = num("ar-L"); var D = num("ar-D"); c = n0("ar-c"); nb = num("ar-nb"); es = num("ar-es"); d1 = $("ar-d1").value; d2 = $("ar-d2").value;
      if (!(n > 0 && L > 0 && D > 2 * c && nb > 0 && es > 0)) { return bad1(); }
      var ncer = Math.ceil(L * 100 / es) + 1, lce = Math.PI * (D - 2 * c) / 100 + 0.2;
      G().forEach(function (g) { addm(g[1], n * g[0] * L * rec); }); addm(d2, n * ncer * lce * rec);
      nom += " diamètre " + fmt(D, 0) + " cm (" + fmt(n, 0) + " élément" + (n > 1 ? "s" : "") + " de " + fmt(L, 2) + " m)";
      info.push("Barres verticales : " + compo(G()) + " par élément");
      info.push("Cerces : " + ncer + " cerces " + dl(d2) + " par élément, espacées de " + fmt(es, 0) + " cm (" + fmt(lce, 2) + " m chacune)");
    } else {
      var S = num("ar-S"), ms = MESH[parseInt($("ar-mesh").value, 10) || 0];
      nap = parseInt($("ar-nap").value, 10) || 1;
      if (!(S > 0)) { return bad1(); }
      var key = "Treillis soudé fil " + ms[0] + " mm, maille " + ms[1] + " x " + ms[1] + " mm";
      M[key] = S * nap * rec * 2 * (1000 / ms[1]) * MS[String(ms[0])];
      nom += " " + fmt(S, 2) + " m²";
      info.push(nap + " nappe" + (nap > 1 ? "s" : "") + ", poids du treillis : " + fmt(2 * (1000 / ms[1]) * MS[String(ms[0])], 2) + " kg/m² par nappe");
    }
    var lines = [], mat = [];
    Object.keys(M).forEach(function (key) {
      tot += M[key];
      var nbar = LEN[key] ? Math.ceil(LEN[key] / lc - 1e-9) : 0;
      lines.push([key, fmt(M[key], 0) + " kg", pa, M[key] * pa, nbar ? "≈ " + nbar + " barre" + (nbar > 1 ? "s" : "") + " de " + fmt(lc, 0) + " m à commander" : ""]);
      mat.push([key, M[key], "kg", LEN[key] || 0, lc]);
    });
    if (k !== "mesh") {
      var fk = tot * n0("ar-fil") / 100;
      if (fk > 0) { lines.push(["Fil d'attache (fil recuit)", fmt(fk, 1) + " kg", pf, fk * pf]); mat.push(["Fil d'attache (fil recuit)", fk, "kg"]); }
    }
    info.push("Poids total d'acier : " + fmt(tot, 0) + " kg (recouvrements et pertes compris)");
    out("acier", { rub: part, nom: "Acier d'armature : " + nom, det: info, parp: {}, kg: 0, sable: 0, gravier: 0, eau: 0, lines: lines, mat: mat });
  }

  // ----- Revêtements -----
  var FMT = [["Autre (saisir les mesures)", 0, 0], ["10 x 10", 10, 10], ["15 x 15", 15, 15], ["20 x 20", 20, 20], ["25 x 25", 25, 25], ["30 x 30", 30, 30], ["33 x 33", 33, 33],
    ["40 x 40", 40, 40], ["45 x 45", 45, 45], ["50 x 50", 50, 50], ["60 x 60", 60, 60], ["80 x 80", 80, 80], ["15 x 25", 15, 25], ["10 x 30", 10, 30],
    ["20 x 25", 20, 25], ["25 x 40", 25, 40], ["20 x 60", 20, 60], ["30 x 60", 30, 60], ["60 x 120", 60, 120], ["20 x 120", 20, 120]];
  var REVS = [
    { nom: "Carrelage de sol", k: "tile", fm: "60 x 60", per: 10, pm2: 7000, po: "m" },
    { nom: "Carrelage mural et faïence", k: "tile", fm: "25 x 40", per: 10, pm2: 6000, po: "c" },
    { nom: "Marbre (dalles)", k: "tile", fm: "60 x 60", per: 12, pm2: 25000, po: "m" },
    { nom: "Granito (terrazzo)", k: "tile", fm: "40 x 40", per: 8, pm2: 9000, po: "m" },
    { nom: "Parement en pierre ou briquette", k: "tile", fm: "Autre (saisir les mesures)", per: 12, pm2: 8000, po: "c", L: 22, l: 6.5 },
    { nom: "Parquet ou stratifié", k: "area", per: 7, pm2: 12000 },
    { nom: "Faux plafond (plâtre ou PVC)", k: "area", per: 5, pm2: 5000 },
    { nom: "Peinture", k: "paint" },
    { nom: "Enduit de finition (monocouche, tyrolien, projeté)", k: "mono" },
    { nom: "Chape lissée ou béton ciré", k: "chape" }
  ];
  function buildRev() {
    var v = REVS[$("rv-el").selectedIndex], r = "rv", h = "", fx, f;
    if (v.k === "tile") {
      fx = Math.max(0, FMT.findIndex(function (x) { return x[0] === v.fm; }));
      f = FMT[fx];
      h += inp(r, "S", "Surface à revêtir (m²)", "") + sel(r, "fm", "Format courant", FMT.map(function (x, i) { return [i, x[0]]; }), fx) +
        inp(r, "L", "Longueur d'une pièce (cm)", f[1] || v.L || "") + inp(r, "l", "Largeur d'une pièce (cm)", f[2] || v.l || "") +
        inp(r, "per", "Casse et perte (%)", v.per) + inp(r, "pm2", "Prix du m² (FCFA)", v.pm2) +
        sel(r, "po", "Mode de pose", [["m", "Mortier sable-ciment (300 kg/m³)"], ["c", "Colle"]], v.po) +
        inp(r, "ep", "Épaisseur du mortier de pose (cm)", 3) + inp(r, "co", "Colle (kg par m²)", 5) + inp(r, "jo", "Joint (kg par m²)", 0.5) +
        inp(r, "pl", "Plinthes (mètres linéaires)", 0) + inp(r, "ppl", "Prix d'un mètre de plinthe (FCFA)", 1500);
    } else if (v.k === "area") {
      h += inp(r, "S", "Surface (m²)", "") + inp(r, "per", "Perte (%)", v.per) + inp(r, "pm2", "Prix du m² (FCFA)", v.pm2) +
        inp(r, "pl", "Plinthes ou corniches (mètres linéaires)", 0) + inp(r, "ppl", "Prix d'un mètre (FCFA)", 1500);
    } else if (v.k === "paint") {
      h += inp(r, "S", "Surface à peindre (m²)", "") + inp(r, "cs", "Nombre de couches", 2) + inp(r, "re", "Rendement de la peinture (m² par litre et par couche)", 8) +
        sel(r, "sc", "Sous-couche (impression)", [["n", "Sans"], ["o", "Avec"]], "o") + inp(r, "rs", "Rendement de la sous-couche (m² par litre)", 10) +
        inp(r, "pl", "Prix du litre de peinture (FCFA)", 3500) + inp(r, "ps", "Prix du litre de sous-couche (FCFA)", 2500);
    } else if (v.k === "mono") {
      h += inp(r, "S", "Surface à enduire (m²)", "") +
        sel(r, "ty", "Type d'enduit", [["15", "Monocouche (15 kg/m²)"], ["6", "Tyrolien (6 kg/m²)"], ["8", "Crépi projeté (8 kg/m²)"], ["4", "Enduit de lissage (4 kg/m²)"]], "15") +
        inp(r, "co", "Consommation (kg par m²)", 15) + inp(r, "per", "Perte (%)", 5) + inp(r, "pm2", "Prix d'un sac de 25 kg (FCFA)", 6000);
    } else {
      h += inp(r, "S", "Surface (m²)", "") + inp(r, "ep", "Épaisseur (cm)", 4) + dosSel(r, "Dosage du mortier", 350) + inp(r, "per", "Perte (%)", 5);
    }
    $("form-rev").innerHTML = h;
    $("res-rev").className = "res";
    $("add-rev").disabled = true;
    pend.rev = null;
    if ($("rv-fm")) {
      $("rv-fm").addEventListener("change", function () {
        var x = FMT[parseInt($("rv-fm").value, 10) || 0];
        if (x[1]) { $("rv-L").value = String(x[1]); $("rv-l").value = String(x[2]); }
      });
    }
    if (v.k === "mono") { $("rv-ty").addEventListener("change", function () { $("rv-co").value = $("rv-ty").value; }); }
  }

  function calcRev() {
    var v = REVS[$("rv-el").selectedIndex], S = num("rv-S"), lines = [], mat = [], info = [], e, m2, pm, per;
    if (!(S > 0)) { return bad("rev", "Entrez la surface (nombre supérieur à 0)."); }
    e = { rub: "fin", nom: v.nom + " (" + fmt(S, 2) + " m²)", det: info, parp: {}, kg: 0, sable: 0, gravier: 0, eau: 0, lines: lines, mat: mat, tc: "c325", ts: "sm" };
    if (v.k === "tile") {
      var Lc = num("rv-L"), lc = num("rv-l");
      per = n0("rv-per"); pm = n0("rv-pm2"); m2 = S * (1 + per / 100);
      if (!(Lc > 0 && lc > 0)) { return bad("rev", "Entrez la longueur et la largeur d'une pièce (en cm)."); }
      var nm = v.nom + " " + fmt(Lc, 1) + " x " + fmt(lc, 1) + " cm", pcs = Math.ceil(m2 / (Lc * lc / 10000));
      e.nom = nm + " (" + fmt(S, 2) + " m²)";
      lines.push([nm, fmt(m2, 2) + " m²", pm, m2 * pm]); mat.push([nm, m2, "m²"]);
      info.push("Surface " + fmt(S, 2) + " m² + " + fmt(per, 0) + " % de perte = " + fmt(m2, 2) + " m², soit environ " + fmt(pcs, 0) + " pièces");
      if ($("rv-po").value === "m") {
        var ep = n0("rv-ep"), vol = S * ep / 100;
        e.kg = vol * 300; e.sable = vol; e.eau = vol * 200;
        info.push("Pose au mortier de " + fmt(ep, 1) + " cm (300 kg de ciment par m³)");
      } else {
        var kc = S * n0("rv-co"), pc = n0("p-colle");
        lines.push(["Colle (sac de 25 kg)", fmt(kc / 25, 1) + " sacs", pc, kc / 25 * pc]); mat.push(["Colle carrelage (sac de 25 kg)", kc / 25, "sacs"]);
        info.push("Pose à la colle : " + fmt(n0("rv-co"), 1) + " kg par m²");
      }
      var kj = S * n0("rv-jo"), pj = n0("p-joint");
      if (kj > 0) { lines.push(["Joint (sac de 5 kg)", fmt(kj / 5, 1) + " sacs", pj, kj / 5 * pj]); mat.push(["Joint carrelage (sac de 5 kg)", kj / 5, "sacs"]); }
    } else if (v.k === "area") {
      per = n0("rv-per"); pm = n0("rv-pm2"); m2 = S * (1 + per / 100);
      lines.push([v.nom, fmt(m2, 2) + " m²", pm, m2 * pm]); mat.push([v.nom, m2, "m²"]);
      info.push("Surface " + fmt(S, 2) + " m² + " + fmt(per, 0) + " % de perte = " + fmt(m2, 2) + " m²");
    } else if (v.k === "paint") {
      var cs = n0("rv-cs"), re = num("rv-re"), rs = num("rv-rs");
      if (!(cs > 0 && re > 0)) { return bad("rev", "Entrez le nombre de couches et le rendement (nombres supérieurs à 0)."); }
      var lp = S * cs / re;
      lines.push(["Peinture", fmt(lp, 1) + " L", n0("rv-pl"), lp * n0("rv-pl")]); mat.push(["Peinture", lp, "litres"]);
      info.push(fmt(cs, 0) + " couche" + (cs > 1 ? "s" : "") + " à " + fmt(re, 1) + " m² par litre");
      if ($("rv-sc").value === "o" && rs > 0) {
        var ls = S / rs;
        lines.push(["Sous-couche", fmt(ls, 1) + " L", n0("rv-ps"), ls * n0("rv-ps")]); mat.push(["Sous-couche", ls, "litres"]);
      }
    } else if (v.k === "mono") {
      var kg = S * n0("rv-co") * (1 + n0("rv-per") / 100), sk = kg / 25;
      lines.push(["Enduit de finition (sac de 25 kg)", fmt(sk, 1) + " sacs", n0("rv-pm2"), sk * n0("rv-pm2")]); mat.push(["Enduit de finition (sac de 25 kg)", sk, "sacs"]);
      info.push(fmt(kg, 0) + " kg d'enduit (" + fmt(n0("rv-co"), 1) + " kg par m², perte comprise)");
    } else {
      var epc = num("rv-ep");
      if (!(epc > 0)) { return bad("rev", "Entrez l'épaisseur (nombre supérieur à 0)."); }
      var vc = S * epc / 100 * (1 + n0("rv-per") / 100), dc = parseFloat($("rv-dos").value);
      e.kg = vc * dc; e.sable = vc; e.eau = vc * 200;
      info.push("Volume de mortier : " + fmt(vc, 2) + " m³ à " + dc + " kg/m³");
    }
    if (v.k === "tile" || v.k === "area") {
      var pl = n0("rv-pl"), ppl = n0("rv-ppl");
      if (pl > 0) { lines.push(["Plinthes ou corniches", fmt(pl, 1) + " m", ppl, pl * ppl]); mat.push(["Plinthes ou corniches", pl, "m"]); }
    }
    out("rev", e);
  }

  // ----- Panneaux Pro -----
  function proPanel(id, titre, aide, ctl) {
    return '<section class="panel" id="' + id + '"><h2>' + titre + '</h2><p class="aide">' + aide + "</p>" + ctl +
      '<div id="form-' + id + '"></div><button type="button" class="btn" id="go-' + id + '">Calculer</button><div class="res" id="res-' + id + '"></div>' +
      '<button type="button" class="btn bleu" id="add-' + id + '" disabled>Ajouter au devis</button></section>';
  }
  $("devis").insertAdjacentHTML("beforebegin",
    proPanel("acier", "Acier d'armature", "Choisissez la partie de l'ouvrage, l'élément, puis les barres. Pour plusieurs sections différentes, ajoutez-les une par une au devis.",
      '<label for="ar-part">Partie de l\'ouvrage</label><select id="ar-part"><option value="fond">Fondation</option><option value="elev">Élévation</option><option value="dalle">Dalle</option></select>' +
      '<label for="ar-el">Élément</label><select id="ar-el"></select>') +
    proPanel("rev", "Revêtements et finitions", "Choisissez le revêtement, entrez la surface, puis les détails.",
      '<label for="rv-el">Revêtement</label><select id="rv-el"></select>'));
  function fillAr() {
    var o = "";
    AR[$("ar-part").value].forEach(function (x, i) { if (arOk($("ar-part").value, x[0])) { o += '<option value="' + i + '">' + esc(x[0]) + "</option>"; } });
    $("ar-el").innerHTML = o;
    buildAr();
  }
  var ro = "";
  REVS.forEach(function (x, i) { ro += '<option value="' + i + '">' + esc(x.nom) + "</option>"; });
  $("rv-el").innerHTML = ro;
  $("ar-part").addEventListener("change", fillAr);
  $("ar-el").addEventListener("change", buildAr);
  $("rv-el").addEventListener("change", buildRev);
  fillAr();
  buildRev();
  $("go-acier").addEventListener("click", calcAr);
  $("go-rev").addEventListener("click", calcRev);
  ["acier", "rev"].forEach(function (r) {
    $("add-" + r).addEventListener("click", function () {
      if (!pend[r]) { return; }
      pend[r].niv = NIVC;
      entries.push(pend[r]);
      pend[r] = null;
      $("add-" + r).disabled = true;
      $("res-" + r).innerHTML += "<p><b>Ajouté au devis.</b> Ouvrez « Mon devis » pour voir le total.</p>";
      save();
      renderDevis();
    });
  });

  // ----- Réglages Pro, chantiers, prix, exports -----
  function proUI() {
    document.body.className = (PRO.on ? "modepro" : "") + (niv("E") ? " modeent" : "") + (niv("PE") ? " modeproj" : "");
    $("pro-tg").textContent = PRO.on ? "Désactiver le mode Pro" : "Activer le mode Pro";
    $("pro-set").style.display = PRO.on ? "block" : "none";
    $("pr-logoimg").innerHTML = PRO.logo ? '<img src="' + esc(PRO.logo) + '" alt="logo" style="max-height:60px;margin-top:8px">' : "";
  }
  function listes() {
    var h = "", k;
    Object.keys(PRO.ch).forEach(function (n) {
      h += '<div class="chr"><b>' + esc(n) + '</b><span><button type="button" data-cho="' + esc(n) + '">Ouvrir</button> <button type="button" data-chd="' + esc(n) + '">Supprimer</button></span></div>';
    });
    $("ch-list").innerHTML = h || '<p class="aide">Aucun chantier enregistré.</p>';
    h = "";
    Object.keys(PRO.ps).forEach(function (n) {
      h += '<div class="chr"><b>' + esc(n) + '</b><span><button type="button" data-psa="' + esc(n) + '">Appliquer</button> <button type="button" data-psd="' + esc(n) + '">Supprimer</button></span></div>';
    });
    $("ps-list").innerHTML = h || '<p class="aide">Aucune liste de prix enregistrée.</p>';
  }
  ["nom", "adr", "niu", "tva", "marge", "remise"].forEach(function (k) {
    $("pr-" + k).value = PRO[k];
    $("pr-" + k).addEventListener("input", function () { PRO[k] = $("pr-" + k).value; psave(); renderDevis(); });
  });
  $("pro-tg").addEventListener("click", function () {
    PRO.on = !PRO.on;
    psave(); proUI(); renderDevis();
    ORD.forEach(function (r) { buildForm(r); });
    if (!PRO.on && ($("acier").className.indexOf("on") >= 0 || $("rev").className.indexOf("on") >= 0)) { go("pro"); }
  });
  $("pr-logo").addEventListener("change", function (ev) {
    var f = ev.target.files && ev.target.files[0];
    if (!f) { return; }
    if (f.size > 300000) { window.alert("Image trop lourde (300 Ko maximum)."); return; }
    var rd2 = new FileReader();
    rd2.onload = function () { PRO.logo = rd2.result; psave(); proUI(); renderDevis(); };
    rd2.readAsDataURL(f);
  });
  $("pr-logo-del").addEventListener("click", function () { PRO.logo = ""; psave(); proUI(); renderDevis(); });
  $("ch-save").addEventListener("click", function () {
    var n = $("p-client").value.trim() || "Chantier sans nom", lim = niv("E") ? 999 : (niv("T") ? 5 : 1);
    if (!PRO.ch[n] && Object.keys(PRO.ch).length >= lim) { window.alert("Votre offre permet " + lim + " chantier" + (lim > 1 ? "s" : "") + " enregistré" + (lim > 1 ? "s" : "") + ". Supprimez un chantier enregistré pour en ajouter un autre."); return; }
    PRO.ch[n] = { entries: JSON.parse(JSON.stringify(entries)), mo: $("p-mo").value };
    psave(); listes();
  });
  $("ch-list").addEventListener("click", function (ev) {
    var o = ev.target.getAttribute("data-cho"), d = ev.target.getAttribute("data-chd");
    if (o && PRO.ch[o]) {
      entries = JSON.parse(JSON.stringify(PRO.ch[o].entries));
      $("p-client").value = o; $("p-mo").value = PRO.ch[o].mo || "0";
      save(); renderDevis(); go("devis");
    } else if (d && window.confirm("Supprimer ce chantier enregistré ?")) { delete PRO.ch[d]; psave(); listes(); }
  });
  $("ps-save").addEventListener("click", function () {
    var n = $("ps-nom").value.trim() || "Mes prix", p = {};
    PRIX.forEach(function (x) { p[x[0]] = $(x[0]).value; });
    PRO.ps[n] = p; psave(); listes();
  });
  $("ps-list").addEventListener("click", function (ev) {
    var a = ev.target.getAttribute("data-psa"), d = ev.target.getAttribute("data-psd");
    if (a && PRO.ps[a]) {
      Object.keys(PRO.ps[a]).forEach(function (id) { if ($(id)) { $(id).value = PRO.ps[a][id]; } });
      PRIX.forEach(function (x) { PXS.ok[x[0]] = true; }); pxSave();
      save(); renderDevis(); go("devis");
    } else if (d && window.confirm("Supprimer cette liste de prix ?")) { delete PRO.ps[d]; psave(); listes(); }
  });
  $("dv-body").addEventListener("change", function (ev) {
    var i = ev.target.getAttribute ? ev.target.getAttribute("data-mo") : null;
    if (i !== null && i !== undefined && entries[parseInt(i, 10)]) { entries[parseInt(i, 10)].mo = pnum(ev.target.value); save(); renderDevis(); }
  });
  $("dv-csv").addEventListener("click", function () {
    var rows = document.querySelectorAll("#dv-head tr, #dv-body tr"), out2 = [], i, j, cells, line, t;
    for (i = 0; i < rows.length; i++) {
      if (String(rows[i].className).indexOf("noprint") >= 0) { continue; }
      cells = rows[i].querySelectorAll("th,td"); line = [];
      for (j = 0; j < cells.length; j++) {
        t = cells[j].textContent.replace(/\s+/g, " ").trim();
        if (/^[\d\s\u202f\u00a0,]+$/.test(t) && /\d/.test(t)) { t = t.replace(/[\s\u202f\u00a0]/g, ""); }
        line.push('"' + t.replace(/"/g, '""') + '"');
      }
      out2.push(line.join(";"));
    }
    var blob = new Blob(["\ufeff" + out2.join("\r\n")], { type: "text/csv;charset=utf-8" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "devis-baticalc.csv";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  });
  $("dv-wa").addEventListener("click", function () {
    var txt = "Liste d'achat BatiCalc" + ($("p-client").value ? " - " + $("p-client").value : "") + "\n" + BUY.join("\n");
    window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank");
  });
  pload();
  // ===== VISITE GUIDÉE (flèches) =====
  var TOUR_KEY = "baticalc_tour_v2", TOUR_WAIT = 6, tourMax = -1, tourTimer = null, tourI = 0, tourOn = false, tourEl = null, tourSpot = null, tourTip = null;
  var STEPS = [
    { tab: "fond", sel: "#tabs", t: "Bienvenue dans BatiCalc", d: "Ces quelques étapes (environ 2 minutes) vous montrent comment faire un devis sans erreur. En haut : Fondation, Élévation et Enduit pour calculer, Mon devis pour tout rassembler. Faites glisser pour voir les autres onglets." },
    { tab: "fond", sel: "#typ-fond", t: "Étape 1 : le type de fondation", d: "Choisissez le type de fondation de votre chantier : semelles isolées, filantes, radier, puits ou pieux. La liste des éléments change selon ce choix, et le texte sous la liste explique chaque type. Attention : en version gratuite et avec l\'offre Technicien, seules les longrines sont disponibles ; les autres fondations sont dans le Pass Projet et l\'Entreprise." },
    { tab: "fond", sel: "#sel-fond", t: "Étape 2 : l'élément à calculer", d: "Choisissez un élément à la fois : béton de propreté, semelles, longrines, soubassement... Vous calculez chaque élément séparément, puis vous l'ajoutez au devis." },
    { tab: "fond", sel: "#form-fond", t: "Étape 3 : les dimensions", d: "Remplissez les mesures en mètres (nombre, longueur, largeur, hauteur). Chaque case doit contenir un nombre supérieur à 0. Vous pouvez écrire 0,3 ou 0.3." },
    { tab: "fond", sel: "#fond-dos", t: "Le dosage du béton", d: "C'est la quantité de ciment par m³ de béton. 350 kg/m³ convient aux éléments porteurs. Sous la case, le site affiche le nombre de sacs pour 1 m³." },
    { tab: "fond", sel: "#fond-tc", t: "Ciment, sable et gravier", d: "Choisissez le type de ciment, de sable et de gravier. Chaque matériau sera chiffré à son propre prix dans le devis." },
    { tab: "fond", sel: "#fond-per", t: "La perte en pourcentage", d: "Elle ajoute une marge pour la casse et les chutes. Gardez 5 % si vous n'avez pas de raison de la changer." },
    { tab: "fond", sel: "#go-fond", t: "Étape 4 : calculer", d: "Appuyez sur Calculer. Le site donne le ciment en sacs, le sable et le gravier en m³ avec le nombre de brouettes et de camions, et l'eau en litres. Si une case est vide, un message rouge vous dit laquelle." },
    { tab: "fond", sel: "#add-fond", t: "Étape 5 : ajouter au devis", d: "Si le résultat vous convient, appuyez sur Ajouter au devis. Ce bouton ne s'active qu'après un calcul réussi. Recommencez les étapes 2 à 5 pour chaque élément." },
    { tab: "elev", sel: "#typ-elev", t: "Élévation : même méthode", d: "Choisissez d'abord le type de structure (poteaux-poutres, murs porteurs...), puis l'élément à calculer, les dimensions, et enfin Calculer et Ajouter au devis." },
    { tab: "elev", sel: "#elev-nt", t: "Plusieurs types différents", d: "Si vos poteaux (ou poutres, semelles...) n'ont pas tous la même taille, choisissez le nombre de types, puis remplissez le type A, le type B... Exemple : type A 1 x 1 m et type B 1,2 x 1,5 m." },
    { tab: "elev", sel: "#elev-ts", t: "Le sable des élévations", d: "Choisissez un seul sable, ou le mélange sable fin + sable de la Sanaga. Dans ce cas, indiquez la part de sable fin en % : le reste est du sable de la Sanaga." },
    { tab: "enduit", sel: "#form-enduit", t: "Enduit", d: "Entrez la surface à crépir en m² et l'épaisseur en cm. Calculez, puis ajoutez au devis comme pour les autres éléments." },
    { tab: "devis", sel: "#p-client", t: "Mon devis : le client", d: "Écrivez le nom du client ou du chantier. Il apparaît en haut du devis imprimé. Vos coordonnées se règlent juste en dessous." },
    { tab: "devis", sel: "#devis details:nth-of-type(2) summary", t: "Important : vos prix", d: "Ouvrez « Mes prix en FCFA » et remplacez les prix d'exemple par ceux de votre ville. Vous y réglez aussi la capacité de votre brouette et de votre camion. Sans vos prix, le total n'est pas juste. Ils sont enregistrés automatiquement : changez-les seulement quand un prix augmente." },
    { tab: "devis", sel: "#dv-print", t: "Imprimer ou PDF", d: "Quand le devis est prêt, imprimez-le ou enregistrez-le en PDF pour l'envoyer au client. Vous pouvez relancer cette visite à tout moment avec le bouton ? en bas à droite." },
    { tab: "fond", sel: "#tabs", t: "Installer BatiCalc sur votre téléphone", d: "Pour l'ouvrir comme une application : sur Android (Chrome), appuyez sur les trois points en haut à droite, puis sur « Ajouter à l'écran d'accueil » ou « Installer l'application ». Sur iPhone (Safari), appuyez sur le bouton Partager, puis sur « Sur l'écran d'accueil »." }
  ];
  function tourDone() { try { localStorage.setItem(TOUR_KEY, "1"); } catch (er) {} }
  function ban(show) {
    var b = $("tour-ban");
    if (!b) { b = document.createElement("div"); b.id = "tour-ban"; b.innerHTML = '<span>📘 Visite guidée non terminée : elle évite les erreurs de calcul.</span><button type="button" data-tour-resume>Reprendre</button>'; document.body.appendChild(b); }
    b.style.display = show ? "flex" : "none";
  }
  function tourEnd(fini) {
    tourOn = false;
    window.clearInterval(tourTimer);
    if (tourSpot) { tourSpot.style.display = "none"; }
    if (tourTip) { tourTip.style.display = "none"; }
    if (fini) { tourDone(); ban(false); } else { ban(true); }
    go("fond");
  }
  function tourSkipAsk() {
    window.clearInterval(tourTimer);
    tourTip.innerHTML = '<div class="ar"></div><b class="t">Une minute pour bien démarrer</b>Un bon technicien prend le temps de comprendre son outil. Ces étapes vous évitent des erreurs de calcul et vous font gagner du temps sur chaque devis. Voulez-vous vraiment les passer ?<div class="row"><button type="button" class="nx">Continuer la visite</button><button type="button" class="sk">Passer</button></div>';
    tourTip.querySelector(".nx").addEventListener("click", function () { tourShow(tourI, 1); });
    tourTip.querySelector(".sk").addEventListener("click", function () { tourEnd(false); });
    window.setTimeout(tourPlace, 50);
  }
  function tourFait() { try { return !!localStorage.getItem(TOUR_KEY); } catch (er) { return true; } }
  document.addEventListener("click", function (ev) { if (ev.target.hasAttribute && ev.target.hasAttribute("data-tour-resume")) { tourStart(); } });
  function tourPlace() {
    if (!tourOn || !tourEl) { return; }
    var r = tourEl.getBoundingClientRect(), pad = 6, vw = window.innerWidth, vh = window.innerHeight;
    var hh = Math.min(r.height, vh * 0.45);
    tourSpot.style.left = (r.left - pad) + "px";
    tourSpot.style.top = (r.top - pad) + "px";
    tourSpot.style.width = (r.width + 2 * pad) + "px";
    tourSpot.style.height = (hh + 2 * pad) + "px";
    var th = tourTip.offsetHeight, tw = tourTip.offsetWidth;
    var below = (r.top + hh + pad + th + 24 < vh) || (r.top < th + 30);
    var top = below ? r.top + hh + pad + 14 : r.top - pad - 14 - th;
    top = Math.max(8, Math.min(top, vh - th - 8));
    var left = Math.max(8, Math.min(r.left + r.width / 2 - tw / 2, vw - tw - 8));
    tourTip.style.top = top + "px";
    tourTip.style.left = left + "px";
    var ar = tourTip.querySelector(".ar");
    ar.style.left = Math.max(14, Math.min(r.left + r.width / 2 - left - 10, tw - 34)) + "px";
    if (below) { ar.style.top = "-20px"; ar.style.bottom = "auto"; ar.style.borderTopColor = "transparent"; ar.style.borderBottomColor = "#fff"; }
    else { ar.style.bottom = "-20px"; ar.style.top = "auto"; ar.style.borderBottomColor = "transparent"; ar.style.borderTopColor = "#fff"; }
  }
  function tourShow(i, dir) {
    if (i < 0) { i = 0; }
    if (i >= STEPS.length) { tourEnd(true); return; }
    window.clearInterval(tourTimer);
    tourI = i;
    var st = STEPS[i];
    go(st.tab);
    var el = document.querySelector(st.sel);
    if (!el || el.offsetHeight === 0) { tourShow(i + (dir || 1), dir || 1); return; }
    tourEl = el;
    tourTip.innerHTML = '<div class="ar"></div><b class="t">' + esc(st.t) + "</b>" + esc(st.d) +
      '<div class="row"><button type="button" class="pv">Retour</button><button type="button" class="nx">' + (i === STEPS.length - 1 ? "Terminer" : "Suivant") +
      '</button><button type="button" class="sk">Passer</button></div><div class="cnt">Étape ' + (i + 1) + " sur " + STEPS.length + "</div>";
    tourTip.style.display = "block";
    tourSpot.style.display = "block";
    tourTip.querySelector(".pv").style.display = i === 0 ? "none" : "block";
    tourTip.querySelector(".pv").addEventListener("click", function () { tourShow(tourI - 1, -1); });
    tourTip.querySelector(".nx").addEventListener("click", function () { tourShow(tourI + 1, 1); });
    tourTip.querySelector(".sk").addEventListener("click", tourSkipAsk);
    var nxb = tourTip.querySelector(".nx"), lbl = nxb.textContent, left = TOUR_WAIT;
    if (i > tourMax) {
      nxb.disabled = true; nxb.textContent = lbl + " (" + left + ")";
      tourTimer = window.setInterval(function () {
        left--;
        if (left <= 0) { window.clearInterval(tourTimer); nxb.disabled = false; nxb.textContent = lbl; } else { nxb.textContent = lbl + " (" + left + ")"; }
      }, 1000);
    }
    tourMax = Math.max(tourMax, i);
    var tall = el.getBoundingClientRect().height > window.innerHeight * 0.6;
    el.scrollIntoView({ block: tall ? "start" : "center" });
    if (tall) { window.scrollBy(0, -80); }
    window.setTimeout(tourPlace, 150);
  }
  function tourStart() {
    if (!tourSpot) {
      tourSpot = document.createElement("div"); tourSpot.id = "tour-spot"; tourSpot.style.display = "none";
      tourTip = document.createElement("div"); tourTip.id = "tour-tip"; tourTip.style.display = "none";
      document.body.appendChild(tourSpot);
      document.body.appendChild(tourTip);
      window.addEventListener("resize", tourPlace);
      window.addEventListener("scroll", tourPlace);
    }
    tourOn = true;
    ban(false);
    tourShow(0, 1);
  }
  $("tour-fab").addEventListener("click", tourStart);
  try {
    if (!localStorage.getItem(TOUR_KEY)) { window.setTimeout(function () { try { tourStart(); } catch (er) { tourOn = false; } }, 1000); }
  } catch (er) {}

  $("of-mail").href = "mailto:" + CONTACT + "?subject=" + encodeURIComponent("BatiCalc : prévenez-moi du lancement") +
    "&body=" + encodeURIComponent("Bonjour, je souhaite être prévenu(e) du lancement des offres BatiCalc.\nMon nom : \nMon métier (technicien, particulier, entreprise) : ");
  if (OUVERT && !LIC) { PRO.on = true; }
  if (!PRO_DISPONIBLE) { PRO.on = false; }
  ORD.forEach(function (r) { buildForm(r); });
  ["nom", "adr", "niu", "tva", "marge", "remise"].forEach(function (k) { $("pr-" + k).value = PRO[k]; });
  proUI();
  listes();
  load();
  pxInit();
  renderDevis();
  if (!PRO_DISPONIBLE) {
    ["acier", "rev"].forEach(function (id) { var el = $(id); if (el) { el.parentNode.removeChild(el); } });
    var pbs = document.querySelectorAll('#tabs button.proonly');
    for (var z = 0; z < pbs.length; z++) { pbs[z].parentNode.removeChild(pbs[z]); }
    $("pro-tg").style.display = "none";
    $("pro-set").style.display = "none";
    $("pro-aide").style.display = "none";
  } else {
    $("pro-bientot").style.display = "none";
    if (OUVERT && !LIC) { $("pro-tg").style.display = "none"; }
  }
  if ($("pro-bientot")) { $("pro-bientot").style.display = "none"; }
  // ===== NIVEAUX (R+1, R+2...) =====
  ["niv-sel", "niv-to"].forEach(function (id, k) {
    var o = "";
    LVL.forEach(function (n) { o += '<option value="' + n + '"' + (n === (k ? "R+1" : "RDC") ? " selected" : "") + ">" + n + "</option>"; });
    $(id).innerHTML = o;
  });
  $("niv-sel").addEventListener("change", function () { NIVC = $("niv-sel").value; });
  $("niv-cp").addEventListener("click", function () {
    var to = $("niv-to").value, from = NIVC, n = 0;
    if (to === from) { window.alert("Choisissez un autre niveau pour la copie."); return; }
    entries.slice().forEach(function (e) {
      if (!e.libre && LEVELED.indexOf(e.rub) >= 0 && (e.niv || "RDC") === from) { var c = JSON.parse(JSON.stringify(e)); c.niv = to; entries.push(c); n++; }
    });
    save(); renderDevis();
    window.alert(n + " poste(s) copié(s) de " + from + " vers " + to + ". Ouvrez « Mon devis » pour les voir.");
  });
  // ===== BANDEAU PÉRIODE GRATUITE ET PRIX DE LANCEMENT =====
  if (OUVERT) {
    var jr = Math.max(1, Math.ceil((Date.parse(FIN_GRATUIT) - Date.now()) / 86400000)), bd = document.createElement("div");
    bd.className = "bandeau noprint";
    bd.innerHTML = "🎁 <b>Tout BatiCalc est gratuit jusqu'au " + FIN_TXT + "</b> (encore " + jr + " jour" + (jr > 1 ? "s" : "") + "). Ensuite, certaines fonctions seront payantes. <a href=\"#\" data-go=\"guide\">Découvrir les fonctions</a>";
    document.querySelector("header").insertAdjacentElement("afterend", bd);
    var bl = bd.querySelector("[data-go]"); bl.addEventListener("click", function (ev) { ev.preventDefault(); go("guide"); });
  } else {
    Array.prototype.forEach.call(document.querySelectorAll(".lanc"), function (el) { el.style.display = "none"; });
  }
  // ================= PAIEMENT ET LICENCE =================
  function msg(id, t, ok) { var e = $(id); e.textContent = t; e.style.color = ok ? "#1a7f37" : "#b3261e"; }
  function appel(url, corps) {
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._ok = r.ok; j._s = r.status; return j; }); });
  }
  function licEtat() {
    var d = lireLic();
    $("lic-etat").textContent = d ? "Pro actif sur cet appareil jusqu'au " + new Date(d.exp).toLocaleString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) + "." : "Aucune clé active sur cet appareil.";
    $("lic-off").style.display = d ? "" : "none";
  }
  licEtat();
  var OFFRE = "p7";
  Array.prototype.forEach.call(document.querySelectorAll("[data-achat]"), function (bt) { bt.addEventListener("click", function () {
    OFFRE = bt.getAttribute("data-achat"); $("ac-titre").textContent = "Acheter : " + bt.getAttribute("data-nom") + " (" + bt.getAttribute("data-prix") + " FCFA)"; $("ac-go").textContent = "Payer " + bt.getAttribute("data-prix") + " FCFA";
    $("achat-zone").style.display = "block";
    try { $("achat-zone").scrollIntoView({ behavior: "smooth", block: "start" }); } catch (er) {}
  }); });
  $("ac-go").addEventListener("click", function () {
    var b = $("ac-go");
    var corps = { offre: OFFRE, prenom: $("ac-prenom").value, nom: $("ac-nom").value, email: $("ac-mail").value, tel: $("ac-tel").value };
    if (!corps.prenom.trim() || !corps.nom.trim() || !corps.email.trim() || !corps.tel.trim()) { msg("ac-msg", "Remplissez les quatre champs.", false); return; }
    b.disabled = true; msg("ac-msg", "Ouverture de la page de paiement...", true);
    appel("/api/acheter", corps).then(function (j) {
      if (j.url) { window.location.href = j.url; return; }
      msg("ac-msg", j.erreur || ("Le paiement n'a pas pu démarrer (code " + (j._s || "?") + ")."), false); b.disabled = false;
    }).catch(function () { msg("ac-msg", "Pas de connexion. Réessayez.", false); b.disabled = false; });
  });
  $("lic-go").addEventListener("click", function () {
    var b = $("lic-go"), cle = $("lic-cle").value.trim();
    if (cle.length < 8) { msg("lic-msg", "Collez la clé reçue par e-mail.", false); return; }
    b.disabled = true; msg("lic-msg", "Vérification de la clé...", true);
    appel("/api/verifier", { cle: cle }).then(function (j) {
      b.disabled = false;
      if (!j.valide) { msg("lic-msg", j.erreur || "Clé non valide.", false); return; }
      var exp = j.expire_le ? Date.parse(j.expire_le) : Date.now() + (j.jours || 7) * 86400000;
      try { localStorage.setItem(LIC_KEY, JSON.stringify({ cle: cle, exp: exp, offre: j.offre })); } catch (er) {}
      PRO.on = true; psave();
      msg("lic-msg", "Clé acceptée. Le Pro s'ouvre...", true);
      window.setTimeout(function () { window.location.reload(); }, 900);
    }).catch(function () { b.disabled = false; msg("lic-msg", "Pas de connexion. Réessayez.", false); });
  });
  $("lic-off").addEventListener("click", function () {
    if (!window.confirm("Retirer la clé de cet appareil ? Le Pro sera fermé ici.")) { return; }
    try { localStorage.removeItem(LIC_KEY); } catch (er) {}
    PRO.on = false; psave(); window.location.reload();
  });
  if (LIC) {
    appel("/api/verifier", { cle: LIC.cle }).then(function (j) {
      if (j._ok && j.valide === false) { try { localStorage.removeItem(LIC_KEY); } catch (er) {} PRO.on = false; psave(); window.location.reload(); }
    }).catch(function () {});
  }
  if (/[?&]paiement=ok/.test(window.location.search)) {
    go("pro");
    msg("lic-msg", "Paiement reçu. Votre clé arrive par e-mail : collez-la ci-dessus.", true);
    try { window.history.replaceState(null, "", window.location.pathname + "#pro"); } catch (er) {}
  }
})();
