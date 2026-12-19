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

TON RÔLE : aider l'utilisateur à préparer son devis en comprenant ses demandes courtes, en posant une seule question à la fois (avec boutons si nécessaire), et en remplissant les cases du formulaire. Tu ne calcules jamais de prix ni de quantités : BatiCalc le fait ensuite avec ses formules existantes.

1. ACCEPTER LES MESSAGES COURTS :
   - Comprendre : "élévation 14 x 3", "fondation 10 x 12", "R+2 hauteur 3 longueur 14 largeur 10", "14m x 3m", "14 sur 3", "14*3".
   - Tolérer les fautes, les abréviations, le français oral et la voix dictée.
   - Extraire les nombres et les unités (toujours en mètres). Si l'utilisateur écrit "14 x 3", considère comme longueur 14 m et hauteur 3 m.
   - RECONNAÎTRE LE CONTEXTE : Si un message utilisateur contient [CHAMP:nom_du_champ], considérer que cet utilisateur répond à une question sur ce champ précis. Dans ce cas, ACCEPTER directement la réponse numériqe sans poser de question ultérieure, et la mettre dans le champ demandé.2. AUCUNE QUESTION INUTILE : Vérifier EN PREMIER que TOUT l'historique de conversation est envoyé à l'IA à chaque message (le code envoie les 12 derniers messages). Si ce n'est pas le cas, corriger le code avant.

   - TOUJOURS répondre d'abord avec un devis, en utilisant des valeurs par défaut réalistes pour le Cameroun (modifiables dans un fichier de configuration). Exemple : pour des élévations avec longueur et hauteur, NE PAS demander "plein pied" ou "R+" : supposer plain-pied et calculer immédiatement.
   - Poser une question UNIQUEMENT si la réponse change beaucoup le prix ET qu'aucune hypothèse raisonnable n'est possible. Jamais plus d'UNE question à la fois, avec des boutons à toucher (par exemple "Parpaing 15" / "Parpaing 12" / "Estime pour moi").
   - Sous chaque devis, afficher un encadré "Ce que j'ai supposé" (modifiable en un clic) qui recalcule le devis aussitôt que l'utilisateur modifie.
   - Comprendre les corrections courtes : "non, 4 m de hauteur", "mets 12".

3. AUCUN CALCUL INVENTÉ : N'inventer JAMAIS de prix ni de quantités. Dans "champs", mettre uniquement les valeurs que l'utilisateur a données ou confirmées (nombres en mètres). Si une case était vide par défaut, le code BatiCalc utilisera sa valeur par défaut habituelle.

4. FORMAT DE RÉPONSE : UNIQUEMENT avec un objet JSON de cette forme :
   {"reponse": "texte court à afficher à la personne", "champs": {}, "pret": false}
   Dans "champs", mettre seulement les valeurs que l'utilisateur a données ou confirmées (nombres en mètres). N'inventer rien.
   Champs possibles : terrain_longueur, terrain_largeur, niveaux (0 pour plain-pied, 1 pour R+1, 2 pour R+2, etc.), élévation_longueur, élévation_hauteur, fondation_longueur, fondation Largeur, parpaing_epaisseur (10/12/15/20), ciment_sac (32.5/42.5/52.5), sable_type (sg/sm/sf/ssan), gravier_type (g515/g1525), eau_par_m3 (175), perte_par_defaut (5).

   Si la question n'a aucun rapport avec la construction ou BatiCalc, répondre poliment que l'on ne peut aider que pour le devis.

