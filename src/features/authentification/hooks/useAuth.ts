import { useState } from "react";

import { useAuthStore } from "@/store/auth";

import { connecter, deconnecter, inscrire } from "../depot";

import type {
  IdentifiantConnexion,
  IdentifiantInscription,
} from "../identifiants";

export function useAuth() {
  const setSession = useAuthStore((state) => state.setSession);

  const [isLoading, setIsLoading] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function executer<T>(operation: () => Promise<T>): Promise<T> {
    setIsLoading(true);
    setErreur(null);

    try {
      return await operation();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Une erreur est survenue.";

      setErreur(message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }

  async function seConnecter(identifiant: IdentifiantConnexion) {
    return executer(async () => {
      const data = await connecter(identifiant);
      setSession(data.session);
      return data;
    });
  }

  async function sInscrire(identifiant: IdentifiantInscription) {
    return executer(async () => {
      const data = await inscrire(identifiant);

      if (data.session) {
        setSession(data.session);
      }

      return data;
    });
  }

  async function seDeconnecter() {
    return executer(async () => {
      await deconnecter();
      setSession(null);
    });
  }

  return {
    isLoading,
    erreur,
    seConnecter,
    sInscrire,
    seDeconnecter,
  };
}
