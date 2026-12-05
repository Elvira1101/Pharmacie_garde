import { Ionicons } from "@expo/vector-icons";
import { Modal, View } from "react-native";

import { Badge, Bouton, Texte } from "@/components/ui";
import { useTheme } from "@/theme";

import type { DonneesInscription } from "../schemas/authSchemas";

export type ConfirmationInscriptionProps = {
  donnees: DonneesInscription | null;
  sessionActive: boolean;
  onContinuer: () => void;
};

/** Fenêtre de confirmation ergonomique affichée dès la création du compte. */
export function ConfirmationInscription({
  donnees,
  sessionActive,
  onContinuer,
}: ConfirmationInscriptionProps) {
  const { couleurs, espacements, rayons } = useTheme();

  if (!donnees) return null;

  const nomCourt = donnees.nom.trim();

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onContinuer}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: couleurs.voile,
          justifyContent: "center",
          padding: espacements.l,
        }}
      >
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: couleurs.surface,
            borderRadius: rayons.grand + espacements.xs,
            borderWidth: 1,
            borderColor: couleurs.bordure,
            padding: espacements.l,
            gap: espacements.m,
            alignItems: "center",
            boxShadow: "0 20px 44px rgba(15, 23, 42, 0.24)",
          }}
        >
          {/* Double anneau icône de succès */}
          <View
            style={{
              width: 76,
              height: 76,
              borderRadius: rayons.complet,
              backgroundColor: couleurs.primaireConteneur,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View
              style={{
                width: 54,
                height: 54,
                borderRadius: rayons.complet,
                backgroundColor: couleurs.primaire,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons
                name="checkmark"
                size={30}
                color={couleurs.surPrimaire}
              />
            </View>
          </View>

          <Badge
            icone={sessionActive ? "shield-checkmark" : "time-outline"}
            libelle={
              sessionActive
                ? "Compte créé avec succès"
                : "Compte créé · confirmation requise"
            }
          />

          {/* Message d'accueil personnalisé */}
          <View style={{ gap: espacements.xs, alignItems: "center" }}>
            <Texte
              variante="titre1"
              poids="gras"
              accessibilityRole="header"
              style={{ textAlign: "center" }}
            >
              {`Bienvenue, ${nomCourt} !`}
            </Texte>

            <Texte
              variante="secondaire"
              couleur="texteSecondaire"
              style={{ textAlign: "center" }}
            >
              Vous pouvez dès à présent accéder à nos diverses pharmacies
            </Texte>
            {!sessionActive && (
              <Texte
                variante="legende"
                couleur="avertissementTexte"
                style={{ textAlign: "center" }}
              >
                Supabase a créé le compte, mais n’a pas ouvert de session.
                L’adresse email technique de ce compte ne peut pas recevoir de
                confirmation. La configuration d’authentification doit être
                ajustée avant de pouvoir se connecter.
              </Texte>
            )}
          </View>

          {/* Récapitulatif du compte créé */}
          <View
            style={{
              width: "100%",
              backgroundColor: couleurs.surfaceSecondaire,
              borderRadius: rayons.moyen,
              borderWidth: 1,
              borderColor: couleurs.bordure,
              padding: espacements.m,
              gap: espacements.s,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Texte variante="legende" couleur="texteSecondaire">
                Rôle d’accès
              </Texte>
              <Texte variante="legende" poids="semiGras">
                Attribué par le serveur
              </Texte>
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Texte variante="legende" couleur="texteSecondaire">
                Téléphone
              </Texte>
              <Texte variante="legende" poids="semiGras">
                {`+237 ${donnees.telephone}`}
              </Texte>
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Texte variante="legende" couleur="texteSecondaire">
                Statut de session
              </Texte>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: espacements.xs,
                }}
              >
                <View
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: rayons.complet,
                    backgroundColor: sessionActive
                      ? couleurs.succes
                      : couleurs.avertissement,
                  }}
                />
                <Texte
                  variante="legende"
                  poids="semiGras"
                  couleur={sessionActive ? "primaire" : "avertissementTexte"}
                >
                  {sessionActive ? "Connectée" : "En attente"}
                </Texte>
              </View>
            </View>
          </View>

          {/* Bouton principal */}
          <View style={{ width: "100%", paddingTop: espacements.xs }}>
            <Bouton
              libelle={
                sessionActive
                  ? "Accéder aux pharmacies"
                  : "Retour à la connexion"
              }
              iconeDroite={sessionActive ? "arrow-forward" : "log-in-outline"}
              onPress={onContinuer}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
