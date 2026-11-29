import { MaterialCommunityIcons } from "@expo/vector-icons";
import { View } from "react-native";

import { Badge, Texte } from "@/components/ui";
import { useTheme } from "@/theme";

import { MONTANT_RESERVATION_FCFA } from "../data/operateurs";

export type RecapitulatifPaiementProps = {
  nomPharmacie: string;
  medicament: string;
  quantite: string;
};

/** Carte récapitulative de la réservation avant paiement simulé. */
export function RecapitulatifPaiement({
  nomPharmacie,
  medicament,
  quantite,
}: RecapitulatifPaiementProps) {
  const { couleurs, espacements, rayons } = useTheme();

  return (
    <View
      style={{
        backgroundColor: couleurs.surface,
        borderRadius: rayons.grand,
        borderWidth: 1,
        borderColor: couleurs.bordure,
        padding: espacements.m,
        gap: espacements.m,
      }}
    >
      {/* En-tête : Récapitulatif + badge EN GARDE CE SOIR */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: espacements.s,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: espacements.s,
          }}
        >
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: rayons.petit + 2,
              backgroundColor: couleurs.surfaceSecondaire,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialCommunityIcons
              name="pill"
              size={16}
              color={couleurs.primaire}
            />
          </View>
          <Texte
            variante="legende"
            poids="semiGras"
            couleur="texteSecondaire"
            style={{ letterSpacing: 0.5 }}
          >
            RÉCAPITULATIF
          </Texte>
        </View>

        <Badge libelle="EN GARDE CE SOIR" />
      </View>

      {/* Lignes de détail */}
      <View style={{ gap: espacements.s + 2 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: espacements.s,
          }}
        >
          <Texte variante="secondaire" couleur="texteSecondaire">
            Pharmacie
          </Texte>
          <Texte
            variante="secondaire"
            poids="gras"
            numberOfLines={1}
            style={{ flex: 1, textAlign: "right" }}
          >
            {`${nomPharmacie} (Bastos)`}
          </Texte>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: espacements.s,
          }}
        >
          <Texte variante="secondaire" couleur="texteSecondaire">
            Médicament réservé
          </Texte>
          <Texte
            variante="secondaire"
            poids="gras"
            numberOfLines={1}
            style={{ flex: 1, textAlign: "right" }}
          >
            {`${medicament} (${quantite})`}
          </Texte>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: espacements.s,
          }}
        >
          <Texte variante="secondaire" couleur="texteSecondaire">
            Frais de garde
          </Texte>
          <View
            style={{
              paddingHorizontal: espacements.s,
              paddingVertical: 2,
              borderRadius: rayons.petit,
              backgroundColor: couleurs.primaireConteneur,
            }}
          >
            <Texte variante="legende" poids="semiGras" couleur="primaire">
              Frais inclus
            </Texte>
          </View>
        </View>
      </View>

      <View style={{ height: 1, backgroundColor: couleurs.bordure }} />

      {/* Montant total */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
        }}
      >
        <View>
          <Texte
            variante="legende"
            poids="semiGras"
            couleur="texteSecondaire"
            style={{ letterSpacing: 0.4 }}
          >
            MONTANT TOTAL
          </Texte>
          <Texte variante="legende" couleur="texteSecondaire">
            TVA comprise
          </Texte>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "baseline",
            gap: espacements.xs,
          }}
        >
          <Texte
            variante="titre1"
            poids="gras"
            couleur="primaire"
            style={{ fontSize: 28, lineHeight: 34 }}
          >
            {MONTANT_RESERVATION_FCFA}
          </Texte>
          <Texte variante="corps" poids="semiGras" couleur="primaire">
            FCFA
          </Texte>
        </View>
      </View>
    </View>
  );
}
