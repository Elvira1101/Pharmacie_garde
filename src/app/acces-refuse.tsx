import { useRouter } from "expo-router";
import { Alert, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton, Texte } from "@/components/ui";
import { useAuth } from "@/features/authentification/hooks/useAuth";
import { useAuthStore } from "@/store/auth";
import { useTheme } from "@/theme";

export default function RouteAccesRefuse() {
  const { couleurs, espacements } = useTheme();
  const { seDeconnecter, isLoading } = useAuth();
  const profil = useAuthStore((state) => state.profil);
  const profilErreur = useAuthStore((state) => state.profilErreur);
  const router = useRouter();
  const role = profil?.type_utilisateur;
  const explication = profilErreur
    ? `Le profil n’a pas pu être vérifié : ${profilErreur}`
    : profil && profil.statut !== "ACTIF"
      ? `Votre compte ${role === "PHARMACIEN" ? "pharmacien" : role === "ADMIN" ? "administrateur" : "patient"} est ${profil.statut.toLowerCase()}. Un administrateur doit le réactiver.`
      : role === "PHARMACIEN"
        ? "L’accès pharmacien doit être validé par un administrateur et associé à une pharmacie."
        : "Aucun espace n’est autorisé pour ce compte. Contactez un administrateur pour vérifier votre rôle et son statut.";

  async function quitterSession() {
    try {
      await seDeconnecter();
      router.replace("/bienvenue");
    } catch (error) {
      Alert.alert(
        "Déconnexion impossible",
        error instanceof Error ? error.message : "Erreur inattendue.",
      );
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: couleurs.arrierePlan }}>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          padding: espacements.l,
          gap: espacements.m,
        }}
      >
        <Texte variante="titre1" poids="gras">
          Accès non autorisé
        </Texte>
        <Texte variante="secondaire" couleur="texteSecondaire">
          {explication}
        </Texte>
        <Texte variante="legende" couleur="texteSecondaire">
          Les patients accèdent aux onglets Accueil, Pharmacies, Favoris et
          Profil. Les pharmaciens ont un espace séparé pour leurs stocks et les
          réservations de leurs pharmacies.
        </Texte>
        <Bouton
          libelle={isLoading ? "Déconnexion…" : "Se déconnecter"}
          desactive={isLoading}
          onPress={() => void quitterSession()}
        />
      </View>
    </SafeAreaView>
  );
}
