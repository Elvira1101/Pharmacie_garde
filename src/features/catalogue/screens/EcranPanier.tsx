import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useRef } from "react";
import { Alert, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton, Texte } from "@/components/ui";
import { useTheme } from "@/theme";

import { creerReservation } from "../services/catalogueService";
import { usePanierStore, type LignePanier } from "../store/panier";
import { calculerTotalPanier } from "../utils/panier";

function formaterFCFA(montant: number): string {
  return `${new Intl.NumberFormat("fr-CM", {
    maximumFractionDigits: 0,
  }).format(montant)} FCFA`;
}

function cleIdempotence(): string {
  return `res-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;
}

function LigneArticle({
  ligne,
  onQuantite,
  onRetirer,
}: {
  ligne: LignePanier;
  onQuantite: (quantite: number) => void;
  onRetirer: () => void;
}) {
  const { couleurs, espacements, rayons } = useTheme();

  return (
    <View
      style={{
        padding: espacements.m,
        gap: espacements.s,
        borderRadius: rayons.grand,
        borderWidth: 1,
        borderColor: couleurs.bordure,
        backgroundColor: couleurs.surface,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: espacements.s,
        }}
      >
        <View style={{ flex: 1, gap: espacements.xs }}>
          <Texte variante="secondaire" poids="semiGras">
            {ligne.nom}
          </Texte>
          <Texte variante="legende" couleur="texteSecondaire">
            {[ligne.dosage, ligne.forme].filter(Boolean).join(" · ")}
          </Texte>
          <Texte variante="legende" couleur="texteSecondaire">
            {formaterFCFA(ligne.prixUnitaire)} l’unité
          </Texte>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Retirer ${ligne.nom} du panier`}
          hitSlop={8}
          onPress={onRetirer}
        >
          <Ionicons name="trash-outline" size={20} color={couleurs.erreur} />
        </Pressable>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: espacements.s,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Diminuer la quantité de ${ligne.nom}`}
            hitSlop={8}
            onPress={() => onQuantite(ligne.quantite - 1)}
          >
            <Ionicons
              name="remove-circle-outline"
              size={26}
              color={couleurs.primaire}
            />
          </Pressable>
          <Texte variante="corps" poids="semiGras">
            {ligne.quantite}
          </Texte>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Augmenter la quantité de ${ligne.nom}`}
            accessibilityState={{
              disabled: ligne.quantite >= ligne.stockDisponible,
            }}
            disabled={ligne.quantite >= ligne.stockDisponible}
            hitSlop={8}
            onPress={() => onQuantite(ligne.quantite + 1)}
            style={{
              opacity: ligne.quantite >= ligne.stockDisponible ? 0.45 : 1,
            }}
          >
            <Ionicons
              name="add-circle-outline"
              size={26}
              color={couleurs.primaire}
            />
          </Pressable>
        </View>
        <Texte variante="secondaire" poids="gras">
          {formaterFCFA(ligne.prixUnitaire * ligne.quantite)}
        </Texte>
      </View>
      <Texte variante="legende" couleur="texteSecondaire">
        Le stock sera vérifié à nouveau avant la confirmation.
      </Texte>
    </View>
  );
}

