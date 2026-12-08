import {
  useQueryClient,
  type QueryCacheNotifyEvent,
} from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Platform, View } from "react-native";

import { useAuthStore } from "@/store/auth";
import { useTheme } from "@/theme";

import { SQLCipherIndisponibleError } from "../services/baseLocale";
import {
  persisterCacheRequetes,
  restaurerCacheRequetes,
} from "../services/cacheRequetes";
import { useEtatHorsLigne } from "../store/useEtatHorsLigne";

export function CacheRequetesProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { couleurs } = useTheme();
  const session = useAuthStore((state) => state.session);
  const profil = useAuthStore((state) => state.profil);
  const profilLoading = useAuthStore((state) => state.profilLoading);
  const setErreurCache = useEtatHorsLigne((state) => state.setErreurCache);
  const setDerniereSynchronisation = useEtatHorsLigne(
    (state) => state.setDerniereSynchronisation,
  );
  const [scopePret, setScopePret] = useState<string | null>(null);
  const utilisateurId = session?.user.id ?? null;
  const role = profil?.type_utilisateur ?? null;
  const scopeCourant =
    utilisateurId && role ? `${utilisateurId}:${role}` : null;
  const pret =
    Platform.OS === "web" ||
    !utilisateurId ||
    (!profilLoading && !role) ||
    (!!scopeCourant && scopePret === scopeCourant);

  useEffect(() => {
    if (Platform.OS === "web" || !utilisateurId || profilLoading || !role)
      return;

    let actif = true;
    let minuterie: ReturnType<typeof setTimeout> | undefined;
    let desabonner: (() => void) | undefined;

    void restaurerCacheRequetes(queryClient, utilisateurId, role)
      .then((synchroniseLe) => {
        if (!actif) return;
        setDerniereSynchronisation(synchroniseLe);
        const persister = async () => {
          try {
            await persisterCacheRequetes(queryClient, utilisateurId, role);
            setDerniereSynchronisation(new Date().toISOString());
            setErreurCache(null);
          } catch (error: unknown) {
            const message =
              error instanceof Error
                ? error.message
                : "Le cache local n’a pas pu être enregistré.";
            setErreurCache(message);
            console.error("Erreur de persistance du cache :", error);
          }
        };
        desabonner = queryClient
          .getQueryCache()
          .subscribe((event: QueryCacheNotifyEvent) => {
            if (event.type !== "updated" || event.action.type !== "success") {
              return;
            }
            if (minuterie) clearTimeout(minuterie);
            minuterie = setTimeout(() => {
              void persister();
            }, 500);
          });
        setErreurCache(null);
        setScopePret(`${utilisateurId}:${role}`);
      })
      .catch((error: unknown) => {
        if (!actif) return;
        if (error instanceof SQLCipherIndisponibleError) {
          setErreurCache(error.message);
          setScopePret(`${utilisateurId}:${role}`);
          return;
        }
        const message =
          error instanceof Error
            ? error.message
            : "Le cache local n’a pas pu être ouvert.";
        setErreurCache(message);
        console.error("Erreur d’ouverture du cache local :", error);
        setScopePret(`${utilisateurId}:${role}`);
      });

    return () => {
      actif = false;
      if (minuterie) clearTimeout(minuterie);
      desabonner?.();
    };
  }, [
    profilLoading,
    queryClient,
    role,
    setDerniereSynchronisation,
    setErreurCache,
    utilisateurId,
  ]);

  if (!pret) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: couleurs.arrierePlan,
        }}
      >
        <ActivityIndicator color={couleurs.primaire} />
      </View>
    );
  }

  return children;
}
