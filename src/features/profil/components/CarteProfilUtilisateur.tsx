import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";

import { Badge, Texte } from "@/components/ui";
import { useAuthStore } from "@/store/auth";
import { useTheme } from "@/theme";

const libellesRole = {
  PATIENT: "Patient",
  PHARMACIEN: "Pharmacien",
  ADMIN: "Administrateur",
} as const;

/** Carte d'identité basée sur le profil chargé depuis Supabase. */
export function CarteProfilUtilisateur() {
  const { couleurs, espacements, rayons } = useTheme();
  const profil = useAuthStore((state) => state.profil);
  const nomAffiche = [profil?.prenom, profil?.nom].filter(Boolean).join(" ");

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
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: espacements.m,
        }}
      >
        <View style={{ position: "relative" }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: rayons.complet,
              backgroundColor: couleurs.primaireConteneur,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="person" size={32} color={couleurs.primaire} />
          </View>
          <View
            style={{
              position: "absolute",
              bottom: -2,
              right: -2,
              width: 22,
              height: 22,
              borderRadius: rayons.complet,
              backgroundColor: couleurs.primaire,
              borderWidth: 2,
              borderColor: couleurs.surface,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="checkmark" size={12} color={couleurs.surPrimaire} />
          </View>
        </View>

        <View style={{ flex: 1, gap: espacements.xs }}>
          <Texte variante="titre2" poids="gras" numberOfLines={1}>
            {nomAffiche || "Compte utilisateur"}
          </Texte>
          {profil?.telephone ? (
            <Texte variante="legende" couleur="texteSecondaire">
              +{profil.telephone}
            </Texte>
          ) : null}
          <Badge
            icone="person-circle-outline"
            libelle={profil ? libellesRole[profil.type_utilisateur] : "Profil"}
          />
        </View>
      </View>

      {/* Bandeau Rôle officiel & Ville */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          padding: espacements.s + espacements.xs,
          borderRadius: rayons.moyen,
          backgroundColor: couleurs.surfaceSecondaire,
          gap: espacements.s,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: espacements.s,
            flex: 1,
          }}
        >
          <Ionicons name="medkit-outline" size={20} color={couleurs.primaire} />
          <View style={{ flex: 1 }}>
            <Texte variante="legende" couleur="texteSecondaire">
              État du compte
            </Texte>
            <Texte variante="secondaire" poids="semiGras" numberOfLines={1}>
              {profil?.statut === "ACTIF" ? "Actif" : "Non actif"}
            </Texte>
          </View>
        </View>
      </View>
    </View>
  );
}
