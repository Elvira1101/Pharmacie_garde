import { z } from "zod";

import { supabase } from "@/lib/supabase";

import {
  schemaCategorie,
  schemaLigneReservation,
  schemaMedicament,
  schemaOffre,
  schemaPharmacie,
  schemaProfil,
  schemaReservation,
  type Categorie,
  type Offre,
  type LigneReservation,
  type Pharmacie,
  type Profil,
  type Reservation,
} from "../modeles";
import type { LignePanier } from "../store/panier";

const SELECT_OFFRE =
  "id, pharmacie_id, medicament_id, prix_unitaire, quantite, disponible, updated_at, medicament:medicaments!inner(id, categorie_id, nom, description, principe_actif, dosage, forme, ordonnance_requise, image_path, statut), pharmacie:pharmacies!inner(id, nom, description, adresse, ville, quartier, telephone, image_path, statut)";

const SELECT_OFFRE_SANS_IMAGES =
  "id, pharmacie_id, medicament_id, prix_unitaire, quantite, disponible, updated_at, medicament:medicaments!inner(id, categorie_id, nom, description, principe_actif, dosage, forme, ordonnance_requise, statut), pharmacie:pharmacies!inner(id, nom, description, adresse, ville, quartier, telephone, statut)";

const SELECT_RESERVATION =
  "id, numero_reservation, patient_id, pharmacie_id, date_reservation, date_retrait_prevue, statut, montant_total, commentaire";

type ResultatRequete<T> = {
  data: T | null;
  error: { message: string; code?: string } | null;
};

async function avecFallbackImage<T>(
  requeteAvecImage: () => PromiseLike<ResultatRequete<T>>,
  requeteSansImage: () => PromiseLike<ResultatRequete<T>>,
): Promise<ResultatRequete<T>> {
  const resultat = await requeteAvecImage();
  const erreurColonneAbsente =
    resultat.error &&
    /image_path/i.test(resultat.error.message) &&
    (resultat.error.code === "42703" ||
      resultat.error.code === "PGRST204" ||
      /does not exist|could not find|schema cache/i.test(
        resultat.error.message,
      ));

  return erreurColonneAbsente ? requeteSansImage() : resultat;
}

