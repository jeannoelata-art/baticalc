// API/analyse-plan.js — ANALYSEUR DE PLAN de BatiCalc (image seulement)
// Il ne discute pas : il reçoit l'image d'un plan et renvoie les valeurs lues.
// La personne doit vérifier ces valeurs avant de lancer le devis.
// Clé utilisée : DEEPSEEK_PLAN_KEY si elle existe, sinon DEEPSEEK_API_KEY.
// (Deux clés séparées permettent de suivre le coût des plans à part.)
// Ne jamais écrire la clé dans ce fichier.

const URL_API = "https://api.deepseek.com/chat/completions";
const MODELE = "deepseek-flash"; // lit les images (vision)

// Limite par personne et par jour (à ajuster après vos tests de coût)
const LIMITE_PLANS_JOUR = 5;
const MAX_IMAGE = 3500000; // taille maximale de l'image (en caractères base64)

// Compteurs en mémoire : approximatifs (voir assistant.js)
const compteurs = new Map();

const SYSTEME = `Tu analyses des plans de construction pour BatiCalc, une application de devis estimatif du bâtiment utilisée au Cameroun.
Tu reçois l'image d'un plan (fondation, distribution des pièces ou autre). Tu lis ce qui est écrit et dessiné, sans inventer.
Tu réponds UNIQUEMENT avec un objet JSON de cette forme :
{"champs": {}, "pieces": [], "incertain": [], "commentaire": ""}
- "champs" : valeurs claires du plan (nombres en mètres). Champs possibles : terrain_longueur, terrain_largeur, niveaux (0 pour plain-pied, 1 pour R+1, etc.), chambres, douches, salons, toiture ("charpente_tole", "charpente_tuile" ou "terrasse").
- "pieces" : liste de pièces lues, chacune de la forme {"nom": "salon", "longueur": 5.2, "largeur": 4.0}.
- "incertain" : liste de ce que tu ne lis pas clairement ou que tu as dû deviner. Sois honnête : mieux vaut signaler un doute que se tromper.
- "commentaire" : une ou deux phrases en français simple sur ce que tu as compris du plan.
Si l'image n'est pas un plan lisible, laisse les listes vides et explique-le dans "commentaire".
Tu ne calcules ni prix ni quantités de matériaux.`;

function adresse(req) {
  const f = req.headers["x-forwarded-for"];
  const ip = f ? String(f).split(",")[0].trim() : req.socket && req.socket.remoteAddress;
  return ip || "inconnu";
}

function cleDuJour(ip) {
  return new Date().toISOString().slice(0, 10) + "|" + ip;
}

function nettoyerCompteurs() {
  if (compteurs.size < 5000) return;
  const aujourdhui = new Date().toISOString().slice(0, 10);
  for (const k of compteurs.keys()) {
    if (!k.startsWith(aujourdhui)) compteurs.delete(k);
  }
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ erreur: "Méthode non autorisée." });
  }

  const cleApi = process.env.DEEPSEEK_PLAN_KEY || process.env.DEEPSEEK_API_KEY;
  if (!cleApi) {
    return res.status(500).json({ erreur: "Analyse de plan non configurée." });
  }

  let corps = req.body;
  if (typeof corps === "string") {
    try { corps = JSON.parse(corps); } catch (e) { corps = {}; }
  }
  const image = corps && corps.image;

  if (typeof image !== "string" || !image.startsWith("data:image/") || image.length > MAX_IMAGE) {
    return res.status(400).json({ erreur: "Image manquante, non valide ou trop lourde." });
  }

  // Limite par jour
  nettoyerCompteurs();
  const cle = cleDuJour(adresse(req));
  const c = compteurs.get(cle) || { plans: 0 };
  if (c.plans >= LIMITE_PLANS_JOUR) {
    return res.status(429).json({ erreur: "Limite de lectures de plan atteinte pour aujourd'hui. Revenez demain." });
  }

  try {
    const r = await fetch(URL_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + cleApi,
      },
      body: JSON.stringify({
        model: MODELE,
        messages: [
          { role: "system", content: SYSTEME },
          {
            role: "user",
            content: [
              { type: "text", text: "Voici mon plan. Lis-le et renvoie le JSON demandé." },
              { type: "image_url", image_url: { url: image } },
            ],
          },
        ],
        response_format: { type: "json_object" },
        thinking: { type: "disabled" }, // mettre "enabled" si la lecture est trop imprécise (plus cher)
        max_tokens: 2000,
      }),
    });

    if (!r.ok) {
      console.error("DeepSeek erreur", r.status, await r.text());
      return res.status(502).json({ erreur: "L'analyse de plan est indisponible pour le moment." });
    }

    const data = await r.json();
    const texte =
      (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "{}";

    let sortie;
    try {
      sortie = JSON.parse(texte);
    } catch (e) {
      return res.status(502).json({ erreur: "La lecture du plan n'a pas donné de résultat exploitable. Réessayez." });
    }

    // On compte seulement les analyses réussies
    c.plans += 1;
    compteurs.set(cle, c);

    return res.status(200).json({
      champs: sortie.champs && typeof sortie.champs === "object" ? sortie.champs : {},
      pieces: Array.isArray(sortie.pieces) ? sortie.pieces : [],
      incertain: Array.isArray(sortie.incertain) ? sortie.incertain : [],
      commentaire: String(sortie.commentaire || ""),
    });
  } catch (e) {
    console.error("Erreur analyse plan", e && e.message);
    return res.status(500).json({ erreur: "Erreur inattendue. Réessayez dans un instant." });
  }
};
