import { create } from "zustand";

import type { Offre } from "../modeles";

export type LignePanier = {
  offreId: string;
  pharmacieId: string;
  pharmacieNom: string;
  medicamentId: string;
  nom: string;
  principeActif: string | null;
  dosage: string | null;
  forme: string | null;
  prixUnitaire: number;
  quantite: number;
  stockDisponible: number;
};

type PanierState = {
  lignes: Record<string, LignePanier>;
  pharmacieId: string | null;
  ajouter: (offre: Offre) => string | null;
  modifierQuantite: (offreId: string, quantite: number) => string | null;
  retirer: (offreId: string) => void;
  vider: () => void;
  synchroniserOffres: (offres: Offre[]) => void;
};

const panierVide = {
  lignes: {},
  pharmacieId: null,
};

export const usePanierStore = create<PanierState>((set) => ({
  ...panierVide,

  ajouter: (offre) => {
    let erreur: string | null = null;

    set((state) => {
      if (state.pharmacieId && state.pharmacieId !== offre.pharmacie_id) {
        erreur =
          "Votre panier contient déjà des médicaments provenant d'une autre pharmacie. Vous devez finaliser ou vider votre panier avant de commander dans cette pharmacie.";
        return state;
      }

      if (
        !offre.disponible ||
        offre.quantite <= 0 ||
        offre.medicament.statut !== "ACTIF" ||
        offre.pharmacie.statut !== "ACTIVE"
      ) {
        erreur = "Cette offre n'est plus disponible dans cette pharmacie.";
        return state;
      }

      const ligneExistante = state.lignes[offre.id];
      const prochaineQuantite = (ligneExistante?.quantite ?? 0) + 1;
      if (prochaineQuantite > offre.quantite) {
        erreur = "La quantité demandée dépasse le stock disponible.";
        return state;
      }

      const ligne: LignePanier = {
        offreId: offre.id,
        pharmacieId: offre.pharmacie_id,
        pharmacieNom: offre.pharmacie.nom,
        medicamentId: offre.medicament_id,
        nom: offre.medicament.nom,
        principeActif: offre.medicament.principe_actif ?? null,
        dosage: offre.medicament.dosage ?? null,
        forme: offre.medicament.forme ?? null,
        prixUnitaire: offre.prix_unitaire,
        quantite: prochaineQuantite,
        stockDisponible: offre.quantite,
      };

      return {
        pharmacieId: offre.pharmacie_id,
        lignes: { ...state.lignes, [offre.id]: ligne },
      };
    });

    return erreur;
  },

  modifierQuantite: (offreId, quantite) => {
    let erreur: string | null = null;

    set((state) => {
      const ligne = state.lignes[offreId];
      if (!ligne) return state;

      if (!Number.isSafeInteger(quantite) || quantite < 1) {
        erreur = "La quantité doit être un entier supérieur à zéro.";
        return state;
      }
      if (quantite > ligne.stockDisponible) {
        erreur = "La quantité demandée dépasse le stock disponible.";
        return state;
      }

      return {
        lignes: {
          ...state.lignes,
          [offreId]: { ...ligne, quantite },
        },
      };
    });

    return erreur;
  },

  retirer: (offreId) =>
    set((state) => {
      const lignes = { ...state.lignes };
      delete lignes[offreId];
      return {
        lignes,
        pharmacieId: Object.keys(lignes).length ? state.pharmacieId : null,
      };
    }),

  vider: () => set(panierVide),

  synchroniserOffres: (offres) =>
    set((state) => {
      const lignes: Record<string, LignePanier> = {};

      for (const offre of offres) {
        const ligne = state.lignes[offre.id];
        if (!ligne) continue;
        if (
          !offre.disponible ||
          offre.quantite <= 0 ||
          offre.medicament.statut !== "ACTIF" ||
          offre.pharmacie.statut !== "ACTIVE"
        ) {
          continue;
        }

        lignes[offre.id] = {
          ...ligne,
          pharmacieNom: offre.pharmacie.nom,
          nom: offre.medicament.nom,
          principeActif: offre.medicament.principe_actif ?? null,
          dosage: offre.medicament.dosage ?? null,
          forme: offre.medicament.forme ?? null,
          prixUnitaire: offre.prix_unitaire,
          stockDisponible: offre.quantite,
        };
      }

      return {
        lignes,
        pharmacieId: Object.keys(lignes).length ? state.pharmacieId : null,
      };
    }),
}));
