export type LignePanierCalcul = {
  prixUnitaire: number;
  quantite: number;
  stockDisponible: number;
};

export function calculerSousTotal(ligne: LignePanierCalcul): number {
  if (!Number.isSafeInteger(ligne.prixUnitaire) || ligne.prixUnitaire < 0) {
    throw new RangeError("Le prix doit être un entier FCFA positif ou nul.");
  }

  if (
    !Number.isSafeInteger(ligne.quantite) ||
    ligne.quantite <= 0 ||
    !Number.isSafeInteger(ligne.stockDisponible) ||
    ligne.quantite > ligne.stockDisponible
  ) {
    throw new RangeError("La quantité demandée dépasse le stock disponible.");
  }

  const sousTotal = ligne.prixUnitaire * ligne.quantite;
  if (!Number.isSafeInteger(sousTotal)) {
    throw new RangeError("Le sous-total dépasse la limite de calcul.");
  }

  return sousTotal;
}

export function calculerTotalPanier(lignes: LignePanierCalcul[]): number {
  return lignes.reduce((total, ligne) => {
    const prochainTotal = total + calculerSousTotal(ligne);
    if (!Number.isSafeInteger(prochainTotal)) {
      throw new RangeError("Le total dépasse la limite de calcul.");
    }
    return prochainTotal;
  }, 0);
}
