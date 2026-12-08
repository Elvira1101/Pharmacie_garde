import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Alert, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Badge, Bouton, Texte } from "@/components/ui";
import { useAuth } from "@/features/authentification/hooks/useAuth";
import { listerMesPharmacies } from "@/features/catalogue/services/catalogueService";
import { CarteProfilUtilisateur } from "@/features/profil/components/CarteProfilUtilisateur";
import { useTheme } from "@/theme";

export function EcranProfilPharmacien() {
  const { couleurs, espacements, rayons } = useTheme();
  const router = useRouter();
  const { seDeconnecter, isLoading } = useAuth();
  const pharmacies = useQuery({
    queryKey: ["pharmacien", "pharmacies"],
    queryFn: listerMesPharmacies,
  });
  const pharmaciesAssociees = pharmacies.data ?? [];

  async function quitterCompte() {
    try {
      await seDeconnecter();
      router.replace("/connexion");
    } catch (error) {
      Alert.alert(
        "Déconnexion impossible",
        error instanceof Error ? error.message : "Erreur inattendue.",
      );
    }
  }

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: couleurs.arrierePlan }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: espacements.m,
          paddingBottom: espacements.xl,
          gap: espacements.m,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: espacements.m,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retour à l’espace pharmacien"
            onPress={() => router.replace("/pharmacien")}
            hitSlop={8}
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={couleurs.textePrincipal}
            />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Texte variante="titre1" poids="gras">
              Mon profil pharmacien
            </Texte>
            <Texte variante="legende" couleur="texteSecondaire">
              Compte et pharmacies qui vous sont attribuées.
            </Texte>
          </View>
        </View>

        <CarteProfilUtilisateur />

        <View style={{ gap: espacements.s }}>
          <Texte
            variante="legende"
            poids="semiGras"
            couleur="texteSecondaire"
            style={{ letterSpacing: 0.5, paddingHorizontal: espacements.xs }}
          >
            MES PHARMACIES
          </Texte>

          {pharmacies.isLoading ? (
            <View
              style={{
                minHeight: 88,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Texte variante="legende" couleur="texteSecondaire">
                Chargement des pharmacies…
              </Texte>
            </View>
          ) : pharmacies.isError ? (
            <View
              style={{
                padding: espacements.m,
                gap: espacements.s,
                borderRadius: rayons.moyen,
                backgroundColor: couleurs.surface,
              }}
            >
              <Texte variante="legende" couleur="erreur">
                {pharmacies.error instanceof Error
                  ? pharmacies.error.message
                  : "Les pharmacies associées sont indisponibles."}
              </Texte>
              <Bouton
                type="secondaire"
                libelle="Réessayer"
                onPress={() => void pharmacies.refetch()}
              />
            </View>
          ) : pharmaciesAssociees.length === 0 ? (
            <View
              style={{
                padding: espacements.m,
                gap: espacements.xs,
                borderRadius: rayons.moyen,
                backgroundColor: couleurs.surface,
              }}
            >
              <Texte variante="secondaire" poids="semiGras">
                Aucune pharmacie attribuée
              </Texte>
              <Texte variante="legende" couleur="texteSecondaire">
                Un administrateur doit associer votre compte à une pharmacie.
              </Texte>
            </View>
          ) : (
            pharmaciesAssociees.map((pharmacie) => (
              <View
                key={pharmacie.id}
                style={{
                  padding: espacements.m,
                  gap: espacements.s,
                  borderRadius: rayons.moyen,
                  borderWidth: 1,
                  borderColor: couleurs.bordure,
                  backgroundColor: couleurs.surface,
                }}
              >
                <Texte variante="secondaire" poids="semiGras">
                  {pharmacie.nom}
                </Texte>
                <Badge
                  icone="medkit-outline"
                  libelle={`Statut : ${pharmacie.statut}`}
                />
              </View>
            ))
          )}
        </View>

        <Bouton
          type="secondaire"
          icone="log-out-outline"
          libelle={isLoading ? "Déconnexion…" : "Se déconnecter"}
          desactive={isLoading}
          onPress={() => void quitterCompte()}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
