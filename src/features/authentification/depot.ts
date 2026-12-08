import { supabase } from "@/lib/supabase";
import { chiffresSeulement } from "@/utils/validation";

import type {
  IdentifiantConnexion,
  IdentifiantInscription,
} from "./identifiants";

function normaliserTelephone(telephone: string): string {
  const chiffres = chiffresSeulement(telephone);

  if (chiffres.length !== 9 || !/^[62]/.test(chiffres)) {
    throw new Error("Numéro de téléphone camerounais invalide.");
  }

  return `237${chiffres}`;
}

function genererEmailTechnique(telephone: string): string {
  return `${normaliserTelephone(telephone)}@auth.pharmacie-garde.app`;
}

export async function inscrire({
  nom,
  telephone,
  motDePasse,
}: IdentifiantInscription) {
  const telephoneNormalise = normaliserTelephone(telephone);
  const email = `${telephoneNormalise}@auth.pharmacie-garde.app`;

  const { data, error } = await supabase.auth.signUp({
    email,
    password: motDePasse,
    options: {
      data: {
        nom: nom.trim(),
        telephone: telephoneNormalise,
      },
    },
  });

  if (error) throw error;

  return data;
}

export async function connecter(identifiant: IdentifiantConnexion) {
  const email = genererEmailTechnique(identifiant.telephone);

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: identifiant.motDePasse,
  });

  if (error) throw error;

  return data;
}

export async function deconnecter() {
  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}
