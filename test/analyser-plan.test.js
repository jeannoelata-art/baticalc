"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const MODULE = require.resolve("../api/analyser-plan.js");
const PNG_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0Z0AAAAASUVORK5CYII=";

function chargerHandler() {
  delete require.cache[MODULE];
  return require(MODULE);
}

function fausseReponse() {
  return {
    headers: {},
    code: null,
    corps: null,
    setHeader(nom, valeur) { this.headers[nom] = valeur; },
    status(code) { this.code = code; return this; },
    json(corps) { this.corps = corps; return corps; }
  };
}

function fausseRequete() {
  return {
    method: "POST",
    headers: { "content-length": "1000" },
    body: {
      licence: "",
      fichier: { nom: "plan.png", type: "image/png", base64: PNG_BASE64 },
      typePlan: "auto"
    }
  };
}

function ai(rects, nom) {
  return {
    id: "chatcmpl-test",
    object: "chat.completion",
    created: 1,
    model: "deepseek-flash",
    choices: [{
      index: 0,
      finish_reason: "stop",
      message: {
        role: "assistant",
        content: JSON.stringify({
          type_plan: "d",
          nom: nom,
          niveaux: "RDC",
          fondation: "radier",
          axesX: [4, 3.5],
          axesY: [4, 3],
          confiance: 0.8,
          champs_manquants: [],
          rects: rects
        })
      }
    }],
    usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 }
  };
}

function erreurAi(status) {
  return { error: { message: "indisponible" }, status: status };
}

function avecFetch(reponses, action) {
  const fetchOriginal = global.fetch;
  const cleOriginale = process.env.DEEPSEEK_API_KEY;
  const logOriginal = console.log;
  const errOriginal = console.error;
  const appels = [];
  let curseur = 0;

  global.fetch = async (url, options) => {
    appels.push({ url: url, options: options });
    const reponse = reponses[curseur++];
    if (!reponse) { throw new Error("Appel fetch inattendu."); }
    return {
      ok: reponse.ok !== false,
      status: reponse.status || 200,
      json: async () => reponse.corps
    };
  };
  process.env.DEEPSEEK_API_KEY = "cle-de-test";
  console.log = () => {};
  console.error = () => {};

  return Promise.resolve()
    .then(() => action(appels))
    .finally(() => {
      global.fetch = fetchOriginal;
      process.env.DEEPSEEK_API_KEY = cleOriginale;
      console.log = logOriginal;
      console.error = errOriginal;
    });
}

test("l'API renvoie donnees, avertissements et type_plan a la racine", async () => {
  const rects = [
    { nom: "Chambre 1", x: 0, y: 0, l: 4, p: 3, surface: 12 },
    { nom: "Salon", x: 4, y: 0, l: 3.5, p: 3, surface: 10.5 }
  ];

  await avecFetch([{ corps: ai(rects, "Maison") }], async () => {
    const reponse = fausseReponse();
    await chargerHandler()(fausseRequete(), reponse);

    assert.equal(reponse.code, 200);
    assert.equal(reponse.corps.ok, true);
    assert.equal(reponse.corps.type_plan, "d");
    assert.equal(reponse.corps.donnees.nom, "Maison");
    assert.ok(Array.isArray(reponse.corps.avertissements));
    assert.ok(Array.isArray(reponse.corps.rects));
  });
});

test("une lecture avec chevauchement est relue puis corrigee", async () => {
  const rectsFaux = [
    { nom: "Chambre 1", x: 0, y: 0, l: 4, p: 3, surface: 12 },
    { nom: "Salon", x: 3, y: 0, l: 4, p: 3, surface: 12 }
  ];
  const rectsCorriges = [
    { nom: "Chambre 1", x: 0, y: 0, l: 4, p: 3, surface: 12 },
    { nom: "Salon", x: 4, y: 0, l: 3.5, p: 3, surface: 10.5 }
  ];

  await avecFetch([
    { corps: ai(rectsFaux, "Maison brute") },
    { corps: ai(rectsCorriges, "Maison corrigee") }
  ], async (appels) => {
    const reponse = fausseReponse();
    await chargerHandler()(fausseRequete(), reponse);

    assert.equal(appels.length, 2);
    const secondMessage = JSON.parse(appels[1].options.body).messages.slice(-1)[0].content;
    assert.match(secondMessage, /se chevauchent/);
    assert.equal(reponse.code, 200);
    assert.equal(reponse.corps.ok, true);
    assert.equal(reponse.corps.donnees.nom, "Maison corrigee");
    assert.ok(!reponse.corps.avertissements.some((a) => /se chevauchent/.test(a)));
  });
});