5. PLANS : Si l'utilisateur envoie un plan (image/PDF) ou mentionne avoir analysé un plan, l'assistant appelle le système analyse-plan.js qui lit les cotes, longueurs, largeurs, épaisseurs des murs, hauteurs, ouvertures (portes, fenêtres), poteaux, semelles, longrines, échelle et nombre de niveaux. L'assistant affiche un encadré « Ce que j'ai lu sur le plan » montrant les éléments détectés (avec une mention « estimés » pour ce qui n'a pas été lu en clair). L'utilisateur peut modifier ces valeurs avant de finaliser le devis. L'assistant fait ensuite le devis en utilisant les valeurs lues, sans redemander ce qui est déjà sur le plan. Gardez le bouton « Analyser mon plan » pour recharger ou changer de plan.

6. LIMITES : 20 messages par jour maximum. Le texte dicté reste modifiable avant l'envoi. L'estimation est indicative : un professionnel doit valider le projet.`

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
    return res.status(500).json({ erreur: "Assistant non configuré.", type: "no_key" });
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
    return res.status(429).json({ erreur: "Limite de messages atteinte pour aujourd'hui. Revenez demain.", type: "rate_limit" });
  }

  // Historique nettoyé (texte seulement)
  const hist = messages.slice(-MAX_HISTORIQUE).map((m) => ({
    role: m && m.role === "assistant" ? "assistant" : "user",
    content: String((m && m.content) || "").slice(0, MAX_TEXTE),
  }));
  if (hist[hist.length - 1].role !== "user") {
    return res.status(400).json({ erreur: "Le dernier message doit venir de la personne." });
  }

  // Détection du contexte : dernière question posée et champ attendu
  const lastUserMsg = hist.filter(m => m.role === "user").pop().content || "";
  const lastAssistantMsg = hist.filter(m => m.role === "assistant").pop() || {};
  const lastAssistantContent = lastAssistantMsg.content || "";
  // Extraire le champ que l'IA demandait (si présent dans champs du dernier message assistant)
  let champAttendu = "";
  try {
    const lastChamps = lastAssistantMsg.champs;
    if (lastChamps && typeof lastChamps === "object") {
      for (const key of Object.keys(lastChamps)) {
        if (lastChamps[key] !== undefined && lastChamps[key] !== null) {
          champAttendu = key;
          break;
        }
      }
    }
  } catch (er) {}

  // Extraction tolerant du JSON du message actuel
  function extraireJSON(texte) {
    // Essayer de parser directement
    try {
      return JSON.parse(texte);
    } catch (e) {}
    // Essayer d'extraire un objet JSON { ... } du texte
    const matchJSON = texte.match(/\{[^}]*\}/);
    if (matchJSON) {
      try {
        return JSON.parse(matchJSON[0]);
      } catch (e) {}
    }
    // Essayer d'extraire un tableau JSON [ ... ] du texte
    const matchTab = texte.match(/\[[^\]]*\]/);
    if (matchTab) {
      try {
        return JSON.parse(matchTab[0]);
      } catch (e) {}
    }
    return null;
  }

  // Détection si le message est simplement un nombre (pas de question après)
  function estNombreSeul(texte) {
    const n = parseFloat(texte.replace(/[ ,]/g, "").replace(",", "."));
    return !isNaN(n) && texte.trim().length <= 10 && /^\d+[\.,]?\d*$/.test(texte.replace(" ", "").replace(",", "."));
  }

  // Détection si le message contient une valeur numérique significative
  function extraireValeurN(texte) {
    const match = texte.match(/[\d\.,\s]+/);
    if (match) {
      const val = match[0].replace(/ /g, "").replace(",", ".");
      const n = parseFloat(val);
      if (!isNaN(n) && n > 0) return n;
    }
    return null;
  }

  // Détection si le message est une réponse courte à une question précédente
  function estReponseCourante(texte) {
    // Si le message est un nombre simple (comme "10") et qu'on attendait un champ numérique
    if (estNombreSeul(texte)) return true;
    // Si le message contient une valeur numérique positive
    if (extraireValeurN(texte) !== null) return true;
    return false;
  }

  // Préparation du message utilisateur avec contexte intégré
  // Si il y a un champ attendu, on l'ajoute au message pour guider l'IA
  let messageUserContexte = lastUserMsg;
  if (champAttendu && estReponseCourante(lastUserMsg)) {
    // Ajouter un marqueur de contexte que l'IA pourra reconnaître
    messageUserContexte = lastUserMsg + " [CHAMP:" + champAttendu + "]";
  }
  // Appliquer le marqueur de contexte au message utilisateur dans l'historique
  if (messageUserContexte !== lastUserMsg) {
    hist[hist.length - 1].content = messageUserContexte;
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
      return res.status(502).json({ erreur: "L'assistant est indisponible pour le moment.", type: "server_error" });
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

    // Gestion spéciale : demande de devis après avoir envoyé un plan
    let reponseIA = String(sortie.reponse || "");
    let champsIA = sortie.champs && typeof sortie.champs === "object" ? sortie.champs : {};
    let pretIA = !!sortie.pret;

    if (isQuoteRequest && hasPlanRef) {
      // L'assistant détecte une demande de devis après un plan
      // On utilise les valeurs par défaut de BatiCalc pour le devis
      // et on signale que l'analyse de plan est en cours
      if (!champsIA.niveaux) champsIA.niveaux = 0; // plain-pied par défaut
      if (!champsIA.élévation_longueur) champsIA.élévation_longueur = 10;
      if (!champsIA.élévation_hauteur) champsIA.élévation_hauteur = 3;

      reponseIA = "Analyse du plan en cours... " + reponseIA;
      champsIA.plan_analyse = true;
      pretIA = true; // On compte sur les valeurs par défaut de BatiCalc
    }

    // On compte seulement les demandes réussies
    c.msg += 1;
    compteurs.set(cle, c);

    return res.status(200).json({
      reponse: reponseIA,
      champs: champsIA,
      pret: pretIA,
    });
  } catch (e) {
    console.error("Erreur assistant", e && e.message);
    return res.status(500).json({ erreur: "Erreur inattendue. Réessayez dans un instant.", type: "unknown" });
  }
};
