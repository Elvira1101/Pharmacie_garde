export interface IdentifiantConnexion {
  telephone: string;
  motDePasse: string;
}

export interface IdentifiantInscription {
  telephone: string;
  motDePasse: string;
  nom: string;
  role: string;
}

export interface ResultatAuthentification {
  succes: boolean;
  message: string;
}
