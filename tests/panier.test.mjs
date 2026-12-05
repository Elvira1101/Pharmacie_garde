import assert from "node:assert/strict";
import test from "node:test";

import {
  calculerSousTotal,
  calculerTotalPanier,
} from "../src/features/catalogue/utils/panier.ts";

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