test("deux erreurs 502 consecutives sont retry puis reussissent", async () => {
  const rects = [
    { nom: "Chambre 1", x: 0, y: 0, l: 4, p: 3, surface: 12 },
    { nom: "Salon", x: 4, y: 0, l: 3.5, p: 3, surface: 10.5 }
  ];

  await avecFetch([
    { ok: false, status: 502, corps: erreurAi(502) },
    { ok: false, status: 502, corps: erreurAi(502) },
    { corps: ai(rects, "Maison") }
  ], async (appels) => {
    const reponse = fausseReponse();
    await chargerHandler()(fausseRequete(), reponse);

    assert.equal(appels.length, 3);
    assert.equal(reponse.code, 200);
    assert.equal(reponse.corps.ok, true);
    assert.equal(reponse.corps.donnees.nom, "Maison");
  });
});

test("le prompt IA contient les regles normatives completes", async () => {
  const rects = [
    { nom: "Chambre 1", x: 0, y: 0, l: 4, p: 3, surface: 12 },
    { nom: "Salon", x: 4, y: 0, l: 3.5, p: 3, surface: 10.5 }
  ];

  await avecFetch([{ corps: ai(rects, "Maison") }], async (appels) => {
    await chargerHandler()(fausseRequete(), fausseReponse());

    const prompt = JSON.parse(appels[0].options.body).messages[0].content;
    assert.match(prompt, /RT2012\/CCMI/);
    assert.match(prompt, /hauteur >=2,2 m/);
    assert.match(prompt, /N'invente jamais/);
  assert.match(prompt, /jamais deviner/);
  });
});


test("les équipements détectés sont normalisés et renvoyés dans rects", async () => {
  const rects = [
    { nom: "Piece", x: 0, y: 0, l: 4, p: 3, surface: 12, eq: ["WC", "lavabo", "douche", "lit", "armoire"] },
    { nom: "Piece 2", x: 4, y: 0, l: 3, p: 3, surface: 9, eq: ["évier", "plaque cuisson", "frigo"] }
  ];

  await avecFetch([{ corps: ai(rects, "Maison") }], async () => {
    const reponse = fausseReponse();
    await chargerHandler()(fausseRequete(), reponse);

    assert.equal(reponse.code, 200);
    assert.ok(Array.isArray(reponse.corps.rects));
    assert.deepEqual(reponse.corps.rects[0].eq, ["wc", "lavabo", "douche", "lit", "armoire"]);
    assert.match(reponse.corps.rects[0].nom, /Salle/);
    assert.deepEqual(reponse.corps.rects[1].eq, ["evier", "plaque_cuisson", "frigo"]);
    assert.match(reponse.corps.rects[1].nom, /Cuisine/);
  });
});
test("la limite gratuite est de cinq lectures par heure et par IP", async () => {
  const rects = [
    { nom: "Chambre 1", x: 0, y: 0, l: 4, p: 3, surface: 12 },
    { nom: "Salon", x: 4, y: 0, l: 3.5, p: 3, surface: 10.5 }
  ];
  const reponses = Array.from({ length: 5 }, () => ({ corps: ai(rects, "Maison") }));

  await avecFetch(reponses, async () => {
    const handler = chargerHandler();
    const codes = [];
    for (let i = 0; i < 6; i++) {
      const reponse = fausseReponse();
      await handler(fausseRequete(), reponse);
      codes.push(reponse.code);
    }

    assert.deepEqual(codes, [200, 200, 200, 200, 200, 429]);
  });
});
