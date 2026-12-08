import { supabase } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";
import { create } from "zustand";

export type RoleUtilisateur = "PATIENT" | "PHARMACIEN" | "ADMIN";
export type StatutProfil = "ACTIF" | "INACTIF" | "BLOQUE";

export type ProfilConnecte = {
  id: string;
  nom: string;
  prenom?: string | null;
  telephone?: string | null;
  type_utilisateur: RoleUtilisateur;
  statut: StatutProfil;
};

interface AuthState {
  session: Session | null;
  isLoading: boolean;
  profil: ProfilConnecte | null;
  profilLoading: boolean;
  profilErreur: string | null;
  inscriptionConfirmationEnCours: boolean;
  setSession: (session: Session | null) => void;
  setLoading: (loading: boolean) => void;
  setProfil: (profil: ProfilConnecte | null) => void;
  setProfilLoading: (loading: boolean) => void;
  setProfilErreur: (erreur: string | null) => void;
  setInscriptionConfirmationEnCours: (enCours: boolean) => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  isLoading: true,
  profil: null,
  profilLoading: false,
  profilErreur: null,
  inscriptionConfirmationEnCours: false,

  setSession: (session) =>
    set((state) => {
      if (state.session?.user.id === session?.user.id) {
        return { session };
      }

      return {
        session,
        profil: null,
        profilErreur: null,
        profilLoading: Boolean(session),
      };
    }),
  setLoading: (isLoading) => set({ isLoading }),
  setProfil: (profil) => set({ profil, profilErreur: null }),
  setProfilLoading: (profilLoading) => set({ profilLoading }),
  setProfilErreur: (profilErreur) => set({ profilErreur }),
  setInscriptionConfirmationEnCours: (enCours) =>
    set({ inscriptionConfirmationEnCours: enCours }),

  signOut: async () => {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;
  },
}));
