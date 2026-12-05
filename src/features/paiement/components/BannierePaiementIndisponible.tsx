import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";

import { Texte } from "@/components/ui";
import { useTheme } from "@/theme";

/** Indique que le paiement ne peut pas être lancé sans prestataire intégré. */
export function BannierePaiementIndisponible() {
  const { couleurs, espacements, rayons } = useTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: espacements.s + espacements.xs,
        padding: espacements.m,
        borderRadius: rayons.grand,
        backgroundColor: couleurs.avertissementConteneur,
        borderWidth: 1,
        borderColor: couleurs.avertissementBadge,
        borderLeftWidth: 4,
        borderLeftColor: couleurs.avertissement,
      }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: rayons.complet,
          backgroundColor: couleurs.avertissementBadge,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons
          name="alert-circle-outline"
          size={17}
          color={couleurs.avertissementTexte}
        />
      </View>

      <View style={{ flex: 1, gap: espacements.xs }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            flexWrap: "wrap",
            gap: espacements.s,
          }}
        >
          <Texte
            variante="legende"
            poids="gras"
            couleur="avertissementTexte"
            style={{ letterSpacing: 0.4 }}
          >
            PAIEMENT INDISPONIBLE
          </Texte>

          <View
            style={{
              paddingHorizontal: espacements.s,
              paddingVertical: 2,
              borderRadius: rayons.complet,
              backgroundColor: couleurs.avertissementBadge,
            }}
          >
            <Texte
              variante="legende"
              poids="gras"
              couleur="avertissementTexte"
              style={{ fontSize: 10 }}
            >
              NON INTÉGRÉ
            </Texte>
          </View>
        </View>

        <Texte variante="legende" couleur="avertissementTexte">
          Aucun prestataire n’est connecté. Aucun paiement ne sera lancé ni
          confirmé depuis l’application.
        </Texte>
      </View>
    </View>
  );
}
