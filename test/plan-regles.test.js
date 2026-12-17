"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const MODULE = require.resolve("../api/_plan-regles.js");
const regles = require(MODULE);

const RECT = [[0, 0], [4, 0], [4, 3], [0, 3]];

test("validerContour garde un rectangle simple", () => {
  const r = regles.validerContour(RECT);
  assert.equal(r.valide, true);
  assert.deepEqual(r.points, RECT);
  assert.equal(r.aire, 12);
});

test("validerContour retire les points colineaires", () => {
  const r = regles.validerContour([[0, 0], [2, 0], [4, 0], [4, 3], [2, 3], [0, 3]]);
  assert.equal(r.valide, true);
  assert.deepEqual(r.points, RECT);
  assert.equal(r.aire, 12);
});

test("validerContour ignore les entrées invalides", () => {
  const r = regles.validerContour([[0, 0], "junk", [4, 0], [4, 3], [0, 3]]);
  assert.equal(r.valide, true);
  assert.deepEqual(r.points, RECT);
});

test("validerContour supprime les points dupliques consecutifs", () => {
  const r = regles.validerContour([[0, 0], [0, 0], [4, 0], [4, 0], [4, 3], [0, 3], [0, 0]]);
  assert.deepEqual(r.points, RECT);
});

test("validerContour rejette un contour dont l'aire est inferie a 12 m2", () => {
  const petit = regles.validerContour([[0, 0], [5, 0], [5, 2], [0, 2]]);
  assert.equal(petit.valide, false);
  assert.equal(regles.validerContour(RECT).valide, true);
});

test("validerContour rejette un contour avec moins de 3 points", () => {
  assert.equal(regles.validerContour([[0, 0], [1, 1]]).valide, false);
  assert.equal(regles.validerContour([]).valide, false);
  assert.equal(regles.validerContour("x").valide, false);
});

test("validerContour rejette un contour dont tous les points sont colineaires", () => {
  const r = regles.validerContour([[0, 0], [1, 0], [2, 0], [3, 0]]);
  assert.equal(r.valide, false);
  assert.deepEqual(r.points, []);
});

test("validerContour rejette un triangle de 3 points colineaires", () => {
  const r = regles.validerContour([[0, 0], [1, 0], [2, 0]]);
  assert.equal(r.valide, false);
  assert.deepEqual(r.points, []);
});

test("normaliser detecte le type_plan depuis le libelle", () => {
  assert.equal(regles.normaliser({}, "Fondation par pieu").donnees.type_plan, "f");
  assert.equal(regles.normaliser({}, "Semelle seule").donnees.type_plan, "f");
  assert.equal(regles.normaliser({}, "Longrine principale").donnees.type_plan, "f");
  assert.equal(regles.normaliser({}, "fond").donnees.type_plan, "f");
  assert.equal(regles.normaliser({}, "Poutre principale").donnees.type_plan, "c");
  assert.equal(regles.normaliser({}, "Poteau du rez").donnees.type_plan, "c");
  assert.equal(regles.normaliser({}, "Dalle de sol").donnees.type_plan, "c");
  assert.equal(regles.normaliser({}, "Ferraillage armature").donnees.type_plan, "c");
  assert.equal(regles.normaliser({}, "Plan de distribution").donnees.type_plan, "d");
  assert.equal(regles.normaliser({}, "RDC plan").donnees.type_plan, "d");
  assert.equal(regles.normaliser({}, "pièce du rez").donnees.type_plan, "d");
  assert.equal(regles.normaliser({}, "Garage souterrain").donnees.type_plan, "d");
  assert.equal(regles.normaliser({}, "Charpente").donnees.type_plan, "d");
  assert.equal(regles.normaliser({}, "xyz").donnees.type_plan, "");
});

test("normaliser utilise le contour valide", () => {
  const { donnees } = regles.normaliser({ contour: RECT }, undefined);
  assert.deepEqual(donnees.contour, RECT);
  assert.equal(donnees.contour_aire, 12);
});
