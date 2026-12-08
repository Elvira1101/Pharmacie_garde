import { z } from "zod";

import { supabase } from "@/lib/supabase";

import { schemaPharmacie, type Pharmacie } from "@/features/catalogue/modeles";

const schemaFavori = z.object({
  pharmacie_id: z.string().uuid(),
  pharmacie: schemaPharmacie,
});

export async function listerPharmaciesActives(): Promise<Pharmacie[]> {
  const { data, error } = await supabase
    .from("pharmacies")
    .select(
      "id, nom, description, adresse, ville, quartier, telephone, image_path, statut",
    )
    .eq("statut", "ACTIVE")
    .order("nom");

  if (error) throw new Error(error.message);
  return z.array(schemaPharmacie).parse(data ?? []);
}

export async function obtenirPharmacieActive(
  pharmacieId: string,
): Promise<Pharmacie> {
  const { data, error } = await supabase
    .from("pharmacies")
    .select(
      "id, nom, description, adresse, ville, quartier, telephone, image_path, statut",
    )
    .eq("id", pharmacieId)
    .eq("statut", "ACTIVE")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("Cette pharmacie n'est pas disponible.");
  return schemaPharmacie.parse(data);
}

export async function listerFavoris(patientId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("favoris")
    .select(
      "pharmacie_id, pharmacie:pharmacies!inner(id, nom, description, adresse, ville, quartier, telephone, image_path, statut)",
    )
    .eq("patient_id", patientId);

  if (error) throw new Error(error.message);
  return z
    .array(schemaFavori)
    .parse(data ?? [])
    .map((favori) => favori.pharmacie_id);
}

export async function listerPharmaciesFavorites(
  patientId: string,
): Promise<Pharmacie[]> {
  const { data, error } = await supabase
    .from("favoris")
    .select(
      "pharmacie_id, pharmacie:pharmacies!inner(id, nom, description, adresse, ville, quartier, telephone, image_path, statut)",
    )
    .eq("patient_id", patientId);

  if (error) throw new Error(error.message);
  return z
    .array(schemaFavori)
    .parse(data ?? [])
    .map((favori) => favori.pharmacie)
    .filter((pharmacie) => pharmacie.statut === "ACTIVE");
}

export async function ajouterFavori(
  patientId: string,
  pharmacieId: string,
): Promise<void> {
  const { error } = await supabase.from("favoris").insert({
    patient_id: patientId,
    pharmacie_id: pharmacieId,
  });
  if (error) throw new Error(error.message);
}

export async function retirerFavori(
  patientId: string,
  pharmacieId: string,
): Promise<void> {
  const { error } = await supabase
    .from("favoris")
    .delete()
    .eq("patient_id", patientId)
    .eq("pharmacie_id", pharmacieId);

  if (error) throw new Error(error.message);
}
