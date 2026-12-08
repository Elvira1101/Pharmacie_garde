import assert from "node:assert/strict";
import test, { afterEach } from "node:test";

import { usePanierStore } from "../src/features/catalogue/store/panier.ts";
import {
  calculerSousTotal,
  calculerTotalPanier,
} from "../src/features/catalogue/utils/panier.ts";

function creerOffre(id, pharmacieId, options = {}) {
  return {
    id,
    pharmacie_id: pharmacieId,
    medicament_id: `medicament-${id}`,
    prix_unitaire: 500,
    quantite: 2,
    disponible: true,
    medicament: {
      id: `medicament-${id}`,
      nom: `Médicament ${id}`,
      statut: "ACTIF",
    },
    pharmacie: {
      id: pharmacieId,
      nom: `Pharmacie ${pharmacieId}`,
      statut: "ACTIVE",
    },
    ...options,
  };
}

afterEach(() => {
  usePanierStore.getState().vider();
});

test("calcule les sous-totaux et le total en FCFA entiers", () => {
  assert.equal(
    calculerTotalPanier([
      { prixUnitaire: 500, quantite: 2, stockDisponible: 4 },
      { prixUnitaire: 1200, quantite: 1, stockDisponible: 5 },
    ]),
    2200,
  );
});

test("refuse une quantité supérieure au stock", () => {
  assert.throws(
    () => calculerSousTotal({ prixUnitaire: 500, quantite: 3, stockDisponible: 2 }),
    RangeError,
  );
});

test("refuse des prix fractionnaires ou des calculs non sûrs", () => {
  assert.throws(
    () => calculerSousTotal({ prixUnitaire: 12.5, quantite: 1, stockDisponible: 2 }),
    RangeError,
  );
  assert.throws(
    () =>
      calculerSousTotal({
        prixUnitaire: Number.MAX_SAFE_INTEGER,
        quantite: 2,
        stockDisponible: 2,
      }),
    RangeError,
  );
});

test("un panier vide a un total nul", () => {
  assert.equal(calculerTotalPanier([]), 0);
});

test("refuse une offre d'une autre pharmacie sans remplacer le panier", () => {
  const panier = usePanierStore.getState();
  assert.equal(panier.ajouter(creerOffre("offre-a", "pharmacie-a")), null);

  const erreur = usePanierStore
    .getState()
    .ajouter(creerOffre("offre-b", "pharmacie-b"));

  assert.match(erreur, /une autre pharmacie/);
  assert.equal(usePanierStore.getState().pharmacieId, "pharmacie-a");
  assert.deepEqual(Object.keys(usePanierStore.getState().lignes), ["offre-a"]);
});

test("refuse une offre inactive ou sans stock", () => {
  const panier = usePanierStore.getState();
  assert.ok(
    panier.ajouter(
      creerOffre("offre-inactive", "pharmacie-a", { disponible: false }),
    ),
  );
  assert.ok(
    usePanierStore
      .getState()
      .ajouter(creerOffre("offre-epuisee", "pharmacie-a", { quantite: 0 })),
  );
  assert.deepEqual(Object.keys(usePanierStore.getState().lignes), []);
});

test("refuse une quantité supérieure au stock de l'offre", () => {
  const panier = usePanierStore.getState();
  const offre = creerOffre("offre-limitee", "pharmacie-a", { quantite: 1 });

  assert.equal(panier.ajouter(offre), null);
  assert.match(usePanierStore.getState().ajouter(offre), /stock disponible/);
  assert.equal(usePanierStore.getState().lignes["offre-limitee"].quantite, 1);
});
