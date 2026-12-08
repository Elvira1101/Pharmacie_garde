import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  Switch,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton, ChampSaisie, Texte } from "@/components/ui";
import {
  changerStatutReservation,
  enregistrerOffre,
  listerCatalogueCentral,
  listerDetailsReservation,
  listerOffresGestion,
  listerMesPharmacies,
  listerReservationsPharmacie,
} from "@/features/catalogue/services/catalogueService";
import type {
  Medicament,
  Offre,
  Reservation,
} from "@/features/catalogue/modeles";
import { useAuth } from "@/features/authentification/hooks/useAuth";
import { useTheme } from "@/theme";

const statutTexte: Record<Reservation["statut"], string> = {
  EN_ATTENTE: "Nouvelle demande",
  CONFIRMEE: "Confirmée",
  PRETE: "Prête",
  RECUPEREE: "Remise",
  ANNULEE: "Annulée",
  REFUSEE: "Refusée",
  EXPIREE: "Expirée",
};

function formaterFCFA(montant: number): string {
  return `${new Intl.NumberFormat("fr-CM", { maximumFractionDigits: 0 }).format(montant)} FCFA`;
}

function convertirEntier(valeur: string): number | null {
  if (!/^\d+$/.test(valeur.trim())) return null;
  const resultat = Number(valeur);
  return Number.isSafeInteger(resultat) ? resultat : null;
}

function CarteOffreGestion({
  offre,
  enregistrement,
}: {
  offre: Offre;
  enregistrement: (prix: number, quantite: number, disponible: boolean) => void;
}) {
  const { couleurs, espacements, rayons } = useTheme();
  const [prix, setPrix] = useState(String(offre.prix_unitaire));
  const [quantite, setQuantite] = useState(String(offre.quantite));
  const [disponible, setDisponible] = useState(offre.disponible);
  const prixNumerique = convertirEntier(prix);
  const quantiteNumerique = convertirEntier(quantite);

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
      <View style={{ gap: espacements.xs }}>
        <Texte variante="secondaire" poids="semiGras">
          {offre.medicament.nom}
        </Texte>
        <Texte variante="legende" couleur="texteSecondaire">
          {[
            offre.medicament.principe_actif,
            offre.medicament.dosage,
            offre.medicament.forme,
          ]
            .filter(Boolean)
            .join(" · ")}
        </Texte>
      </View>

      <View style={{ flexDirection: "row", gap: espacements.s }}>
        <View style={{ flex: 1 }}>
          <ChampSaisie
            etiquette="Prix FCFA"
            keyboardType="number-pad"
            value={prix}
            onChangeText={setPrix}
          />
        </View>
        <View style={{ flex: 1 }}>
          <ChampSaisie
            etiquette="Quantité"
            keyboardType="number-pad"
            value={quantite}
            onChangeText={setQuantite}
          />
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ flex: 1 }}>
          <Texte variante="legende" poids="semiGras">
            Offre active
          </Texte>
          <Texte variante="legende" couleur="texteSecondaire">
            Stock positif requis pour l’achat
          </Texte>
        </View>
        <Switch
          accessibilityLabel="Activer l'offre de médicament"
          value={disponible}
          onValueChange={setDisponible}
        />
      </View>

      {offre.updated_at ? (
        <Texte variante="legende" couleur="texteSecondaire">
          Mise à jour : {new Date(offre.updated_at).toLocaleString("fr-CM")}
        </Texte>
      ) : null}
      <Bouton
        libelle="Enregistrer l’offre"
        icone="save-outline"
        desactive={prixNumerique === null || quantiteNumerique === null}
        onPress={() => {
          if (prixNumerique === null || quantiteNumerique === null) return;
          enregistrement(prixNumerique, quantiteNumerique, disponible);
        }}
      />
    </View>
  );
}

