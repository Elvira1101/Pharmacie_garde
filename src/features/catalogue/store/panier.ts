import { create } from "zustand";

import type { Offre } from "../modeles";

export type LignePanier = {
  stockId: string;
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
  modifierQuantite: (stockId: string, quantite: number) => string | null;
  retirer: (stockId: string) => void;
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
        erreur = "Un panier ne peut contenir que des offres d'une pharmacie.";
        return state;
      }

      const ligneExistante = state.lignes[offre.id];
      const prochaineQuantite = (ligneExistante?.quantite ?? 0) + 1;
      if (prochaineQuantite > offre.quantite) {
        erreur = "La quantité demandée dépasse le stock disponible.";
        return state;
      }

      const ligne: LignePanier = {
        stockId: offre.id,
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

  modifierQuantite: (stockId, quantite) => {
    let erreur: string | null = null;

    set((state) => {
      const ligne = state.lignes[stockId];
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
          [stockId]: { ...ligne, quantite },
        },
      };
    });

    return erreur;
  },

  retirer: (stockId) =>
    set((state) => {
      const lignes = { ...state.lignes };
      delete lignes[stockId];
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