function verifierErreur(
  error: { message: string; code?: string } | null,
): void {
  if (!error) return;

  if (
    error.code === "42P01" ||
    /public\.reservation(?:\b|["'.\s]|$)/i.test(error.message)
  ) {
    throw new Error(
      "Supabase signale une référence à public.reservation, mais le schéma de l’application utilise public.reservations (au pluriel). " +
        "Cette référence incorrecte est probablement dans une fonction, un trigger ou une policy déjà présente en base. " +
        `Détail : ${error.message}`,
    );
  }

  throw new Error(error.message);
}

function verifierErreurRpc(
  error: { message: string; code?: string } | null,
  nomFonction: string,
): void {
  if (!error) return;

  if (error.code === "PGRST202" || error.code === "42883") {
    throw new Error(
      `La fonction Supabase ${nomFonction} est introuvable ou indisponible. ` +
        "La migration du circuit de réservation doit être appliquée et son schéma rechargé. " +
        `Détail : ${error.message}`,
    );
  }

  verifierErreur(error);
}

export async function listerCategories(): Promise<Categorie[]> {
  const { data, error } = await supabase
    .from("categories_medicaments")
    .select("id, nom")
    .order("nom");

  verifierErreur(error);
  return z.array(schemaCategorie).parse(data ?? []);
}

export async function listerOffresCatalogue(): Promise<Offre[]> {
  const { data, error } = await avecFallbackImage(
    () =>
      supabase
        .from("stocks_pharmacies")
        .select(SELECT_OFFRE)
        .eq("disponible", true)
        .gt("quantite", 0)
        .eq("medicament.statut", "ACTIF")
        .eq("pharmacie.statut", "ACTIVE"),
    () =>
      supabase
        .from("stocks_pharmacies")
        .select(SELECT_OFFRE_SANS_IMAGES)
        .eq("disponible", true)
        .gt("quantite", 0)
        .eq("medicament.statut", "ACTIF")
        .eq("pharmacie.statut", "ACTIVE"),
  );

  verifierErreur(error);
  return z.array(schemaOffre).parse(data ?? []);
}

export async function listerOffresGestion(
  pharmacieId?: string,
): Promise<Offre[]> {
  const { data, error } = await avecFallbackImage(
    () => {
      let requete = supabase.from("stocks_pharmacies").select(SELECT_OFFRE);
      if (pharmacieId) requete = requete.eq("pharmacie_id", pharmacieId);
      return requete.order("updated_at", { ascending: false }).limit(300);
    },
    () => {
      let requete = supabase
        .from("stocks_pharmacies")
        .select(SELECT_OFFRE_SANS_IMAGES);
      if (pharmacieId) requete = requete.eq("pharmacie_id", pharmacieId);
      return requete.order("updated_at", { ascending: false }).limit(300);
    },
  );
  verifierErreur(error);
  return z.array(schemaOffre).parse(data ?? []);
}

export async function listerPharmaciesAdmin(): Promise<Pharmacie[]> {
  const { data, error } = await avecFallbackImage(
    () =>
      supabase
        .from("pharmacies")
        .select(
          "id, nom, description, adresse, ville, quartier, telephone, image_path, statut",
        )
        .order("nom")
        .limit(200),
    () =>
      supabase
        .from("pharmacies")
        .select(
          "id, nom, description, adresse, ville, quartier, telephone, statut",
        )
        .order("nom")
        .limit(200),
  );

  verifierErreur(error);
  return z.array(schemaPharmacie).parse(data ?? []);
}

export async function listerProfilsAdmin(): Promise<Profil[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, nom, prenom, telephone, type_utilisateur, statut")
    .order("nom")
    .limit(300);

  verifierErreur(error);
  return z.array(schemaProfil).parse(data ?? []);
}

export async function listerMedicamentsAdmin() {
  const { data, error } = await avecFallbackImage(
    () =>
      supabase
        .from("medicaments")
        .select(
          "id, categorie_id, nom, description, principe_actif, dosage, forme, ordonnance_requise, image_path, statut",
        )
        .order("nom")
        .limit(300),
    () =>
      supabase
        .from("medicaments")
        .select(
          "id, categorie_id, nom, description, principe_actif, dosage, forme, ordonnance_requise, statut",
        )
        .order("nom")
        .limit(300),
  );

  verifierErreur(error);
  return z.array(schemaMedicament).parse(data ?? []);
}

export async function listerCatalogueCentral() {
  const { data, error } = await avecFallbackImage(
    () =>
      supabase
        .from("medicaments")
        .select(
          "id, categorie_id, nom, description, principe_actif, dosage, forme, ordonnance_requise, image_path, statut",
        )
        .eq("statut", "ACTIF")
        .order("nom")
        .limit(300),
    () =>
      supabase
        .from("medicaments")
        .select(
          "id, categorie_id, nom, description, principe_actif, dosage, forme, ordonnance_requise, statut",
        )
        .eq("statut", "ACTIF")
        .order("nom")
        .limit(300),
  );

  verifierErreur(error);
  return z.array(schemaMedicament).parse(data ?? []);
}

export async function listerReservations(): Promise<Reservation[]> {
  const { data, error } = await supabase
    .from("reservations")
    .select(SELECT_RESERVATION)
    .order("date_reservation", { ascending: false })
    .limit(200);

  verifierErreur(error);
  return z.array(schemaReservation).parse(data ?? []);
}

export async function listerReservationsPatient(
  patientId: string,
): Promise<Reservation[]> {
  const { data, error } = await supabase
    .from("reservations")
    .select(SELECT_RESERVATION)
    .eq("patient_id", patientId)
    .order("date_reservation", { ascending: false })
    .limit(200);

  verifierErreur(error);
  return z.array(schemaReservation).parse(data ?? []);
}

export async function listerReservationsPharmacie(
  pharmacieId: string,
): Promise<Reservation[]> {
  const { data, error } = await supabase
    .from("reservations")
    .select(SELECT_RESERVATION)
    .eq("pharmacie_id", pharmacieId)
    .order("date_reservation", { ascending: false })
    .limit(200);

  verifierErreur(error);
  return z.array(schemaReservation).parse(data ?? []);
}

export async function listerDetailsReservation(
  reservationId: string,
): Promise<LigneReservation[]> {
  const { data, error } = await supabase
    .from("details_reservations")
    .select(
      "id, quantite, prix_unitaire, sous_total, stock:stocks_pharmacies!inner(medicament:medicaments!inner(nom, dosage, forme))",
    )
    .eq("reservation_id", reservationId);

  verifierErreur(error);
  return z.array(schemaLigneReservation).parse(data ?? []);
}

export async function listerMesPharmacies(): Promise<
  Pick<Pharmacie, "id" | "nom" | "statut">[]
> {
  const { data, error } = await supabase.rpc("lister_pharmacies_gerees");
  verifierErreur(error);

  return z
    .array(
      z.object({
        pharmacie_id: z.string().uuid(),
        nom: z.string(),
        statut: z.string(),
      }),
    )
    .parse(data ?? [])
    .map(({ pharmacie_id, nom, statut }) => ({
      id: pharmacie_id,
      nom,
      statut,
    }));
}

export async function enregistrerOffre(
  offre: Pick<
    Offre,
    | "pharmacie_id"
    | "medicament_id"
    | "prix_unitaire"
    | "quantite"
    | "disponible"
  >,
): Promise<string> {
  const { data, error } = await supabase.rpc("enregistrer_offre_pharmacie", {
    p_pharmacie_id: offre.pharmacie_id,
    p_medicament_id: offre.medicament_id,
    p_prix_unitaire: offre.prix_unitaire,
    p_quantite: offre.quantite,
    p_disponible: offre.disponible,
  });

  verifierErreur(error);
  return z.string().uuid().parse(data);
}

export async function creerReservation(
  pharmacieId: string,
  lignes: LignePanier[],
  cleIdempotence: string,
): Promise<string> {
  if (
    lignes.length === 0 ||
    lignes.some((ligne) => ligne.pharmacieId !== pharmacieId)
  ) {
    throw new Error(
      "Une réservation doit contenir des offres d'une seule pharmacie.",
    );
  }

  const { data, error } = await avecFallbackImage(
    () =>
      supabase
        .from("stocks_pharmacies")
        .select(SELECT_OFFRE)
        .in(
          "id",
          lignes.map((ligne) => ligne.offreId),
        )
        .eq("pharmacie_id", pharmacieId)
        .eq("disponible", true)
        .gt("quantite", 0)
        .eq("medicament.statut", "ACTIF")
        .eq("pharmacie.statut", "ACTIVE"),
    () =>
      supabase
        .from("stocks_pharmacies")
        .select(SELECT_OFFRE_SANS_IMAGES)
        .in(
          "id",
          lignes.map((ligne) => ligne.offreId),
        )
        .eq("pharmacie_id", pharmacieId)
        .eq("disponible", true)
        .gt("quantite", 0)
        .eq("medicament.statut", "ACTIF")
        .eq("pharmacie.statut", "ACTIVE"),
  );

  verifierErreur(error);
  const offresActuelles = z.array(schemaOffre).parse(data ?? []);
  const parId = new Map(offresActuelles.map((offre) => [offre.id, offre]));

  if (offresActuelles.length !== lignes.length) {
    throw new Error(
      "Une offre n'est plus disponible. Actualisez le catalogue avant de réessayer.",
    );
  }

  for (const ligne of lignes) {
    const offre = parId.get(ligne.offreId);
    if (
      !offre ||
      offre.quantite < ligne.quantite ||
      offre.prix_unitaire !== ligne.prixUnitaire
    ) {
      throw new Error(
        "Le prix ou le stock a changé. Vérifiez le panier avant de confirmer.",
      );
    }
  }

  const { data: reservationId, error: erreurRpc } = await supabase.rpc(
    "creer_reservation_atomique",
    {
      p_pharmacie_id: pharmacieId,
      p_lignes: lignes.map((ligne) => ({
        stock_id: ligne.offreId,
        quantite: ligne.quantite,
        prix_unitaire_attendu: ligne.prixUnitaire,
      })),
      p_cle_idempotence: cleIdempotence,
    },
  );

  verifierErreurRpc(erreurRpc, "creer_reservation_atomique");
  return z.string().uuid().parse(reservationId);
}

export async function annulerReservationPatient(
  reservationId: string,
): Promise<void> {
  const { error } = await supabase.rpc("annuler_reservation_patient", {
    p_reservation_id: reservationId,
  });
  verifierErreur(error);
}

export async function changerStatutReservation(
  reservationId: string,
  statut: Reservation["statut"],
): Promise<void> {
  const { error } = await supabase.rpc("changer_statut_reservation", {
    p_reservation_id: reservationId,
    p_nouveau_statut: statut,
  });
  verifierErreurRpc(error, "changer_statut_reservation");
}

export async function enregistrerPharmacieAdmin(valeurs: {
  id: string | null;
  nom: string;
  description: string | null;
  adresse: string;
  ville: string;
  quartier: string | null;
  telephone: string;
  latitude: number | null;
  longitude: number | null;
  statut: "EN_ATTENTE" | "ACTIVE" | "SUSPENDUE";
}): Promise<string> {
  const { data, error } = await supabase.rpc("admin_enregistrer_pharmacie", {
    p_nom: valeurs.nom,
    p_adresse: valeurs.adresse,
    p_ville: valeurs.ville,
    p_quartier: valeurs.quartier,
    p_telephone: valeurs.telephone,
    p_description: valeurs.description,
    p_latitude: valeurs.latitude,
    p_longitude: valeurs.longitude,
    p_statut: valeurs.statut,
    p_pharmacie_id: valeurs.id,
  });

  verifierErreur(error);
  return z.string().uuid().parse(data);
}

export async function associerPharmacienAdmin(valeurs: {
  pharmacienId: string;
  pharmacieId: string;
  rolePharmacie: "TITULAIRE" | "GERANT" | "PHARMACIEN";
  numeroOrdre: string;
  specialite: string;
  diplome: string;
}): Promise<void> {
  const { error } = await supabase.rpc("admin_associer_pharmacien", {
    p_pharmacien_id: valeurs.pharmacienId,
    p_pharmacie_id: valeurs.pharmacieId,
    p_role_pharmacie: valeurs.rolePharmacie,
    p_numero_ordre: valeurs.numeroOrdre,
    p_specialite: valeurs.specialite,
    p_diplome: valeurs.diplome,
  });

  verifierErreur(error);
}

export async function enregistrerMedicamentAdmin(valeurs: {
  id: string | null;
  categorie_id: string | null;
  nom: string;
  description: string | null;
  principe_actif: string | null;
  dosage: string | null;
  forme: string | null;
  ordonnance_requise: boolean;
  statut: "ACTIF" | "INACTIF";
}): Promise<void> {
  const { data, error } = await supabase.rpc("admin_enregistrer_medicament", {
    p_medicament_id: valeurs.id,
    p_categorie_id: valeurs.categorie_id,
    p_nom: valeurs.nom,
    p_description: valeurs.description,
    p_principe_actif: valeurs.principe_actif,
    p_dosage: valeurs.dosage,
    p_forme: valeurs.forme,
    p_ordonnance_requise: valeurs.ordonnance_requise,
    p_statut: valeurs.statut,
  });

  verifierErreur(error);
  z.string().uuid().parse(data);
}

export async function chargerStatistiquesAdmin(): Promise<{
  pharmacies: number;
  medicaments: number;
  offresActives: number;
  reservations: number;
}> {
  const [pharmacies, medicaments, offres, reservations] = await Promise.all([
    supabase.from("pharmacies").select("id", { count: "exact", head: true }),
    supabase.from("medicaments").select("id", { count: "exact", head: true }),
    supabase
      .from("stocks_pharmacies")
      .select(
        "id, medicament:medicaments!inner(statut), pharmacie:pharmacies!inner(statut)",
        { count: "exact", head: true },
      )
      .eq("disponible", true)
      .gt("quantite", 0)
      .eq("medicament.statut", "ACTIF")
      .eq("pharmacie.statut", "ACTIVE"),
    supabase.from("reservations").select("id", { count: "exact", head: true }),
  ]);

  verifierErreur(pharmacies.error);
  verifierErreur(medicaments.error);
  verifierErreur(offres.error);
  verifierErreur(reservations.error);

  return {
    pharmacies: pharmacies.count ?? 0,
    medicaments: medicaments.count ?? 0,
    offresActives: offres.count ?? 0,
    reservations: reservations.count ?? 0,
  };
}
