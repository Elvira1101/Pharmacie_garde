import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Alert, Pressable, ScrollView, Switch, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EnteteAppOfficine } from "@/components/branding";
import { Texte } from "@/components/ui";
import { useAuth } from "@/features/authentification/hooks/useAuth";
import { useTheme } from "@/theme";

import { BlocUrgencesProfil } from "../components/BlocUrgencesProfil";
import { CarteProfilUtilisateur } from "../components/CarteProfilUtilisateur";
import { LigneParametre } from "../components/LigneParametre";
import { useQuery } from "@tanstack/react-query";
import { listerFavoris } from "@/features/pharmacies/services/pharmaciesSupabaseService";
import { useAuthStore } from "@/store/auth";

/** Onglet 4 — Profil : compte certifié, activité, thème sombre en direct et urgences. */
export function EcranProfil() {
  const { couleurs, espacements, rayons, estSombre, basculerTheme } =
    useTheme();
  const router = useRouter();
  const patientId = useAuthStore((state) => state.session?.user.id);
  const favoris = useQuery({
    queryKey: ["favoris", patientId],
    queryFn: () => listerFavoris(patientId!),
    enabled: Boolean(patientId),
  });
  const { seDeconnecter, isLoading } = useAuth();

  const nombreFavoris = favoris.data?.length ?? 0;
  const resumeFavoris = favoris.isLoading
    ? "Chargement…"
    : favoris.isError
      ? "Indisponible"
      : nombreFavoris === 0
        ? "Aucune pharmacie enregistrée"
        : `${nombreFavoris} pharmacie(s) enregistrée(s)`;

  async function quitterCompte() {
    try {
      await seDeconnecter();
      router.replace("/connexion");
    } catch (error) {
      Alert.alert(
        "Déconnexion impossible",
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant la déconnexion.",
      );
    }
  }

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: couleurs.arrierePlan }}
    >
      <EnteteAppOfficine titre="Profil" surTitre="CAMEROUN URGENCE" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: espacements.m,
          gap: espacements.m + espacements.xs,
        }}
      >
        {/* Identité du compte */}
        <CarteProfilUtilisateur />

        {/* Activité du compte patient */}
        <View style={{ gap: espacements.s }}>
          <Texte
            variante="legende"
            poids="semiGras"
            couleur="texteSecondaire"
            style={{ letterSpacing: 0.5, paddingHorizontal: espacements.xs }}
          >
            ACTIVITÉ
          </Texte>

          <LigneParametre
            icone="bag-handle-outline"
            titre="Mes réservations"
            sousTitre="Consulter vos réservations"
            sousTitrePrimaire
            accent
            onPress={() => router.push("/mes-reservations")}
          />

          <LigneParametre
            icone="heart-outline"
            titre="Pharmacies favorites"
            sousTitre={resumeFavoris}
            accent
            onPress={() => router.replace("/favoris")}
          />
        </View>

        {/* Section Préférences Système */}
        <View style={{ gap: espacements.s }}>
          <Texte
            variante="legende"
            poids="semiGras"
            couleur="texteSecondaire"
            style={{ letterSpacing: 0.5, paddingHorizontal: espacements.xs }}
          >
            PRÉFÉRENCES SYSTÈME
          </Texte>

          <LigneParametre
            icone="language-outline"
            titre="Langue"
            valeurDroite="Français"
          />

          <LigneParametre
            icone={estSombre ? "sunny-outline" : "moon-outline"}
            titre="Thème sombre"
            sousTitre={estSombre ? "Mode sombre actif" : "Mode clair actif"}
            elementDroite={
              <Switch
                accessibilityLabel="Activer ou désactiver le thème sombre"
                value={estSombre}
                onValueChange={basculerTheme}
                trackColor={{
                  false: couleurs.bordure,
                  true: couleurs.primaire,
                }}
                thumbColor={couleurs.surface}
              />
            }
          />
        </View>

        {/* Section Assistance & Numéros d'urgence */}
        <BlocUrgencesProfil />

        {/* Déconnexion */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Se déconnecter"
          disabled={isLoading}
          onPress={() => void quitterCompte()}
          style={{
            minHeight: espacements.xxl,
            borderRadius: rayons.moyen,
            backgroundColor: couleurs.erreurConteneur,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: espacements.s,
          }}
        >
          <Ionicons name="log-out-outline" size={20} color={couleurs.erreur} />
          <Texte variante="corps" poids="semiGras" couleur="erreur">
            Se déconnecter
          </Texte>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
