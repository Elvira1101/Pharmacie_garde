import { z } from "zod";

import { validerNom, validerTelephone } from "@/utils/validation";

export const schemaPayeur = z.object({
  nom: z
    .string()
    .trim()
    .refine((nom) => !validerNom(nom), {
      message: "Indiquez le nom complet du payeur",
    }),
  telephone: z.string().refine((telephone) => !validerTelephone(telephone), {
    message: "Numéro invalide (ex. 6XX XX XX XX)",
  }),
});

export type DonneesPayeur = z.infer<typeof schemaPayeur>;
