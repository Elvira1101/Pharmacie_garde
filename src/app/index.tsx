import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { useRouter } from "expo-router";

import { EcranOnboarding } from "@/features/onboarding";
import { useAuthStore } from "@/store/auth";
import { useTheme } from "@/theme";

export default function RouteOnboarding() {
  const router = useRouter();
  const { couleurs } = useTheme();
  const session = useAuthStore((state) => state.session);
  const profil = useAuthStore((state) => state.profil);
  const profilLoading = useAuthStore((state) => state.profilLoading);

  useEffect(() => {
    if (!session || profilLoading) return;

    if (profil?.type_utilisateur === "PATIENT" && profil.statut === "ACTIF") {
      router.replace("/(onglets)/accueil");
    } else if (
      profil?.type_utilisateur === "PHARMACIEN" &&
      profil.statut === "ACTIF"
    ) {
      router.replace("/pharmacien");
    } else if (
      profil?.type_utilisateur === "ADMIN" &&
      profil.statut === "ACTIF"
    ) {
      router.replace("/admin");
    } else {
      router.replace("/acces-refuse");
    }
  }, [profil, profilLoading, router, session]);

  if (!session) return <EcranOnboarding />;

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
