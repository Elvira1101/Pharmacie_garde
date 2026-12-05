import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Switch,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton, ChampSaisie, Texte } from "@/components/ui";
import { useAuth } from "@/features/authentification/hooks/useAuth";
import {
  associerPharmacienAdmin,
  changerStatutReservation,
  chargerStatistiquesAdmin,
  enregistrerMedicamentAdmin,
  enregistrerPharmacieAdmin,
  listerCategories,
  listerDetailsReservation,
  listerMedicamentsAdmin,
  listerOffresGestion,
  listerPharmaciesAdmin,
  listerProfilsAdmin,
  listerReservations,
} from "@/features/catalogue/services/catalogueService";
import type {
  Categorie,
  Medicament,
  Offre,
  Pharmacie,
  Profil,
  Reservation,
} from "@/features/catalogue/modeles";
import { useTheme } from "@/theme";

type SectionAdmin =
  "pharmacies" | "medicaments" | "pharmaciens" | "offres" | "reservations";

const sections: { id: SectionAdmin; titre: string }[] = [
  { id: "pharmacies", titre: "Pharmacies" },
  { id: "medicaments", titre: "Catalogue" },
  { id: "pharmaciens", titre: "Pharmaciens" },
  { id: "offres", titre: "Offres" },
  { id: "reservations", titre: "Réservations" },
];