export function EcranPanier() {
  const { couleurs, espacements } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const lignes = usePanierStore((state) => state.lignes);
  const vider = usePanierStore((state) => state.vider);
  const retirer = usePanierStore((state) => state.retirer);
  const modifierQuantite = usePanierStore((state) => state.modifierQuantite);
  const lignesListe = Object.values(lignes);
  const cleCourante = useRef<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      if (lignesListe.length === 0 || !lignesListe[0]) {
        throw new Error("Le panier est vide.");
      }
      cleCourante.current ??= cleIdempotence();
      return creerReservation(
        lignesListe[0].pharmacieId,
        lignesListe,
        cleCourante.current,
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["reservations"] });
      vider();
      cleCourante.current = null;
      Alert.alert(
        "Réservation enregistrée",
        "La demande a été enregistrée et transmise à la pharmacie. Le montant et le stock ont été vérifiés par Supabase. Vous verrez sa confirmation dans « Mes réservations ».",
        [
          {
            text: "Voir mes réservations",
            onPress: () => router.replace("/mes-reservations"),
          },
        ],
      );
    },
    onError: (error) => {
      Alert.alert(
        "Réservation impossible",
        error instanceof Error ? error.message : "Une erreur est survenue.",
      );
    },
  });

  let total = 0;
  let erreurTotal: string | null = null;
  try {
    total = calculerTotalPanier(
      lignesListe.map((ligne) => ({
        prixUnitaire: ligne.prixUnitaire,
        quantite: ligne.quantite,
        stockDisponible: ligne.stockDisponible,
      })),
    );
  } catch (error) {
    erreurTotal =
      error instanceof Error ? error.message : "Le panier contient une erreur.";
  }

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={{ flex: 1, backgroundColor: couleurs.arrierePlan }}
    >
      <ScrollView
        contentContainerStyle={{
          padding: espacements.m,
          gap: espacements.m,
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: espacements.xs }}>
          <Texte variante="titre1" poids="gras">
            Votre panier
          </Texte>
          {lignesListe[0] ? (
            <Texte variante="secondaire" couleur="texteSecondaire">
              {lignesListe[0].pharmacieNom}
            </Texte>
          ) : null}
        </View>

        {lignesListe.length === 0 ? (
          <View
            style={{ flex: 1, justifyContent: "center", gap: espacements.m }}
          >
            <Texte variante="titre2" poids="semiGras">
              Votre panier est vide
            </Texte>
            <Texte variante="secondaire" couleur="texteSecondaire">
              Choisissez une offre réellement disponible dans le catalogue.
            </Texte>
            <Bouton
              libelle="Parcourir le catalogue"
              icone="medkit-outline"
              onPress={() => router.replace("/catalogue")}
            />
          </View>
        ) : (
          <>
            {lignesListe.map((ligne) => (
              <LigneArticle
                key={ligne.offreId}
                ligne={ligne}
                onQuantite={(quantite) => {
                  if (quantite < 1) {
                    retirer(ligne.offreId);
                    return;
                  }
                  const erreur = modifierQuantite(ligne.offreId, quantite);
                  if (erreur) Alert.alert("Quantité non modifiée", erreur);
                }}
                onRetirer={() => retirer(ligne.offreId)}
              />
            ))}

            <View
              style={{
                padding: espacements.m,
                gap: espacements.s,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: couleurs.bordure,
                backgroundColor: couleurs.surface,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  gap: espacements.s,
                }}
              >
                <Texte variante="secondaire" poids="semiGras">
                  Total indicatif
                </Texte>
                <Texte variante="titre2" poids="gras" couleur="primaire">
                  {formaterFCFA(total)}
                </Texte>
              </View>
              <Texte variante="legende" couleur="texteSecondaire">
                Le total définitif est recalculé par PostgreSQL à partir des
                prix et des quantités enregistrés.
              </Texte>
            </View>

            {erreurTotal ? (
              <Texte variante="legende" couleur="erreur">
                {erreurTotal}
              </Texte>
            ) : null}

            <Bouton
              libelle={
                mutation.isPending
                  ? "Vérification et réservation…"
                  : "Confirmer la réservation"
              }
              icone="lock-closed-outline"
              desactive={
                mutation.isPending ||
                Boolean(erreurTotal) ||
                lignesListe.length === 0
              }
              onPress={() => mutation.mutate()}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continuer les achats"
              onPress={() => router.replace("/catalogue")}
              style={{ alignItems: "center", paddingVertical: espacements.s }}
            >
              <Texte variante="secondaire" poids="semiGras" couleur="primaire">
                Ajouter d’autres médicaments
              </Texte>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
