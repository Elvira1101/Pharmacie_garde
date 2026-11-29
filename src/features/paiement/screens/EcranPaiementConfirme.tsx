import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton, Texte } from "@/components/ui";
import { pharmaciesService } from "@/features/pharmacies";
import { useTheme } from "@/theme";

import {
  MEDICAMENT_PAR_DEFAUT,
  MONTANT_RESERVATION_FCFA,
  QUANTITE_PAR_DEFAUT,
} from "../data/operateurs";

/** Écran 8 — Confirmation de fin de parcours : « Paiement simulé terminé ». */
export function EcranPaiementConfirme() {
  const { couleurs, espacements, rayons } = useTheme();
  const router = useRouter();
  const { id, medicament, quantite } = useLocalSearchParams<{
    id?: string;
    medicament?: string;
    quantite?: string;
  }>();

  const pharmacie = pharmaciesService.obtenirPharmacieParId(id);
  const nomMedicament =
    medicament && medicament.trim().length > 0
      ? medicament
      : MEDICAMENT_PAR_DEFAUT;
  const quantiteAffichee =
    quantite && quantite.trim().length > 0 ? quantite : QUANTITE_PAR_DEFAUT;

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
        {/* Titre et message de confirmation */}
        <View style={{ gap: espacements.m }}>
          <Texte
            variante="titre1"
            poids="gras"
            accessibilityRole="header"
            style={{ fontSize: 28, lineHeight: 36 }}
          >
            Paiement simulé terminé
          </Texte>

          <Texte variante="corps" couleur="texteSecondaire">
            Votre parcours de réservation est terminé. Aucun paiement ni aucune
            réservation réelle ne sont effectués.
          </Texte>
        </View>

        {/* Carte récapitulative teintée */}
        <View
          style={{
            backgroundColor: couleurs.primaireConteneur,
            borderRadius: rayons.grand,
            padding: espacements.m + espacements.xs,
            gap: espacements.s,
          }}
        >
          <Texte variante="corps" poids="gras">
            {`${pharmacie.nom} (Bastos)`}
          </Texte>

          <Texte variante="secondaire" couleur="texteSecondaire">
            {`${nomMedicament} · ${quantiteAffichee}`}
          </Texte>

          <Texte variante="corps" poids="gras" couleur="primaire">
            {`${MONTANT_RESERVATION_FCFA} FCFA · montant simulé`}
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
