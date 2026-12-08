import { create } from "zustand";

export type EtatConnexion = "INCONNUE" | "CONNECTEE" | "HORS_LIGNE";
export type EtatSynchronisation = "REPOS" | "EN_COURS" | "TERMINEE" | "ERREUR";

type EtatHorsLigne = {
  connexion: EtatConnexion;
  synchronisation: EtatSynchronisation;
  operationsEnAttente: number;
  derniereSynchronisation: string | null;
  erreurCache: string | null;
  setConnexion: (connexion: EtatConnexion) => void;
  setSynchronisation: (
    synchronisation: EtatSynchronisation,
    erreur?: string | null,
  ) => void;
  setOperationsEnAttente: (nombre: number) => void;
  setDerniereSynchronisation: (date: string | null) => void;
  setErreurCache: (erreur: string | null) => void;
};

export const useEtatHorsLigne = create<EtatHorsLigne>((set) => ({
  connexion: "INCONNUE",
  synchronisation: "REPOS",
  operationsEnAttente: 0,
  derniereSynchronisation: null,
  erreurCache: null,
  setConnexion: (connexion) => set({ connexion }),
  setSynchronisation: (synchronisation, erreur = null) =>
    set({ synchronisation, erreurCache: erreur }),
  setOperationsEnAttente: (operationsEnAttente) => set({ operationsEnAttente }),
  setDerniereSynchronisation: (derniereSynchronisation) =>
    set({ derniereSynchronisation }),
  setErreurCache: (erreurCache) => set({ erreurCache }),
}));
