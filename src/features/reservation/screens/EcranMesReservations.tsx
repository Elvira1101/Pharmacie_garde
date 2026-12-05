import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton, Texte } from "@/components/ui";
import {
  annulerReservationPatient,
  listerDetailsReservation,
  listerReservationsPatient,
} from "@/features/catalogue/services/catalogueService";
import { useAuthStore } from "@/store/auth";
import { useTheme } from "@/theme";

const libellesStatut = {
  EN_ATTENTE: "En attente de confirmation",
  CONFIRMEE: "Confirmée",
  PRETE: "Prête au retrait",
  RECUPEREE: "Remise",
  ANNULEE: "Annulée",
  REFUSEE: "Refusée",
  EXPIREE: "Expirée",
} as const;

function formaterFCFA(montant: number): string {
  return `${new Intl.NumberFormat("fr-CM", { maximumFractionDigits: 0 }).format(montant)} FCFA`;
}

export function EcranMesReservations() {
  const { couleurs, espacements, rayons } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const patientId = useAuthStore((state) => state.session?.user.id);
  const [reservationOuverte, setReservationOuverte] = useState<string | null>(
    null,
  );

  const reservations = useQuery({
    queryKey: ["reservations", patientId],
    queryFn: () => listerReservationsPatient(patientId!),
    enabled: Boolean(patientId),
    refetchInterval: 15_000,
    refetchOnMount: "always",
  });
  const details = useQuery({
    queryKey: ["reservations", reservationOuverte, "details"],
    queryFn: () => listerDetailsReservation(reservationOuverte!),
    enabled: Boolean(reservationOuverte),
  });
  const annulation = useMutation({
    mutationFn: annulerReservationPatient,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["reservations", patientId] }),
    onError: (error) =>
      Alert.alert(
        "Annulation impossible",
        error instanceof Error ? error.message : "Une erreur est survenue.",
      ),
  });

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: couleurs.arrierePlan }}
    >
      {reservations.isLoading ? (
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator size="large" color={couleurs.primaire} />
        </View>
      ) : reservations.isError ? (
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            padding: espacements.m,
            gap: espacements.m,
          }}
        >
          <Texte variante="titre2" poids="gras">
            Réservations indisponibles
          </Texte>
          <Texte variante="secondaire" couleur="erreur">
            {reservations.error instanceof Error
              ? reservations.error.message
              : "Une erreur est survenue."}
          </Texte>
          <Bouton
            libelle="Réessayer"
            onPress={() => void reservations.refetch()}
          />
        </View>
      ) : (
        <FlatList
          data={reservations.data ?? []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            padding: espacements.m,
            gap: espacements.s,
            flexGrow: 1,
          }}
          ListHeaderComponent={
            <View style={{ paddingBottom: espacements.m, gap: espacements.xs }}>
              <Texte variante="titre1" poids="gras">
                Mes réservations
              </Texte>
              <Texte variante="secondaire" couleur="texteSecondaire">
                Les statuts et montants sont lus depuis Supabase.
              </Texte>
            </View>
          }
          ListEmptyComponent={
            <View
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
                gap: espacements.m,
              }}
            >
              <Texte variante="titre2" poids="semiGras">
                Aucune réservation
              </Texte>
              <Bouton
                libelle="Parcourir le catalogue"
                onPress={() => router.replace("/catalogue")}
              />
            </View>
          }
          renderItem={({ item }) => {
            const ouverte = reservationOuverte === item.id;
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
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: ouverte }}
                  onPress={() =>
                    setReservationOuverte(ouverte ? null : item.id)
                  }
                  style={{ gap: espacements.xs }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      gap: espacements.s,
                    }}
                  >
                    <Texte variante="secondaire" poids="semiGras">
                      {item.numero_reservation}
                    </Texte>
                    <Texte variante="legende" couleur="primaire">
                      {libellesStatut[item.statut]}
                    </Texte>
                  </View>
                  <Texte variante="legende" couleur="texteSecondaire">
                    {new Date(item.date_reservation).toLocaleString("fr-CM")}
                  </Texte>
                  <Texte variante="secondaire" poids="gras">
                    {formaterFCFA(item.montant_total)}
                  </Texte>
                </Pressable>

                {ouverte ? (
                  <View
                    style={{ paddingTop: espacements.s, gap: espacements.s }}
                  >
                    {details.isLoading ? (
                      <ActivityIndicator color={couleurs.primaire} />
                    ) : details.isError ? (
                      <Texte variante="legende" couleur="erreur">
                        {details.error instanceof Error
                          ? details.error.message
                          : "Les détails ne sont pas disponibles."}
                      </Texte>
                    ) : (
                      (details.data ?? []).map((ligne) => (
                        <View key={ligne.id} style={{ gap: 2 }}>
                          <Texte variante="legende" poids="semiGras">
                            {ligne.stock.medicament.nom}
                            {[
                              ligne.stock.medicament.dosage,
                              ligne.stock.medicament.forme,
                            ]
                              .filter(Boolean)
                              .map((valeur) => ` · ${valeur}`)
                              .join("")}
                          </Texte>
                          <Texte variante="legende" couleur="texteSecondaire">
                            {ligne.quantite} ×{" "}
                            {formaterFCFA(ligne.prix_unitaire)} ={" "}
                            {formaterFCFA(ligne.sous_total)}
                          </Texte>
                        </View>
                      ))
                    )}
                  </View>
                ) : null}

                {item.statut === "EN_ATTENTE" ? (
                  <Bouton
                    type="secondaire"
                    libelle={
                      annulation.isPending
                        ? "Annulation…"
                        : "Annuler la réservation"
                    }
                    desactive={annulation.isPending}
                    onPress={() => annulation.mutate(item.id)}
                  />
                ) : null}
              </View>
            );
          }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}
