import {
  dehydrate,
  hydrate,
  type DehydratedState,
  type QueryClient,
} from "@tanstack/react-query";

import { chargerCacheLocal, sauvegarderCacheLocal } from "./baseLocale";

function scopeUtilisateur(utilisateurId: string, role: string): string {
  return `${utilisateurId}:${role}`;
}

function autoriserCleQuery(cle: readonly unknown[], role: string): boolean {
  const domaine = cle[0];
  if (role === "PATIENT") {
    return (
      domaine === "catalogue" ||
      domaine === "pharmacies" ||
      domaine === "favoris" ||
      domaine === "reservations"
    );
  }
  if (role === "PHARMACIEN") {
    return domaine === "catalogue" || domaine === "pharmacien";
  }
  return false;
}

function decoderCache(payload: string): DehydratedState {
  let valeur: unknown;
  try {
    valeur = JSON.parse(payload);
  } catch {
    throw new Error("Le cache de données local est illisible.");
  }

  if (
    typeof valeur !== "object" ||
    valeur === null ||
    !("queries" in valeur) ||
    !Array.isArray(valeur.queries) ||
    !("mutations" in valeur) ||
    !Array.isArray(valeur.mutations)
  ) {
    throw new Error("Le cache local ne respecte pas le format attendu.");
  }

  return valeur as DehydratedState;
}

export async function restaurerCacheRequetes(
  queryClient: QueryClient,
  utilisateurId: string,
  role: string,
): Promise<string | null> {
  if (role === "ADMIN") return null;

  const cache = await chargerCacheLocal(scopeUtilisateur(utilisateurId, role));
  if (!cache) return null;

  hydrate(queryClient, decoderCache(cache.payload));
  return cache.synchronise_le;
}

export async function persisterCacheRequetes(
  queryClient: QueryClient,
  utilisateurId: string,
  role: string,
): Promise<void> {
  if (role === "ADMIN") return;

  const cache = dehydrate(queryClient, {
    shouldDehydrateQuery: (query) =>
      query.state.status === "success" &&
      autoriserCleQuery(query.queryKey, role),
  });
  await sauvegarderCacheLocal(
    scopeUtilisateur(utilisateurId, role),
    JSON.stringify(cache),
  );
}
