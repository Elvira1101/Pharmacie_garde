import {
  connecter as connecterAvecTelephone,
  deconnecter,
  inscrire as inscrireAvecTelephone,
} from "@/features/authentification/depot";

/**
 * Données nécessaires à l'inscription.
 */
export interface InscriptionData {
  nom: string;
  telephone: string;
  motDePasse: string;
}

/**
 * Données nécessaires à la connexion.
 */
export interface ConnexionData {
  telephone: string;
  motDePasse: string;
}

/**
 * Retourner le numéro local attendu par le dépôt d'authentification.
 */
function normaliserTelephone(telephone: string): string {
  const chiffres = telephone.replace(/\D/g, "");

  if (chiffres.length === 9) return chiffres;
  if (chiffres.length === 12 && chiffres.startsWith("237")) {
    return chiffres.slice(3);
  }

  throw new Error("Veuillez entrer un numéro de téléphone camerounais valide.");
}

/**
 * Créer un compte utilisateur.
 */

export async function inscrireUtilisateur({
  nom,
  telephone,
  motDePasse,
}: InscriptionData) {
  const nomComplet = nom.trim();

  if (!nomComplet) {
    throw new Error("Veuillez saisir votre nom.");
  }

  if (motDePasse.length < 8) {
    throw new Error("Le mot de passe doit contenir au moins 8 caractères.");
  }

  const data = await inscrireAvecTelephone({
    nom: nomComplet,
    telephone: normaliserTelephone(telephone),
    motDePasse,
    role: "utilisateur",
  });

  if (!data.user) {
    throw new Error("Aucun utilisateur retourné par Supabase.");
  }

  return data;
}

/**
 * Connecter un utilisateur existant.
 */
export async function connecterUtilisateur({
  telephone,
  motDePasse,
}: ConnexionData) {
  return connecterAvecTelephone({
    telephone: normaliserTelephone(telephone),
    motDePasse,
  });
}

/**
 * Déconnecter l'utilisateur.
 */
export async function deconnecterUtilisateur() {
  await deconnecter();
}
