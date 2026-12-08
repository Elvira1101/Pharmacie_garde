import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Platform } from "react-native";

import { schemaProfil } from "@/features/catalogue/modeles";
import {
  chargerProfilLocal,
  SQLCipherIndisponibleError,
  sauvegarderProfilLocal,
} from "@/features/hors-ligne/services/baseLocale";
import { useEtatHorsLigne } from "@/features/hors-ligne/store/useEtatHorsLigne";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/auth";

export function useProfileInitializer() {
  const session = useAuthStore((state) => state.session);
  const setProfil = useAuthStore((state) => state.setProfil);
  const setProfilLoading = useAuthStore((state) => state.setProfilLoading);
  const setProfilErreur = useAuthStore((state) => state.setProfilErreur);
  const queryClient = useQueryClient();
  const setDerniereSynchronisation = useEtatHorsLigne(
    (state) => state.setDerniereSynchronisation,
  );
  const setErreurCache = useEtatHorsLigne((state) => state.setErreurCache);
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
        if (actif) {
          setProfil(profil);
          if (Platform.OS !== "web") {
            void sauvegarderProfilLocal(userId, profil.type_utilisateur, profil)
              .then(() => setErreurCache(null))
              .catch((erreur: unknown) => {
                const message =
                  erreur instanceof Error
                    ? erreur.message
                    : "Le profil local n’a pas pu être enregistré.";
                setErreurCache(message);
                if (!(erreur instanceof SQLCipherIndisponibleError)) {
                  console.error(
                    "Erreur de sauvegarde du profil local :",
                    erreur,
                  );
                }
              });
          }
        }
      } catch (error: unknown) {
        if (!actif) return;
        const messageErreur =
          error instanceof Error
            ? error.message
            : "Le profil Supabase n'a pas pu être chargé.";
        const connexionHorsLigne =
          useEtatHorsLigne.getState().connexion === "HORS_LIGNE";
        const erreurReseau =
          connexionHorsLigne ||
          /network|fetch|offline|internet|timed?\s*out|connection/i.test(
            messageErreur,
          );

        if (erreurReseau && Platform.OS !== "web") {
          try {
            const cache = await chargerProfilLocal(userId);
            if (cache) {
              const profilLocal = schemaProfil.parse(
                JSON.parse(cache.payload) as unknown,
              );
              if (
                profilLocal.id === userId &&
                cache.role === profilLocal.type_utilisateur &&
                profilLocal.type_utilisateur !== "ADMIN"
              ) {
                if (actif) {
                  setProfil(profilLocal);
                  setDerniereSynchronisation(cache.synchronise_le);
                  setProfilErreur(null);
                }
                return;
              }
            }
          } catch (erreurCache: unknown) {
            if (!actif) return;
            const messageCache =
              erreurCache instanceof Error
                ? erreurCache.message
                : "Le profil hors ligne n’a pas pu être restauré.";
            setErreurCache(messageCache);
            if (erreurCache instanceof SQLCipherIndisponibleError) {
              setProfilErreur(messageErreur);
            } else {
              console.error(
                "Erreur de restauration du profil local :",
                erreurCache,
              );
              setProfilErreur(`${messageErreur} ${messageCache}`);
            }
            setProfil(null);
            return;
          }
        }

        setProfil(null);
        setProfilErreur(messageErreur);
      } finally {
        if (actif) setProfilLoading(false);
      }
    })();

    return () => {
      actif = false;
    };
  }, [
    queryClient,
    setDerniereSynchronisation,
    setErreurCache,
    setProfil,
    setProfilErreur,
    setProfilLoading,
    userId,
  ]);
}
