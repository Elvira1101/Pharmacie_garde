/**
 * Service de gestion de la session utilisateur.
 */

interface SessionDependencies {
  deconnecter: () => Promise<void>;
}

/**
 * Crée le service de session à partir de la fonction de déconnexion.
 */
export function creerServiceSession({ deconnecter }: SessionDependencies) {
  return {
    async fermerSession(): Promise<void> {
      await deconnecter();
    },
  };
}
