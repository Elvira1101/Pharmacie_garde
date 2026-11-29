import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EnteteAppOfficine } from "@/components/branding";
import { Bouton, Texte } from "@/components/ui";
import { pharmaciesService } from "@/features/pharmacies";
import { useTheme } from "@/theme";

import { BanniereSimulation } from "../components/BanniereSimulation";
import { RecapitulatifPaiement } from "../components/RecapitulatifPaiement";
import { SelecteurPaiementMobile } from "../components/SelecteurPaiementMobile";
import {
  MEDICAMENT_PAR_DEFAUT,
  MONTANT_RESERVATION_FCFA,
  QUANTITE_PAR_DEFAUT,
  type CodeOperateur,
} from "../data/operateurs";

/** Écran 7 — Paiement simulé de la réservation (MTN MoMo / Orange Money). */
export function EcranPaiement() {
  const { couleurs, espacements, rayons } = useTheme();
  const router = useRouter();
  const { id, medicament, quantite } = useLocalSearchParams<{
    id?: string;
    medicament?: string;
    quantite?: string;
  }>();

  const [operateur, setOperateur] = useState<CodeOperateur>("mtn");

  const pharmacie = pharmaciesService.obtenirPharmacieParId(id);
  const nomMedicament =
    medicament && medicament.trim().length > 0
      ? medicament
      : MEDICAMENT_PAR_DEFAUT;
  const quantiteAffichee =
    quantite && quantite.trim().length > 0 ? quantite : QUANTITE_PAR_DEFAUT;

  function retour() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.dismissTo("/accueil");
    }
  }

  function validerPaiement() {
    router.push({
      pathname: "/paiement-confirme",
      params: {
        id: pharmacie.id,
        medicament: nomMedicament,
        quantite: quantiteAffichee,
        operateur,
      },
    });
  }

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={{ flex: 1, backgroundColor: couleurs.arrierePlan }}
    >
      <EnteteAppOfficine titre="Détails Pharmacie" onRetour={retour} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: espacements.m,
          gap: espacements.m + espacements.xs,
        }}
      >
        {/* Barre locale : ‹ Retour | Paiement de la réservation */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: espacements.m,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retour au formulaire de réservation"
            hitSlop={espacements.s}
            onPress={retour}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 2,
              paddingVertical: espacements.xs,
            }}
          >
            <Ionicons name="chevron-back" size={20} color={couleurs.primaire} />
            <Texte variante="secondaire" poids="semiGras" couleur="primaire">
              Retour
            </Texte>
          </Pressable>

          <Texte
            variante="titre2"
            poids="gras"
            accessibilityRole="header"
            numberOfLines={1}
            style={{ flex: 1 }}
          >
            Paiement de la réservation
          </Texte>
        </View>

        {/* Bannière Mode démonstration / Simulation */}
        <BanniereSimulation />

        {/* Carte récapitulatif */}
        <RecapitulatifPaiement
          nomPharmacie={pharmacie.nom}
          medicament={nomMedicament}
          quantite={quantiteAffichee}
        />

        {/* Sélecteur MTN MoMo / Orange Money */}
        <SelecteurPaiementMobile valeur={operateur} onChange={setOperateur} />

        {/* Encart information USSD */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: espacements.s + espacements.xs,
            padding: espacements.m - espacements.xs,
            borderRadius: rayons.moyen,
            backgroundColor: couleurs.surfaceSecondaire,
            borderWidth: 1,
            borderColor: couleurs.bordure,
          }}
        >
          <Ionicons
            name="hand-left-outline"
            size={20}
            color={couleurs.primaire}
          />
          <Texte
            variante="legende"
            couleur="texteSecondaire"
            style={{ flex: 1 }}
          >
            Une invite USSD sera instantanément envoyée sur votre téléphone pour
            valider le code PIN.
          </Texte>
        </View>

        {/* Bouton principal + mention de certification */}
        <View style={{ gap: espacements.s + 2 }}>
          <Bouton
            libelle={`Payer ${MONTANT_RESERVATION_FCFA} FCFA`}
            icone="lock-closed"
            onPress={validerPaiement}
          />

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: espacements.xs + 2,
            }}
          >
            <Ionicons
              name="shield-checkmark-outline"
              size={14}
              color={couleurs.texteSecondaire}
            />
            <Texte
              variante="legende"
              couleur="texteSecondaire"
              style={{ textAlign: "center" }}
            >
              {"Paiement certifié par le Conseil de l’Ordre des Pharmaciens"}
            </Texte>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
