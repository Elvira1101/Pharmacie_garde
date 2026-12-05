import { useRouter } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton, Texte } from "@/components/ui";
import { useTheme } from "@/theme";

/** Écran de garde-fou : cette route ne confirme jamais un paiement. */
export function EcranPaiementConfirme() {
  const { couleurs, espacements, rayons } = useTheme();
  const router = useRouter();

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={{ flex: 1, backgroundColor: couleurs.arrierePlan }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: espacements.l,
          gap: espacements.l,
        }}
      >
        {/* Titre et message de statut */}
        <View style={{ gap: espacements.m }}>
          <Texte
            variante="titre1"
            poids="gras"
            accessibilityRole="header"
            style={{ fontSize: 28, lineHeight: 36 }}
          >
            Paiement non confirmé
          </Texte>

          <Texte variante="corps" couleur="texteSecondaire">
            Aucun prestataire n’est intégré à l’application. Cette page ne
            confirme aucune transaction : ne considérez pas ce paiement comme
            effectué.
          </Texte>
        </View>

        {/* Carte récapitulative teintée */}
        <View
          style={{
            backgroundColor: couleurs.surfaceSecondaire,
            borderWidth: 1,
            borderColor: couleurs.bordure,
            borderRadius: rayons.grand,
            padding: espacements.m + espacements.xs,
            gap: espacements.s,
          }}
        >
          <Texte variante="corps" poids="gras" couleur="texteSecondaire">
            Aucun paiement n’a été validé côté serveur.
          </Texte>
        </View>

        {/* Bouton principal + lien de retour au paiement */}
        <View style={{ gap: espacements.m }}>
          <Bouton
            libelle="Retour à l’accueil"
            onPress={() => router.dismissTo("/accueil")}
            style={{ minHeight: 56, borderRadius: rayons.grand }}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Revenir à l'écran de paiement"
            hitSlop={espacements.s}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/paiement")
            }
            style={{
              alignSelf: "center",
              minHeight: espacements.xxl,
              justifyContent: "center",
            }}
          >
            <Texte variante="secondaire" poids="semiGras" couleur="primaire">
              Revenir au paiement
            </Texte>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