function CarteReservation({
  reservation,
  pharmacieNom,
  details,
  detailsLoading,
  onAfficherDetails,
  onTransition,
  enTransition,
}: {
  reservation: Reservation;
  pharmacieNom: string;
  details?: Awaited<ReturnType<typeof listerDetailsReservation>>;
  detailsLoading: boolean;
  onAfficherDetails: () => void;
  onTransition: (statut: Reservation["statut"]) => void;
  enTransition: boolean;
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
      <Pressable
        accessibilityRole="button"
        onPress={onAfficherDetails}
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
            {reservation.numero_reservation}
          </Texte>
          <Texte variante="legende" couleur="primaire">
            {statutTexte[reservation.statut]}
          </Texte>
        </View>
        <Texte variante="legende" couleur="texteSecondaire">
          {pharmacieNom}
        </Texte>
        <Texte variante="secondaire" poids="gras">
          {formaterFCFA(reservation.montant_total)}
        </Texte>
        <Texte variante="legende" couleur="texteSecondaire">
          {new Date(reservation.date_reservation).toLocaleString("fr-CM")}
        </Texte>
      </Pressable>

      {detailsLoading ? (
        <ActivityIndicator color={couleurs.primaire} />
      ) : (
        details?.map((ligne) => (
          <View key={ligne.id}>
            <Texte variante="legende" poids="semiGras">
              {ligne.stock.medicament.nom} · {ligne.quantite} ×{" "}
              {formaterFCFA(ligne.prix_unitaire)}
            </Texte>
            <Texte variante="legende" couleur="texteSecondaire">
              Sous-total : {formaterFCFA(ligne.sous_total)}
            </Texte>
          </View>
        ))
      )}

      {reservation.statut === "EN_ATTENTE" ? (
        <View style={{ flexDirection: "row", gap: espacements.s }}>
          <View style={{ flex: 1 }}>
            <Bouton
              type="secondaire"
              libelle="Refuser"
              desactive={enTransition}
              onPress={() => onTransition("REFUSEE")}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Bouton
              libelle="Confirmer"
              desactive={enTransition}
              onPress={() => onTransition("CONFIRMEE")}
            />
          </View>
        </View>
      ) : null}
      {reservation.statut === "CONFIRMEE" ? (
        <Bouton
          libelle="Marquer prête"
          desactive={enTransition}
          onPress={() => onTransition("PRETE")}
        />
      ) : null}
      {reservation.statut === "PRETE" ? (
        <Bouton
          libelle="Confirmer la remise"
          desactive={enTransition}
          onPress={() => onTransition("RECUPEREE")}
        />
      ) : null}
    </View>
  );
}

