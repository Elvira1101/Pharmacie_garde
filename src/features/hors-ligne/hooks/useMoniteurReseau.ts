import { useNetworkState } from "expo-network";
import { onlineManager } from "@tanstack/react-query";
import { useEffect } from "react";

import { useEtatHorsLigne } from "../store/useEtatHorsLigne";

export function useMoniteurReseau(): void {
  const etatReseau = useNetworkState();
  const setConnexion = useEtatHorsLigne((state) => state.setConnexion);

  useEffect(() => {
    const estConnecte =
      etatReseau.isInternetReachable ?? etatReseau.isConnected;

    if (estConnecte === undefined) {
      setConnexion("INCONNUE");
      return;
    }

    onlineManager.setOnline(estConnecte);
    setConnexion(estConnecte ? "CONNECTEE" : "HORS_LIGNE");
  }, [etatReseau.isConnected, etatReseau.isInternetReachable, setConnexion]);
}
