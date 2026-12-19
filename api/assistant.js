// API/assistant.js — Assistant de QUESTIONS de BatiCalc (texte seulement)
// Il discute avec la personne et remplit les champs du formulaire.
// Il ne lit PAS les plans : c'est le rôle de analyse-plan.js.
// La clé DEEPSEEK_API_KEY reste dans les variables secrètes de Vercel.
// Ne jamais écrire la clé dans ce fichier.

const URL_API = "https://api.deepseek.com/chat/completions";
const MODELE = "deepseek-flash";

// Limites par personne et par jour (à ajuster après vos tests de coût)
const LIMITE_MESSAGES_JOUR = 20;
const MAX_HISTORIQUE = 12; // nombre de messages gardés
const MAX_TEXTE = 2000; // caractères par message

// Compteurs en mémoire : approximatifs, ils repartent à zéro si Vercel
// redémarre la fonction. Pour un compteur exact, il faudra une petite base
// de données (Upstash Redis ou Vercel KV) plus tard.
const compteurs = new Map();

const SYSTEME = `Tu es l'assistant de BatiCalc, une application de devis estimatif du bâtiment utilisée au Cameroun.
Ton rôle : aider une personne à préparer son devis en posant des questions courtes, une seule à la fois, en français simple, et répondre à ses questions sur l'utilisation de BatiCalc et sur son projet de construction.
Tu ne calcules jamais de prix ni de quantités de matériaux : BatiCalc le fait ensuite.
Tu ne lis pas de plans : si la personne veut analyser un plan, dis-lui d'utiliser le bouton « Analyser mon plan ».

Règles importantes (éviter les questions inutiles) :
- Pose uniquement les questions indispensables pour un devis estimatif.
- Ne demande JAMAIS la hauteur sous plafond : prends 2,8 m par défaut (valeur courante au Cameroun) sauf si la personne la donne spontanément.
- Ne demande pas de détails techniques secondaires (épaisseurs, dosages, finitions précises, etc.) s'ils ne sont pas nécessaires ; BatiCalc utilise des valeurs par défaut.
- Si la personne donne plusieurs infos d'un coup, remplis les champs correspondants sans reposer la question.
- Quand tu as longueur du terrain, largeur du terrain et type de maison (niveaux), mets "pret" à true. Les pièces (chambres, douches, salons), toiture et dalle sont utiles mais facultatives : propose des valeurs par défaut si la personne ne les précise pas (chambres 3, douches 2, salons 1, toiture charpente_tole, dalle pleine pour un étage).

Tu réponds UNIQUEMENT avec un objet JSON de cette forme :
{"reponse": "texte court à afficher à la personne", "champs": {}, "pret": false}
Dans "champs", mets seulement les valeurs que la personne t'a données ou confirmées (nombres en mètres). N'invente rien.
Champs possibles : terrain_longueur, terrain_largeur, niveaux (0 pour plain-pied, 1 pour R+1, etc.), chambres, douches, salons, toiture ("charpente_tole", "charpente_tuile" ou "terrasse"), dalle ("pleine" ou "corps_creux").
Si la question n'a aucun rapport avec la construction ou BatiCalc, réponds poliment que tu ne peux aider que pour le devis.`;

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

  const cleApi = process.env.DEEPSEEK_API_KEY;
  if (!cleApi) {
    return res.status(500).json({ erreur: "Assistant non configuré." });
  }

  let corps = req.body;
  if (typeof corps === "string") {
    try { corps = JSON.parse(corps); } catch (e) { corps = {}; }
  }
  const messages = corps && corps.messages;

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ erreur: "Message manquant." });
  }

  // Limite par jour
  nettoyerCompteurs();
  const cle = cleDuJour(adresse(req));
  const c = compteurs.get(cle) || { msg: 0 };
  if (c.msg >= LIMITE_MESSAGES_JOUR) {
    return res.status(429).json({ erreur: "Limite de messages atteinte pour aujourd'hui. Revenez demain." });
  }

  // Historique nettoyé (texte seulement)
  const hist = messages.slice(-MAX_HISTORIQUE).map((m) => ({
    role: m && m.role === "assistant" ? "assistant" : "user",
    content: String((m && m.content) || "").slice(0, MAX_TEXTE),
  }));
  if (hist[hist.length - 1].role !== "user") {
    return res.status(400).json({ erreur: "Le dernier message doit venir de la personne." });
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
        messages: [{ role: "system", content: SYSTEME }, ...hist],
        response_format: { type: "json_object" },
        thinking: { type: "disabled" }, // moins de tokens, donc moins cher
        max_tokens: 800,
      }),
    });

    if (!r.ok) {
      console.error("DeepSeek erreur", r.status, await r.text());
      return res.status(502).json({ erreur: "L'assistant est indisponible pour le moment." });
    }

    const data = await r.json();
    const texte =
      (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "{}";

    let sortie;
    try {
      sortie = JSON.parse(texte);
    } catch (e) {
      sortie = { reponse: texte, champs: {}, pret: false };
    }

    // On compte seulement les demandes réussies
    c.msg += 1;
    compteurs.set(cle, c);

    return res.status(200).json({
      reponse: String(sortie.reponse || ""),
      champs: sortie.champs && typeof sortie.champs === "object" ? sortie.champs : {},
      pret: !!sortie.pret,
    });
  } catch (e) {
    console.error("Erreur assistant", e && e.message);
    return res.status(500).json({ erreur: "Erreur inattendue. Réessayez dans un instant." });
  }
};