const libellesStatutReservation: Record<Reservation["statut"], string> = {
  EN_ATTENTE: "En attente",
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

function convertirNombreOptionnel(value: string): number | null | undefined {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function CarteStatistique({
  titre,
  valeur,
}: {
  titre: string;
  valeur: number;
}) {
  const { couleurs, espacements, rayons } = useTheme();
  return (
    <View
      style={{
        minWidth: 140,
        flexGrow: 1,
        padding: espacements.m,
        gap: espacements.xs,
        borderRadius: rayons.moyen,
        borderWidth: 1,
        borderColor: couleurs.bordure,
        backgroundColor: couleurs.surface,
      }}
    >
      <Texte variante="legende" couleur="texteSecondaire">
        {titre}
      </Texte>
      <Texte variante="titre1" poids="gras" couleur="primaire">
        {valeur}
      </Texte>
    </View>
  );
}

export function EcranAdmin() {
  const { couleurs, espacements, rayons } = useTheme();
  const queryClient = useQueryClient();
  const { seDeconnecter, isLoading: deconnexionEnCours } = useAuth();
  const [section, setSection] = useState<SectionAdmin>("pharmacies");
  const [pharmacieId, setPharmacieId] = useState<string | null>(null);
  const [nomPharmacie, setNomPharmacie] = useState("");
  const [descriptionPharmacie, setDescriptionPharmacie] = useState("");
  const [adressePharmacie, setAdressePharmacie] = useState("");
  const [villePharmacie, setVillePharmacie] = useState("");
  const [quartierPharmacie, setQuartierPharmacie] = useState("");
  const [telephonePharmacie, setTelephonePharmacie] = useState("");
  const [latitudePharmacie, setLatitudePharmacie] = useState("");
  const [longitudePharmacie, setLongitudePharmacie] = useState("");
  const [statutPharmacie, setStatutPharmacie] = useState<
    "EN_ATTENTE" | "ACTIVE" | "SUSPENDUE"
  >("EN_ATTENTE");
  const [medicamentId, setMedicamentId] = useState<string | null>(null);
  const [categorieId, setCategorieId] = useState<string | null>(null);
  const [nomMedicament, setNomMedicament] = useState("");
  const [principeActif, setPrincipeActif] = useState("");
  const [dosage, setDosage] = useState("");
  const [forme, setForme] = useState("");
  const [descriptionMedicament, setDescriptionMedicament] = useState("");
  const [ordonnanceRequise, setOrdonnanceRequise] = useState(false);
  const [statutMedicament, setStatutMedicament] = useState<"ACTIF" | "INACTIF">(
    "ACTIF",
  );
  const [pharmacienId, setPharmacienId] = useState<string | null>(null);
  const [pharmacieAssociation, setPharmacieAssociation] = useState<
    string | null
  >(null);
  const [numeroOrdre, setNumeroOrdre] = useState("");
  const [specialite, setSpecialite] = useState("");
  const [diplome, setDiplome] = useState("");
  const [reservationOuverte, setReservationOuverte] = useState<string | null>(
    null,
  );

  const statistiques = useQuery({
    queryKey: ["admin", "statistiques"],
    queryFn: chargerStatistiquesAdmin,
  });
  const pharmacies = useQuery({
    queryKey: ["admin", "pharmacies"],
    queryFn: listerPharmaciesAdmin,
  });
  const profils = useQuery({
    queryKey: ["admin", "profils"],
    queryFn: listerProfilsAdmin,
  });
  const medicaments = useQuery({
    queryKey: ["admin", "medicaments"],
    queryFn: listerMedicamentsAdmin,
  });
  const categories = useQuery({
    queryKey: ["catalogue", "categories"],
    queryFn: listerCategories,
  });
  const offres = useQuery({
    queryKey: ["admin", "offres"],
    queryFn: () => listerOffresGestion(),
    enabled: section === "offres",
  });
  const reservations = useQuery({
    queryKey: ["admin", "reservations"],
    queryFn: listerReservations,
    enabled: section === "reservations",
  });
  const details = useQuery({
    queryKey: ["admin", "reservation", reservationOuverte, "details"],
    queryFn: () => listerDetailsReservation(reservationOuverte!),
    enabled: Boolean(reservationOuverte),
  });

  const rechargerAdmin = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin"] }),
      queryClient.invalidateQueries({ queryKey: ["catalogue"] }),
      queryClient.invalidateQueries({ queryKey: ["pharmacies"] }),
    ]);

  const mutationPharmacie = useMutation({
    mutationFn: enregistrerPharmacieAdmin,
    onSuccess: () => {
      reinitialiserPharmacie();
      return rechargerAdmin();
    },
    onError: (error) =>
      Alert.alert(
        "Pharmacie non enregistrée",
        error instanceof Error ? error.message : "Erreur inattendue.",
      ),
  });
  const mutationMedicament = useMutation({
    mutationFn: enregistrerMedicamentAdmin,
    onSuccess: () => {
      reinitialiserMedicament();
      return rechargerAdmin();
    },
    onError: (error) =>
      Alert.alert(
        "Médicament non enregistré",
        error instanceof Error ? error.message : "Erreur inattendue.",
      ),
  });
  const mutationAssociation = useMutation({
    mutationFn: associerPharmacienAdmin,
    onSuccess: () => {
      setPharmacienId(null);
      setNumeroOrdre("");
      setSpecialite("");
      setDiplome("");
      return rechargerAdmin();
    },
    onError: (error) =>
      Alert.alert(
        "Association impossible",
        error instanceof Error ? error.message : "Erreur inattendue.",
      ),
  });
  const mutationStatut = useMutation({
    mutationFn: (valeurs: { id: string; statut: Reservation["statut"] }) =>
      changerStatutReservation(valeurs.id, valeurs.statut),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["admin", "reservations"] }),
    onError: (error) =>
      Alert.alert(
        "Statut non modifié",
        error instanceof Error ? error.message : "Erreur inattendue.",
      ),
  });

  function reinitialiserPharmacie() {
    setPharmacieId(null);
    setNomPharmacie("");
    setDescriptionPharmacie("");
    setAdressePharmacie("");
    setVillePharmacie("");
    setQuartierPharmacie("");
    setTelephonePharmacie("");
    setLatitudePharmacie("");
    setLongitudePharmacie("");
    setStatutPharmacie("EN_ATTENTE");
  }

  function choisirPharmacie(pharmacie: Pharmacie) {
    setPharmacieId(pharmacie.id);
    setNomPharmacie(pharmacie.nom);
    setDescriptionPharmacie(pharmacie.description ?? "");
    setAdressePharmacie(pharmacie.adresse);
    setVillePharmacie(pharmacie.ville);
    setQuartierPharmacie(pharmacie.quartier ?? "");
    setTelephonePharmacie(pharmacie.telephone ?? "");
    setStatutPharmacie(
      pharmacie.statut === "ACTIVE" || pharmacie.statut === "SUSPENDUE"
        ? pharmacie.statut
        : "EN_ATTENTE",
    );
  }

  function reinitialiserMedicament() {
    setMedicamentId(null);
    setCategorieId(null);
    setNomMedicament("");
    setPrincipeActif("");
    setDosage("");
    setForme("");
    setDescriptionMedicament("");
    setOrdonnanceRequise(false);
    setStatutMedicament("ACTIF");
  }

  function choisirMedicament(medicament: Medicament) {
    setMedicamentId(medicament.id);
    setCategorieId(medicament.categorie_id);
    setNomMedicament(medicament.nom);
    setPrincipeActif(medicament.principe_actif ?? "");
    setDosage(medicament.dosage ?? "");
    setForme(medicament.forme ?? "");
    setDescriptionMedicament(medicament.description ?? "");
    setOrdonnanceRequise(medicament.ordonnance_requise);
    setStatutMedicament(medicament.statut === "ACTIF" ? "ACTIF" : "INACTIF");
  }

  function enregistrerPharmacie() {
    const latitude = convertirNombreOptionnel(latitudePharmacie);
    const longitude = convertirNombreOptionnel(longitudePharmacie);
    if (
      !nomPharmacie.trim() ||
      !adressePharmacie.trim() ||
      !villePharmacie.trim() ||
      !telephonePharmacie.trim() ||
      latitude === undefined ||
      longitude === undefined
    ) {
      Alert.alert(
        "Informations requises",
        "Vérifiez le nom, l’adresse, la ville, le téléphone et les coordonnées.",
      );
      return;
    }

    mutationPharmacie.mutate({
      id: pharmacieId,
      nom: nomPharmacie.trim(),
      description: descriptionPharmacie.trim() || null,
      adresse: adressePharmacie.trim(),
      ville: villePharmacie.trim(),
      quartier: quartierPharmacie.trim() || null,
      telephone: telephonePharmacie.trim(),
      latitude,
      longitude,
      statut: statutPharmacie,
    });
  }

  function enregistrerMedicament() {
    if (!nomMedicament.trim()) {
      Alert.alert("Nom requis", "Renseignez le nom du médicament.");
      return;
    }

    mutationMedicament.mutate({
      id: medicamentId,
      categorie_id: categorieId,
      nom: nomMedicament.trim(),
      description: descriptionMedicament.trim() || null,
      principe_actif: principeActif.trim() || null,
      dosage: dosage.trim() || null,
      forme: forme.trim() || null,
      ordonnance_requise: ordonnanceRequise,
      statut: statutMedicament,
    });
  }

  function enregistrerAssociation() {
    if (
      !pharmacienId ||
      !pharmacieAssociation ||
      !numeroOrdre.trim() ||
      !diplome.trim()
    ) {
      Alert.alert(
        "Informations requises",
        "Choisissez un compte et une pharmacie, puis renseignez le numéro d’ordre et le diplôme.",
      );
      return;
    }
    mutationAssociation.mutate({
      pharmacienId,
      pharmacieId: pharmacieAssociation,
      rolePharmacie: "PHARMACIEN",
      numeroOrdre: numeroOrdre.trim(),
      specialite: specialite.trim() || "Pharmacie",
      diplome: diplome.trim(),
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

  function boutonChoix(label: string, selected: boolean, onPress: () => void) {
    return (
      <Pressable
        key={label}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={onPress}
        style={{
          minHeight: 40,
          paddingHorizontal: espacements.s + 2,
          borderRadius: rayons.complet,
          borderWidth: 1,
          borderColor: selected ? couleurs.primaire : couleurs.bordure,
          backgroundColor: selected
            ? couleurs.primaireConteneur
            : couleurs.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Texte
          variante="legende"
          poids="semiGras"
          couleur={selected ? "primaire" : "texteSecondaire"}
        >
          {label}
        </Texte>
      </Pressable>
    );
  }

  function formulairePharmacie() {
    return (
      <View style={{ gap: espacements.s }}>
        <Texte variante="titre2" poids="semiGras">
          {pharmacieId ? "Modifier la pharmacie" : "Ajouter une pharmacie"}
        </Texte>
        <ChampSaisie
          etiquette="Nom"
          value={nomPharmacie}
          onChangeText={setNomPharmacie}
        />
        <ChampSaisie
          etiquette="Adresse"
          value={adressePharmacie}
          onChangeText={setAdressePharmacie}
        />
        <View style={{ flexDirection: "row", gap: espacements.s }}>
          <View style={{ flex: 1 }}>
            <ChampSaisie
              etiquette="Ville"
              value={villePharmacie}
              onChangeText={setVillePharmacie}
            />
          </View>
          <View style={{ flex: 1 }}>
            <ChampSaisie
              etiquette="Quartier"
              value={quartierPharmacie}
              onChangeText={setQuartierPharmacie}
            />
          </View>
        </View>
        <ChampSaisie
          etiquette="Téléphone"
          keyboardType="phone-pad"
          value={telephonePharmacie}
          onChangeText={setTelephonePharmacie}
        />
        <ChampSaisie
          etiquette="Description"
          value={descriptionPharmacie}
          onChangeText={setDescriptionPharmacie}
          multiline
        />
        <View style={{ flexDirection: "row", gap: espacements.s }}>
          <View style={{ flex: 1 }}>
            <ChampSaisie
              etiquette="Latitude (facultative)"
              keyboardType="decimal-pad"
              value={latitudePharmacie}
              onChangeText={setLatitudePharmacie}
            />
          </View>
          <View style={{ flex: 1 }}>
            <ChampSaisie
              etiquette="Longitude (facultative)"
              keyboardType="decimal-pad"
              value={longitudePharmacie}
              onChangeText={setLongitudePharmacie}
            />
          </View>
        </View>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: espacements.xs,
          }}
        >
          {(["EN_ATTENTE", "ACTIVE", "SUSPENDUE"] as const).map((statut) =>
            boutonChoix(statut, statutPharmacie === statut, () =>
              setStatutPharmacie(statut),
            ),
          )}
        </View>
        <View style={{ flexDirection: "row", gap: espacements.s }}>
          <View style={{ flex: 1 }}>
            <Bouton
              libelle={
                mutationPharmacie.isPending
                  ? "Enregistrement…"
                  : pharmacieId
                    ? "Enregistrer"
                    : "Créer"
              }
              desactive={mutationPharmacie.isPending}
              onPress={enregistrerPharmacie}
            />
          </View>
          {pharmacieId ? (
            <Bouton
              type="secondaire"
              libelle="Nouveau"
              onPress={reinitialiserPharmacie}
            />
          ) : null}
        </View>
      </View>
    );
  }

  function sectionPharmacies() {
    return (
      <View style={{ gap: espacements.m }}>
        {formulairePharmacie()}
        <Texte variante="titre2" poids="semiGras">
          Pharmacies enregistrées
        </Texte>
        {pharmacies.isLoading ? (
          <ActivityIndicator color={couleurs.primaire} />
        ) : null}
        {pharmacies.isError ? (
          <Texte variante="legende" couleur="erreur">
            {pharmacies.error instanceof Error
              ? pharmacies.error.message
              : "Chargement impossible."}
          </Texte>
        ) : null}
        {(pharmacies.data ?? []).map((pharmacie) => (
          <Pressable
            key={pharmacie.id}
            accessibilityRole="button"
            onPress={() => choisirPharmacie(pharmacie)}
            style={{
              padding: espacements.m,
              gap: espacements.xs,
              borderRadius: rayons.moyen,
              backgroundColor:
                pharmacieId === pharmacie.id
                  ? couleurs.primaireConteneur
                  : couleurs.surface,
              borderWidth: 1,
              borderColor: couleurs.bordure,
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
                {pharmacie.nom}
              </Texte>
              <Texte
                variante="legende"
                couleur={
                  pharmacie.statut === "ACTIVE" ? "succes" : "texteSecondaire"
                }
              >
                {pharmacie.statut}
              </Texte>
            </View>
            <Texte variante="legende" couleur="texteSecondaire">
              {[pharmacie.adresse, pharmacie.quartier, pharmacie.ville]
                .filter(Boolean)
                .join(", ")}
            </Texte>
          </Pressable>
        ))}
      </View>
    );
  }

  function sectionMedicaments() {
    return (
      <View style={{ gap: espacements.m }}>
        <View style={{ gap: espacements.s }}>
          <Texte variante="titre2" poids="semiGras">
            {medicamentId
              ? "Modifier la fiche médicament"
              : "Ajouter au catalogue central"}
          </Texte>
          <ChampSaisie
            etiquette="Nom du médicament"
            value={nomMedicament}
            onChangeText={setNomMedicament}
          />
          <ChampSaisie
            etiquette="Principe actif"
            value={principeActif}
            onChangeText={setPrincipeActif}
          />
          <View style={{ flexDirection: "row", gap: espacements.s }}>
            <View style={{ flex: 1 }}>
              <ChampSaisie
                etiquette="Dosage"
                value={dosage}
                onChangeText={setDosage}
              />
            </View>
            <View style={{ flex: 1 }}>
              <ChampSaisie
                etiquette="Forme"
                value={forme}
                onChangeText={setForme}
              />
            </View>
          </View>
          <ChampSaisie
            etiquette="Description"
            value={descriptionMedicament}
            onChangeText={setDescriptionMedicament}
            multiline
          />
          <Texte variante="legende" poids="semiGras">
            Catégorie
          </Texte>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: espacements.xs,
            }}
          >
            {boutonChoix("Sans catégorie", categorieId === null, () =>
              setCategorieId(null),
            )}
            {(categories.data ?? []).map((categorie: Categorie) =>
              boutonChoix(categorie.nom, categorieId === categorie.id, () =>
                setCategorieId(categorie.id),
              ),
            )}
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Texte variante="legende">Ordonnance requise</Texte>
            <Switch
              value={ordonnanceRequise}
              onValueChange={setOrdonnanceRequise}
            />
          </View>
          <View style={{ flexDirection: "row", gap: espacements.xs }}>
            {(["ACTIF", "INACTIF"] as const).map((statut) =>
              boutonChoix(statut, statutMedicament === statut, () =>
                setStatutMedicament(statut),
              ),
            )}
          </View>
          <View style={{ flexDirection: "row", gap: espacements.s }}>
            <View style={{ flex: 1 }}>
              <Bouton
                libelle={
                  mutationMedicament.isPending
                    ? "Enregistrement…"
                    : medicamentId
                      ? "Enregistrer"
                      : "Ajouter"
                }
                desactive={mutationMedicament.isPending}
                onPress={enregistrerMedicament}
              />
            </View>
            {medicamentId ? (
              <Bouton
                type="secondaire"
                libelle="Nouveau"
                onPress={reinitialiserMedicament}
              />
            ) : null}
          </View>
        </View>
        <Texte variante="titre2" poids="semiGras">
          Fiches du catalogue
        </Texte>
        {medicaments.isLoading ? (
          <ActivityIndicator color={couleurs.primaire} />
        ) : null}
        {medicaments.isError ? (
          <Texte variante="legende" couleur="erreur">
            {medicaments.error instanceof Error
              ? medicaments.error.message
              : "Chargement impossible."}
          </Texte>
        ) : null}
        {(medicaments.data ?? []).map((medicament) => (
          <Pressable
            key={medicament.id}
            accessibilityRole="button"
            onPress={() => choisirMedicament(medicament)}
            style={{
              padding: espacements.m,
              gap: espacements.xs,
              borderRadius: rayons.moyen,
              borderWidth: 1,
              borderColor: couleurs.bordure,
              backgroundColor:
                medicamentId === medicament.id
                  ? couleurs.primaireConteneur
                  : couleurs.surface,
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
                {medicament.nom}
              </Texte>
              <Texte variante="legende" couleur="texteSecondaire">
                {medicament.statut}
              </Texte>
            </View>
            <Texte variante="legende" couleur="texteSecondaire">
              {[medicament.principe_actif, medicament.dosage, medicament.forme]
                .filter(Boolean)
                .join(" · ")}
            </Texte>
          </Pressable>
        ))}
      </View>
    );
  }

  function sectionPharmaciens() {
    const candidats = (profils.data ?? []).filter(
      (profil: Profil) =>
        profil.statut === "ACTIF" && profil.type_utilisateur !== "ADMIN",
    );
    return (
      <View style={{ gap: espacements.m }}>
        <View style={{ gap: espacements.s }}>
          <Texte variante="titre2" poids="semiGras">
            Valider et associer un compte
          </Texte>
          <Texte variante="legende" couleur="texteSecondaire">
            Le pharmacien gère ses stocks et valide les réservations.
            L’administrateur associe le compte à une pharmacie après
            vérification du dossier.
          </Texte>
          {(pharmacies.data ?? []).map((pharmacie) =>
            boutonChoix(
              pharmacie.nom,
              pharmacieAssociation === pharmacie.id,
              () => setPharmacieAssociation(pharmacie.id),
            ),
          )}
          <Texte variante="legende" poids="semiGras">
            Compte utilisateur
          </Texte>
          {profils.isLoading ? (
            <ActivityIndicator color={couleurs.primaire} />
          ) : null}
          {profils.isError ? (
            <Texte variante="legende" couleur="erreur">
              {profils.error instanceof Error
                ? profils.error.message
                : "Profils indisponibles."}
            </Texte>
          ) : null}
          {candidats.map((profil) => {
            const selectionne = pharmacienId === profil.id;
            return (
              <Pressable
                key={profil.id}
                accessibilityRole="button"
                accessibilityState={{ selected: selectionne }}
                onPress={() => setPharmacienId(profil.id)}
                style={{
                  padding: espacements.s,
                  borderRadius: rayons.moyen,
                  borderWidth: 1,
                  borderColor: selectionne
                    ? couleurs.primaire
                    : couleurs.bordure,
                  backgroundColor: selectionne
                    ? couleurs.primaireConteneur
                    : couleurs.surface,
                }}
              >
                <Texte variante="legende" poids="semiGras">
                  {[profil.prenom, profil.nom].filter(Boolean).join(" ")} ·{" "}
                  {profil.type_utilisateur}
                </Texte>
                <Texte variante="legende" couleur="texteSecondaire">
                  {profil.telephone ?? profil.id}
                </Texte>
              </Pressable>
            );
          })}
          <ChampSaisie
            etiquette="Numéro d’ordre"
            value={numeroOrdre}
            onChangeText={setNumeroOrdre}
          />
          <ChampSaisie
            etiquette="Spécialité"
            value={specialite}
            onChangeText={setSpecialite}
          />
          <ChampSaisie
            etiquette="Diplôme"
            value={diplome}
            onChangeText={setDiplome}
          />
          <Bouton
            libelle={
              mutationAssociation.isPending
                ? "Association…"
                : "Valider et associer"
            }
            desactive={mutationAssociation.isPending}
            onPress={enregistrerAssociation}
          />
        </View>
        <Texte variante="legende" couleur="texteSecondaire">
          Aucun compte n’est promu automatiquement : chaque association est
          enregistrée par cette action administrateur.
        </Texte>
      </View>
    );
  }

  function sectionOffres() {
    return (
      <View style={{ gap: espacements.s }}>
        <Texte variante="titre2" poids="semiGras">
          Offres enregistrées
        </Texte>
        {offres.isLoading ? (
          <ActivityIndicator color={couleurs.primaire} />
        ) : null}
        {offres.isError ? (
          <Texte variante="legende" couleur="erreur">
            {offres.error instanceof Error
              ? offres.error.message
              : "Offres indisponibles."}
          </Texte>
        ) : null}
        {(offres.data ?? []).map((offre: Offre) => (
          <View
            key={offre.id}
            style={{
              padding: espacements.m,
              gap: espacements.xs,
              borderRadius: rayons.moyen,
              borderWidth: 1,
              borderColor: couleurs.bordure,
              backgroundColor: couleurs.surface,
            }}
          >
            <Texte variante="secondaire" poids="semiGras">
              {offre.medicament.nom}
            </Texte>
            <Texte variante="legende" couleur="texteSecondaire">
              {offre.pharmacie.nom}
            </Texte>
            <Texte variante="legende">
              {formaterFCFA(offre.prix_unitaire)} · stock {offre.quantite} ·{" "}
              {offre.disponible ? "active" : "inactive"}
            </Texte>
          </View>
        ))}
      </View>
    );
  }

  function sectionReservations() {
    return (
      <View style={{ gap: espacements.s }}>
        <Texte variante="titre2" poids="semiGras">
          Toutes les réservations
        </Texte>
        {reservations.isLoading ? (
          <ActivityIndicator color={couleurs.primaire} />
        ) : null}
        {reservations.isError ? (
          <Texte variante="legende" couleur="erreur">
            {reservations.error instanceof Error
              ? reservations.error.message
              : "Réservations indisponibles."}
          </Texte>
        ) : null}
        {(reservations.data ?? []).map((reservation) => (
          <View
            key={reservation.id}
            style={{
              padding: espacements.m,
              gap: espacements.s,
              borderRadius: rayons.moyen,
              borderWidth: 1,
              borderColor: couleurs.bordure,
              backgroundColor: couleurs.surface,
            }}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                setReservationOuverte(
                  reservationOuverte === reservation.id ? null : reservation.id,
                )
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
                  {reservation.numero_reservation}
                </Texte>
                <Texte variante="legende" couleur="primaire">
                  {libellesStatutReservation[reservation.statut]}
                </Texte>
              </View>
              <Texte variante="legende" couleur="texteSecondaire">
                Patient : {reservation.patient_id}
              </Texte>
              <Texte variante="secondaire" poids="gras">
                {formaterFCFA(reservation.montant_total)}
              </Texte>
            </Pressable>
            {reservationOuverte === reservation.id ? (
              details.isLoading ? (
                <ActivityIndicator color={couleurs.primaire} />
              ) : details.isError ? (
                <Texte variante="legende" couleur="erreur">
                  Détails indisponibles.
                </Texte>
              ) : (
                details.data?.map((ligne) => (
                  <Texte key={ligne.id} variante="legende">
                    {ligne.stock.medicament.nom} · {ligne.quantite} ×{" "}
                    {formaterFCFA(ligne.prix_unitaire)} ·{" "}
                    {formaterFCFA(ligne.sous_total)}
                  </Texte>
                ))
              )
            ) : null}
            {reservation.statut === "EN_ATTENTE" ? (
              <View style={{ flexDirection: "row", gap: espacements.s }}>
                <View style={{ flex: 1 }}>
                  <Bouton
                    type="secondaire"
                    libelle="Refuser"
                    desactive={mutationStatut.isPending}
                    onPress={() =>
                      mutationStatut.mutate({
                        id: reservation.id,
                        statut: "REFUSEE",
                      })
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Bouton
                    libelle="Confirmer"
                    desactive={mutationStatut.isPending}
                    onPress={() =>
                      mutationStatut.mutate({
                        id: reservation.id,
                        statut: "CONFIRMEE",
                      })
                    }
                  />
                </View>
              </View>
            ) : reservation.statut === "CONFIRMEE" ? (
              <Bouton
                libelle="Marquer prête"
                desactive={mutationStatut.isPending}
                onPress={() =>
                  mutationStatut.mutate({ id: reservation.id, statut: "PRETE" })
                }
              />
            ) : reservation.statut === "PRETE" ? (
              <Bouton
                libelle="Confirmer la remise"
                desactive={mutationStatut.isPending}
                onPress={() =>
                  mutationStatut.mutate({
                    id: reservation.id,
                    statut: "RECUPEREE",
                  })
                }
              />
            ) : null}
          </View>
        ))}
      </View>
    );
  }

  const { data: stats } = statistiques;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: couleurs.arrierePlan }}>
      <ScrollView
        contentContainerStyle={{
          padding: espacements.m,
          paddingBottom: espacements.xl,
          gap: espacements.m,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <View style={{ gap: espacements.xs }}>
            <Texte variante="titre1" poids="gras">
              Administration
            </Texte>
            <Texte variante="legende" couleur="texteSecondaire">
              Gestion générale des pharmacies
            </Texte>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Se déconnecter"
            disabled={deconnexionEnCours}
            onPress={() => void quitterEspace()}
            hitSlop={8}
          >
            <Ionicons
              name="log-out-outline"
              size={22}
              color={couleurs.erreur}
            />
          </Pressable>
        </View>

        {statistiques.isLoading ? (
          <ActivityIndicator color={couleurs.primaire} />
        ) : statistiques.isError ? (
          <Texte variante="legende" couleur="erreur">
            {statistiques.error instanceof Error
              ? statistiques.error.message
              : "Statistiques indisponibles."}
          </Texte>
        ) : stats ? (
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: espacements.s,
            }}
          >
            <CarteStatistique titre="Pharmacies" valeur={stats.pharmacies} />
            <CarteStatistique titre="Médicaments" valeur={stats.medicaments} />
            <CarteStatistique
              titre="Offres actives"
              valeur={stats.offresActives}
            />
            <CarteStatistique
              titre="Réservations"
              valeur={stats.reservations}
            />
          </View>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: espacements.xs }}
        >
          {sections.map((item) =>
            boutonChoix(item.titre, section === item.id, () =>
              setSection(item.id),
            ),
          )}
        </ScrollView>

        {section === "pharmacies"
          ? sectionPharmacies()
          : section === "medicaments"
            ? sectionMedicaments()
            : section === "pharmaciens"
              ? sectionPharmaciens()
              : section === "offres"
                ? sectionOffres()
                : sectionReservations()}
      </ScrollView>
    </SafeAreaView>
  );
}