export function EcranPharmacien() {
  const { couleurs, espacements, rayons } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { seDeconnecter, isLoading: deconnexionEnCours } = useAuth();
  const [pharmacieId, setPharmacieId] = useState<string | null>(null);
  const [recherche, setRecherche] = useState("");
  const [medicamentChoisi, setMedicamentChoisi] = useState<Medicament | null>(
    null,
  );
  const [prixNouveau, setPrixNouveau] = useState("");
  const [quantiteNouvelle, setQuantiteNouvelle] = useState("");
  const [nouvelleOffreActive, setNouvelleOffreActive] = useState(true);
  const [reservationOuverte, setReservationOuverte] = useState<string | null>(
    null,
  );

  const pharmacies = useQuery({
    queryKey: ["pharmacien", "pharmacies"],
    queryFn: listerMesPharmacies,
  });
  const idPharmacieActive = pharmacieId ?? pharmacies.data?.[0]?.id ?? null;
  const offres = useQuery({
    queryKey: ["pharmacien", "offres", idPharmacieActive],
    queryFn: () => listerOffresGestion(idPharmacieActive ?? undefined),
    enabled: Boolean(idPharmacieActive),
  });
  const catalogue = useQuery({
    queryKey: ["catalogue", "central"],
    queryFn: listerCatalogueCentral,
  });
  const reservations = useQuery({
    queryKey: ["pharmacien", "reservations", idPharmacieActive],
    queryFn: () => listerReservationsPharmacie(idPharmacieActive!),
    enabled: Boolean(idPharmacieActive),
    refetchInterval: 10_000,
    refetchOnMount: "always",
  });
  const details = useQuery({
    queryKey: ["pharmacien", "reservation", reservationOuverte, "details"],
    queryFn: () => listerDetailsReservation(reservationOuverte!),
    enabled: Boolean(reservationOuverte),
  });

  const enregistrerMutation = useMutation({
    mutationFn: (valeurs: {
      medicament: Medicament;
      prix: number;
      quantite: number;
      disponible: boolean;
    }) => {
      if (!idPharmacieActive) {
        throw new Error("Aucune pharmacie n'est associée à ce compte.");
      }
      return enregistrerOffre({
        pharmacie_id: idPharmacieActive,
        medicament_id: valeurs.medicament.id,
        prix_unitaire: valeurs.prix,
        quantite: valeurs.quantite,
        disponible: valeurs.disponible,
      });
    },
    onSuccess: () => {
      setMedicamentChoisi(null);
      setRecherche("");
      setPrixNouveau("");
      setQuantiteNouvelle("");
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["pharmacien", "offres"] }),
        queryClient.invalidateQueries({ queryKey: ["catalogue"] }),
      ]);
    },
    onError: (error) =>
      Alert.alert(
        "Offre non enregistrée",
        error instanceof Error ? error.message : "Erreur inattendue.",
      ),
  });

  const statutMutation = useMutation({
    mutationFn: (valeurs: { id: string; statut: Reservation["statut"] }) =>
      changerStatutReservation(valeurs.id, valeurs.statut),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["pharmacien", "reservations"],
      }),
    onError: (error) =>
      Alert.alert(
        "Statut non modifié",
        error instanceof Error ? error.message : "Erreur inattendue.",
      ),
  });

  const offresFiltrees = (offres.data ?? []).filter((offre) =>
    pharmacieId ? offre.pharmacie_id === pharmacieId : true,
  );
  const reservationsPharmacie = reservations.data ?? [];
  const reservationsEnAttente = reservationsPharmacie.filter(
    (reservation) => reservation.statut === "EN_ATTENTE",
  ).length;
  const medicamentsFiltres = (catalogue.data ?? [])
    .filter((medicament) => {
      const terme = recherche.trim().toLocaleLowerCase();
      return (
        medicament.statut === "ACTIF" &&
        (!terme ||
          [
            medicament.nom,
            medicament.principe_actif,
            medicament.dosage,
            medicament.forme,
          ]
            .filter(Boolean)
            .join(" ")
            .toLocaleLowerCase()
            .includes(terme))
      );
    })
    .slice(0, 20);

  function enregistrerNouveauMedicament() {
    const prix = convertirEntier(prixNouveau);
    const quantite = convertirEntier(quantiteNouvelle);
    if (!medicamentChoisi || prix === null || quantite === null) {
      Alert.alert(
        "Informations requises",
        "Sélectionnez un médicament et entrez un prix et une quantité entière.",
      );
      return;
    }

    enregistrerMutation.mutate({
      medicament: medicamentChoisi,
      prix,
      quantite,
      disponible: nouvelleOffreActive,
    });
  }

  async function quitterEspace() {
    try {
      await seDeconnecter();
    } catch (error) {
      Alert.alert(
        "Déconnexion impossible",
        error instanceof Error ? error.message : "Erreur inattendue.",
      );
    }
  }

  const pharmacieCourante = pharmacies.data?.find(
    (pharmacie) => pharmacie.id === idPharmacieActive,
  );

  const entete = (
    <View style={{ gap: espacements.m, paddingBottom: espacements.m }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <View style={{ flex: 1 }}>
          <Texte variante="titre1" poids="gras">
            Espace pharmacien
          </Texte>
          <Texte variante="legende" couleur="texteSecondaire">
            Espace distinct du patient. Les nouvelles demandes de vos pharmacies
            apparaissent ici automatiquement.
          </Texte>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ouvrir mon profil pharmacien"
          onPress={() => router.push("/profil-pharmacien")}
          hitSlop={8}
        >
          <Ionicons
            name="person-circle-outline"
            size={24}
            color={couleurs.primaire}
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Se déconnecter"
          disabled={deconnexionEnCours}
          onPress={() => void quitterEspace()}
          hitSlop={8}
        >
          <Ionicons name="log-out-outline" size={22} color={couleurs.erreur} />
        </Pressable>
      </View>

      {pharmacies.isLoading ? (
        <ActivityIndicator color={couleurs.primaire} />
      ) : pharmacies.isError ? (
        <Texte variante="legende" couleur="erreur">
          {pharmacies.error instanceof Error
            ? pharmacies.error.message
            : "Pharmacies indisponibles."}
        </Texte>
      ) : (pharmacies.data ?? []).length === 0 ? (
        <View
          style={{
            padding: espacements.m,
            gap: espacements.s,
            backgroundColor: couleurs.surface,
            borderRadius: rayons.moyen,
          }}
        >
          <Texte variante="secondaire" poids="semiGras">
            Aucune pharmacie attribuée
          </Texte>
          <Texte variante="legende" couleur="texteSecondaire">
            Un administrateur doit valider votre profil et associer votre compte
            à une pharmacie.
          </Texte>
        </View>
      ) : (
        <>
          {(pharmacies.data ?? []).length > 1 ? (
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: espacements.s,
              }}
            >
              {(pharmacies.data ?? []).map((pharmacie) => {
                const active = pharmacie.id === idPharmacieActive;
                return (
                  <Pressable
                    key={pharmacie.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setPharmacieId(pharmacie.id)}
                    style={{
                      minHeight: 40,
                      paddingHorizontal: espacements.m,
                      borderRadius: 20,
                      justifyContent: "center",
                      backgroundColor: active
                        ? couleurs.primaireConteneur
                        : couleurs.surface,
                      borderWidth: 1,
                      borderColor: active
                        ? couleurs.primaire
                        : couleurs.bordure,
                    }}
                  >
                    <Texte
                      variante="legende"
                      poids="semiGras"
                      couleur={active ? "primaire" : "texteSecondaire"}
                    >
                      {pharmacie.nom}
                    </Texte>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          <Texte variante="titre2" poids="semiGras">
            {pharmacieCourante?.nom}
          </Texte>

          <View
            style={{
              gap: espacements.s,
              padding: espacements.m,
              borderRadius: rayons.moyen,
              backgroundColor: couleurs.surface,
            }}
          >
            <Texte variante="titre2" poids="semiGras">
              Ajouter un médicament du catalogue
            </Texte>
            <ChampSaisie
              etiquette="Rechercher par nom, principe actif, dosage ou forme"
              placeholder="Rechercher dans le catalogue central"
              value={recherche}
              onChangeText={(valeur) => {
                setRecherche(valeur);
                setMedicamentChoisi(null);
              }}
            />
            {catalogue.isError ? (
              <Texte variante="legende" couleur="erreur">
                {catalogue.error instanceof Error
                  ? catalogue.error.message
                  : "Catalogue indisponible."}
              </Texte>
            ) : null}
            {!medicamentChoisi ? (
              medicamentsFiltres.map((medicament) => (
                <Pressable
                  key={medicament.id}
                  accessibilityRole="button"
                  onPress={() => {
                    setMedicamentChoisi(medicament);
                    setRecherche(medicament.nom);
                  }}
                  style={{
                    minHeight: 44,
                    justifyContent: "center",
                    paddingHorizontal: espacements.s,
                    borderBottomWidth: 1,
                    borderColor: couleurs.bordure,
                  }}
                >
                  <Texte variante="legende" poids="semiGras">
                    {medicament.nom}{" "}
                    {[medicament.dosage, medicament.forme]
                      .filter(Boolean)
                      .join(" · ")}
                  </Texte>
                </Pressable>
              ))
            ) : (
              <View style={{ gap: espacements.s }}>
                <Texte variante="secondaire" poids="semiGras">
                  {medicamentChoisi.nom}
                </Texte>
                <View style={{ flexDirection: "row", gap: espacements.s }}>
                  <View style={{ flex: 1 }}>
                    <ChampSaisie
                      etiquette="Prix FCFA"
                      keyboardType="number-pad"
                      value={prixNouveau}
                      onChangeText={setPrixNouveau}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <ChampSaisie
                      etiquette="Quantité"
                      keyboardType="number-pad"
                      value={quantiteNouvelle}
                      onChangeText={setQuantiteNouvelle}
                    />
                  </View>
                </View>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Texte variante="legende">Offre active</Texte>
                  <Switch
                    value={nouvelleOffreActive}
                    onValueChange={setNouvelleOffreActive}
                  />
                </View>
                <Bouton
                  libelle={
                    enregistrerMutation.isPending
                      ? "Enregistrement…"
                      : "Créer l’offre"
                  }
                  desactive={enregistrerMutation.isPending}
                  onPress={enregistrerNouveauMedicament}
                />
              </View>
            )}
          </View>

          <Texte variante="titre2" poids="semiGras">
            Offres de {pharmacieCourante?.nom}
          </Texte>
        </>
      )}
    </View>
  );

  const pied = (
    <View style={{ gap: espacements.s, paddingTop: espacements.l }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          gap: espacements.s,
        }}
      >
        <Texte variante="titre2" poids="gras">
          Réservations reçues ({reservationsPharmacie.length})
        </Texte>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Actualiser les réservations"
          onPress={() => void reservations.refetch()}
          hitSlop={8}
        >
          <Ionicons
            name="refresh-outline"
            size={20}
            color={couleurs.primaire}
          />
        </Pressable>
      </View>
      <Texte variante="legende" couleur="texteSecondaire">
        {reservationsEnAttente === 1
          ? "1 demande en attente"
          : `${reservationsEnAttente} demandes en attente`}{" "}
        · actualisation automatique toutes les 10 secondes.
      </Texte>
      {reservations.isLoading ? (
        <ActivityIndicator color={couleurs.primaire} />
      ) : reservations.isError ? (
        <View style={{ gap: espacements.s }}>
          <Texte variante="legende" couleur="erreur">
            {reservations.error instanceof Error
              ? reservations.error.message
              : "Réservations indisponibles."}
          </Texte>
          <Bouton
            type="secondaire"
            libelle="Réessayer"
            onPress={() => void reservations.refetch()}
          />
        </View>
      ) : reservationsPharmacie.length === 0 ? (
        <Texte variante="legende" couleur="texteSecondaire">
          Aucune réservation visible pour cette pharmacie.
        </Texte>
      ) : (
        reservationsPharmacie.map((reservation) => (
          <CarteReservation
            key={reservation.id}
            reservation={reservation}
            pharmacieNom={pharmacieCourante?.nom ?? ""}
            details={
              reservationOuverte === reservation.id ? details.data : undefined
            }
            detailsLoading={
              reservationOuverte === reservation.id && details.isLoading
            }
            onAfficherDetails={() =>
              setReservationOuverte(
                reservationOuverte === reservation.id ? null : reservation.id,
              )
            }
            enTransition={statutMutation.isPending}
            onTransition={(statut) =>
              statutMutation.mutate({ id: reservation.id, statut })
            }
          />
        ))
      )}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: couleurs.arrierePlan }}>
      {pharmacies.isSuccess && pharmacies.data.length > 0 ? (
        offres.isLoading ? (
          <View
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
          >
            <ActivityIndicator size="large" color={couleurs.primaire} />
          </View>
        ) : offres.isError ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              padding: espacements.m,
              gap: espacements.m,
            }}
          >
            <Texte variante="titre2" poids="gras">
              Offres indisponibles
            </Texte>
            <Texte variante="secondaire" couleur="erreur">
              {offres.error instanceof Error
                ? offres.error.message
                : "Une erreur est survenue."}
            </Texte>
            <Bouton libelle="Réessayer" onPress={() => void offres.refetch()} />
          </View>
        ) : (
          <FlatList
            data={offresFiltrees}
            keyExtractor={(offre) => offre.id}
            contentContainerStyle={{
              padding: espacements.m,
              paddingBottom: espacements.xl,
              gap: espacements.s,
              flexGrow: 1,
            }}
            ListHeaderComponent={entete}
            ListEmptyComponent={
              <Texte variante="legende" couleur="texteSecondaire">
                Aucune offre n’est encore configurée pour cette pharmacie.
              </Texte>
            }
            ListFooterComponent={pied}
            renderItem={({ item }) => (
              <CarteOffreGestion
                offre={item}
                enregistrement={(prix, quantite, disponible) =>
                  enregistrerMutation.mutate({
                    medicament: item.medicament,
                    prix,
                    quantite,
                    disponible,
                  })
                }
              />
            )}
            showsVerticalScrollIndicator={false}
          />
        )
      ) : (
        <FlatList
          data={[]}
          renderItem={() => null}
          ListHeaderComponent={entete}
          contentContainerStyle={{ padding: espacements.m, flexGrow: 1 }}
        />
      )}
    </SafeAreaView>
  );
}
