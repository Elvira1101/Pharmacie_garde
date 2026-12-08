import { z } from "zod";

const entierNonNegatif = z
  .union([z.number(), z.string()])
  .transform(Number)
  .pipe(z.number().int().nonnegative());

export const schemaPharmacie = z.object({
  id: z.string().uuid(),
  nom: z.string(),
  description: z.string().nullable().optional(),
  adresse: z.string(),
  ville: z.string(),
  quartier: z.string().nullable().optional(),
  telephone: z.string().nullable().optional(),
  image_path: z.string().nullable().optional(),
  statut: z.string(),
});

export const schemaMedicament = z.object({
  id: z.string().uuid(),
  categorie_id: z.string().uuid().nullable(),
  nom: z.string(),
  description: z.string().nullable().optional(),
  principe_actif: z.string().nullable().optional(),
  dosage: z.string().nullable().optional(),
  forme: z.string().nullable().optional(),
  ordonnance_requise: z.boolean(),
  image_path: z.string().nullable().optional(),
  statut: z.string(),
});

export const schemaOffre = z.object({
  id: z.string().uuid(),
  pharmacie_id: z.string().uuid(),
  medicament_id: z.string().uuid(),
  prix_unitaire: entierNonNegatif,
  quantite: entierNonNegatif,
  disponible: z.boolean(),
  updated_at: z.string().nullable().optional(),
  medicament: schemaMedicament,
  pharmacie: schemaPharmacie,
});

export const schemaCategorie = z.object({
  id: z.string().uuid(),
  nom: z.string(),
});

export const schemaProfil = z.object({
  id: z.string().uuid(),
  nom: z.string(),
  prenom: z.string().nullable().optional(),
  telephone: z.string().nullable().optional(),
  type_utilisateur: z.enum(["PATIENT", "PHARMACIEN", "ADMIN"]),
  statut: z.enum(["ACTIF", "INACTIF", "BLOQUE"]),
});

export const schemaReservation = z.object({
  id: z.string().uuid(),
  numero_reservation: z.string(),
  patient_id: z.string().uuid(),
  pharmacie_id: z.string().uuid(),
  date_reservation: z.string(),
  date_retrait_prevue: z.string().nullable(),
  statut: z.enum([
    "EN_ATTENTE",
    "CONFIRMEE",
    "PRETE",
    "RECUPEREE",
    "ANNULEE",
    "REFUSEE",
    "EXPIREE",
  ]),
  montant_total: entierNonNegatif,
  commentaire: z.string().nullable(),
});

export const schemaLigneReservation = z.object({
  id: z.string().uuid(),
  quantite: z.number().int().positive(),
  prix_unitaire: entierNonNegatif,
  sous_total: entierNonNegatif,
  stock: z.object({
    medicament: z.object({
      nom: z.string(),
      dosage: z.string().nullable().optional(),
      forme: z.string().nullable().optional(),
    }),
  }),
});

export type Pharmacie = z.infer<typeof schemaPharmacie>;
export type Medicament = z.infer<typeof schemaMedicament>;
export type Offre = z.infer<typeof schemaOffre>;
export type Categorie = z.infer<typeof schemaCategorie>;
export type Profil = z.infer<typeof schemaProfil>;
export type Reservation = z.infer<typeof schemaReservation>;
export type LigneReservation = z.infer<typeof schemaLigneReservation>;
