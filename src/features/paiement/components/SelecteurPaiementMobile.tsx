import { Ionicons } from "@expo/vector-icons";
import { Pressable, View } from "react-native";

import { Texte } from "@/components/ui";
import { useTheme } from "@/theme";

import { OPERATEURS_MOBILES, type CodeOperateur } from "../data/operateurs";

export type SelecteurPaiementMobileProps = {
  valeur: CodeOperateur;
  onChange: (code: CodeOperateur) => void;
};

/** Aperçu des prestataires envisagés, sans initiation de paiement. */
export function SelecteurPaiementMobile({
  valeur,
  onChange,
}: SelecteurPaiementMobileProps) {
  const { couleurs, espacements, rayons } = useTheme();

  return (
    <View style={{ gap: espacements.s + espacements.xs }}>
      {/* En-tête de section */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Texte variante="corps" poids="gras">
          Prestataires envisagés
        </Texte>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: espacements.xs,
          }}
        >
          <Ionicons
            name="information-circle-outline"
            size={14}
            color={couleurs.primaire}
          />
          <Texte variante="legende" poids="semiGras" couleur="primaire">
            Non intégrés
          </Texte>
        </View>
      </View>

      {/* Cartes radio des opérateurs */}
      <View
        accessibilityRole="radiogroup"
        style={{ gap: espacements.s + espacements.xs }}
      >
        {OPERATEURS_MOBILES.map((operateur) => {
          const selectionne = operateur.code === valeur;
          const estMtn = operateur.code === "mtn";

          return (
            <Pressable
              key={operateur.code}
              accessibilityRole="radio"
              accessibilityLabel={`${operateur.nom}, ${operateur.sousTitre}`}
              accessibilityState={{ selected: selectionne }}
              onPress={() => onChange(operateur.code)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: espacements.m - espacements.xs,
                padding: espacements.m,
                borderRadius: rayons.grand,
                backgroundColor: couleurs.surface,
                borderWidth: selectionne ? 2 : 1,
                borderColor: selectionne ? couleurs.primaire : couleurs.bordure,
              }}
            >
              {/* Pastille de marque */}
              <View
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: rayons.complet,
                  backgroundColor: estMtn
                    ? couleurs.momoJaune
                    : couleurs.orangeMoney,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {estMtn ? (
                  <Texte
                    variante="legende"
                    poids="gras"
                    couleur="momoTexte"
                    style={{ fontSize: 13 }}
                  >
                    MoMo
                  </Texte>
                ) : (
                  <Ionicons
                    name="cash-outline"
                    size={22}
                    color={couleurs.surPrimaire}
                  />
                )}
              </View>

              {/* Libellés */}
              <View style={{ flex: 1, gap: 2 }}>
                <Texte variante="corps" poids="gras">
                  {operateur.nom}
                </Texte>
                <Texte variante="legende" couleur="texteSecondaire">
                  {operateur.sousTitre}
                </Texte>
              </View>

              {/* Indicateur radio */}
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: rayons.complet,
                  backgroundColor: selectionne
                    ? couleurs.primaire
                    : couleurs.surfaceSecondaire,
                  borderWidth: selectionne ? 0 : 1,
                  borderColor: couleurs.bordure,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {selectionne ? (
                  <Ionicons
                    name="checkmark"
                    size={15}
                    color={couleurs.surPrimaire}
                  />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
