"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

function extraireFonction(nom) {
  const debut = html.indexOf("function " + nom + "(");
  if (debut < 0) { throw new Error("fonction " + nom + " introuvable dans index.html"); }
  let i = debut, depth = 0, fin = -1;
  for (; i < html.length; i++) {
    if (html[i] === "{") { depth++; }
    else if (html[i] === "}") { depth--; if (depth === 0) { fin = i + 1; break; } }
  }
  return html.slice(debut, fin);
}

const src = extraireFonction("chaine");

function lancer(a, pos, vert) {
  const lignes = [];
  const ticks = [];
  const textes = [];
  const g = "";
  const trait = function (x1, y1, x2, y2) { lignes.push([x1, y1, x2, y2]); };
  const tick = function (x, y) { ticks.push([x, y]); };
  const texte = function (x, y, t, z, rot) { textes.push([x, y, t]); };
  const X = function (v) { return String(v * 10); };
  const Y = function (v) { return String(v * 10); };
  const x0 = 0, x1 = 10, y0 = 0, y1 = 10;
  const fn = new Function(
    "g", "trait", "tick", "texte", "X", "Y", "x0", "x1", "y0", "y1", "a", "pos", "vert",
    src + "\nreturn function(a, pos, vert) { return chaine(a, pos, vert); };"
  );
  const wrap = fn(g, trait, tick, texte, X, Y, x0, x1, y0, y1);
  wrap(a, pos, vert);
  return { lignes: lignes, ticks: ticks, textes: textes };
}

test("chaine (axe vertical) prolonge chaque tick jusqu'a la bordure gauche", () => {
  const a = [0, 2, 5];
  const r = lancer(a, 46, true);
  for (let n = 0; n < a.length; n++) {
    const q = a[n] * 10;
    const ligne = r.lignes.find(function (l) { return l[0] === -2 && l[1] === q && l[2] === 50 && l[3] === q; });
    assert.ok(ligne, "ligne prolongee manquante pour y=" + q);
    assert.ok(r.ticks.some(function (t) { return t[0] === 46 && t[1] === q; }), "tick manquant pour y=" + q);
  }
});

test("chaine (axe horizontal) prolonge chaque tick jusqu'a la bordure basse", () => {
  const a = [0, 2, 5];
  const r = lancer(a, 24, false);
  for (let n = 0; n < a.length; n++) {
    const q = a[n] * 10;
    const ligne = r.lignes.find(function (l) { return l[0] === q && l[1] === 98 && l[2] === q && l[3] === 28; });
    assert.ok(ligne, "ligne prolongee manquante pour x=" + q);
    assert.ok(r.ticks.some(function (t) { return t[0] === q && t[1] === 24; }), "tick manquant pour x=" + q);
  }
});

test("chaine (axe vertical) genere les legendes de longueur", () => {
  const r = lancer([0, 2, 5], 46, true);
  assert.deepEqual(r.textes, [[39, 10, "2.00"], [39, 35, "3.00"]]);
});

test("chaine (axe vertical) trace la ligne d'axe et les traits de tick", () => {
  const r = lancer([0, 2, 5], 46, true);
  assert.deepEqual(r.lignes, [
    [46, 0, 46, 50],
    [42, 0, 50, 0],
    [-2, 0, 50, 0],
    [42, 20, 50, 20],
    [-2, 20, 50, 20],
    [42, 50, 50, 50],
    [-2, 50, 50, 50]
  ]);
  assert.deepEqual(r.ticks, [[46, 0], [46, 20], [46, 50]]);
});

test("chaine (axe horizontal) trace la ligne d'axe et les traits de tick", () => {
  const r = lancer([0, 2, 5], 24, false);
  assert.deepEqual(r.lignes, [
    [0, 24, 50, 24],
    [0, 20, 0, 28],
    [0, 98, 0, 28],
    [20, 20, 20, 28],
    [20, 98, 20, 28],
    [50, 20, 50, 28],
    [50, 98, 50, 28]
  ]);
  assert.deepEqual(r.ticks, [[0, 24], [20, 24], [50, 24]]);
});
