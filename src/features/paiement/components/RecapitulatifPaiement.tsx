import { MaterialCommunityIcons } from "@expo/vector-icons";
import { View } from "react-native";

import { Badge, Texte } from "@/components/ui";
import { useTheme } from "@/theme";

export type RecapitulatifPaiementProps = {
  nomPharmacie: string;
  medicament: string;
  quantite: string;
};

/** Carte récapitulative de la réservation avant l'intégration du paiement. */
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
              À confirmer
            </Texte>
          </View>
        </View>
      </View>

      <View style={{ height: 1, backgroundColor: couleurs.bordure }} />

      {/* Aucun montant client ne sert de source de vérité. */}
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
            MONTANT À CONFIRMER
          </Texte>
          <Texte variante="legende" couleur="texteSecondaire">
            Calcul serveur requis
          </Texte>
        </View>

        <View style={{ flexDirection: "row", alignItems: "baseline" }}>
          <Texte
            variante="titre1"
            poids="gras"
            couleur="primaire"
            style={{ fontSize: 28, lineHeight: 34 }}
          >
            À confirmer
          </Texte>
        </View>
      </View>
    </View>
  );
}
