export type CodeOperateur = "mtn" | "orange";

export type OperateurMobile = {
  code: CodeOperateur;
  nom: string;
  sousTitre: string;
};

export const MONTANT_RESERVATION_FCFA = "1 500";
export const MEDICAMENT_PAR_DEFAUT = "Paracétamol 500 mg";
export const QUANTITE_PAR_DEFAUT = "1 boîte";

/** Opérateurs de paiement mobile disponibles au Cameroun. */
export const OPERATEURS_MOBILES: OperateurMobile[] = [
  {
    code: "mtn",
    nom: "MTN MoMo",
    sousTitre: "MTN Mobile Money Cameroun",
  },
  {
    code: "orange",
    nom: "Orange Money",
    sousTitre: "Orange Money Cameroun",
  },
];
