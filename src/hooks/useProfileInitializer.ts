import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { schemaProfil } from "@/features/catalogue/modeles";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/auth";

export function useProfileInitializer() {
  const session = useAuthStore((state) => state.session);
  const setProfil = useAuthStore((state) => state.setProfil);
  const setProfilLoading = useAuthStore((state) => state.setProfilLoading);
  const setProfilErreur = useAuthStore((state) => state.setProfilErreur);
  const queryClient = useQueryClient();
  const userId = session?.user.id ?? null;

  useEffect(() => {
    let actif = true;
    queryClient.clear();

    if (!userId) {
      setProfil(null);
      setProfilErreur(null);
      setProfilLoading(false);
      return () => {
        actif = false;
      };
    }

    setProfilLoading(true);
    setProfilErreur(null);

    void (async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, nom, prenom, telephone, type_utilisateur, statut")
          .eq("id", userId)
          .maybeSingle();

        if (error) throw error;
        if (!data) throw new Error("Le profil de ce compte est introuvable.");
        const profil = schemaProfil.parse(data);
        if (actif) setProfil(profil);
      } catch (error: unknown) {
        if (!actif) return;
        setProfil(null);
        setProfilErreur(
          error instanceof Error
            ? error.message
            : "Le profil Supabase n'a pas pu être chargé.",
        );
      } finally {
        if (actif) setProfilLoading(false);
      }
    })();

    return () => {
      actif = false;
    };
  }, [queryClient, setProfil, setProfilErreur, setProfilLoading, userId]);
}
