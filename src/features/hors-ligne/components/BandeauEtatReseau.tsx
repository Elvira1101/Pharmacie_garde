import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Animated, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Texte } from "@/components/ui";
import { useTheme } from "@/theme";

import { useEtatHorsLigne } from "../store/useEtatHorsLigne";

export function BandeauEtatReseau() {
  const { couleurs, espacements, rayons } = useTheme();
  const connexion = useEtatHorsLigne((state) => state.connexion);
  const synchronisation = useEtatHorsLigne((state) => state.synchronisation);
  const erreurCache = useEtatHorsLigne((state) => state.erreurCache);
  const [translateY] = useState(() => new Animated.Value(-72));
  const [opacite] = useState(() => new Animated.Value(0));

  const visible =
    connexion === "HORS_LIGNE" ||
    synchronisation === "EN_COURS" ||
    synchronisation === "ERREUR" ||
    synchronisation === "TERMINEE" ||
    Boolean(erreurCache);

  const message =
    connexion === "HORS_LIGNE"
      ? "Vous êtes hors ligne. Les données proviennent de la dernière synchronisation."
      : synchronisation === "EN_COURS"
        ? "Connexion rétablie. Synchronisation en cours..."
        : synchronisation === "ERREUR"
          ? "Certaines opérations n’ont pas pu être synchronisées."
          : erreurCache
            ? erreurCache
            : "Synchronisation terminée. Vos données sont à jour.";

  const fond =
    connexion === "HORS_LIGNE"
      ? couleurs.avertissementConteneur
      : erreurCache
        ? couleurs.avertissementConteneur
        : synchronisation === "ERREUR"
          ? couleurs.erreurConteneur
          : synchronisation === "TERMINEE"
            ? couleurs.succes
            : couleurs.primaireConteneur;
  const couleurTexte =
    connexion === "HORS_LIGNE"
      ? couleurs.avertissementTexte
      : erreurCache
        ? couleurs.avertissementTexte
        : synchronisation === "ERREUR" || synchronisation === "TERMINEE"
          ? couleurs.surPrimaire
          : couleurs.primaire;
  const icone =
    connexion === "HORS_LIGNE"
      ? "cloud-offline-outline"
      : synchronisation === "EN_COURS"
        ? "sync-outline"
        : synchronisation === "ERREUR"
          ? "alert-circle-outline"
          : erreurCache
            ? "alert-circle-outline"
            : "checkmark-circle-outline";

  useEffect(() => {
    let masquage: ReturnType<typeof setTimeout> | undefined;
    const animation = Animated.parallel([
      Animated.timing(translateY, {
        toValue: visible ? 0 : -72,
        duration: visible ? 220 : 180,
        useNativeDriver: true,
      }),
      Animated.timing(opacite, {
        toValue: visible ? 1 : 0,
        duration: visible ? 220 : 180,
        useNativeDriver: true,
      }),
    ]);

    animation.start();
    if (synchronisation === "TERMINEE") {
      masquage = setTimeout(() => {
        useEtatHorsLigne.getState().setSynchronisation("REPOS");
      }, 3500);
    }

    return () => {
      animation.stop();
      if (masquage) clearTimeout(masquage);
    };
  }, [opacite, synchronisation, translateY, visible]);

  if (!visible) return null;

  return (
    <SafeAreaView
      edges={["top"]}
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
      }}
    >
      <Animated.View
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={{
          marginHorizontal: espacements.m,
          marginTop: espacements.xs,
          paddingHorizontal: espacements.m,
          paddingVertical: espacements.s,
          borderRadius: rayons.moyen,
          backgroundColor: fond,
          flexDirection: "row",
          alignItems: "center",
          gap: espacements.s,
          opacity: opacite,
          transform: [{ translateY }],
        }}
      >
        <Ionicons name={icone} size={18} color={couleurTexte} />
        <View style={{ flex: 1 }}>
          <Texte
            variante="legende"
            poids="semiGras"
            style={{ color: couleurTexte }}
          >
            {message}
          </Texte>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}
