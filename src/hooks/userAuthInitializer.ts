import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/auth";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";

export function useAuthInitializer() {
  const setSession = useAuthStore((state) => state.setSession);
  const setLoading = useAuthStore((state) => state.setLoading);

  useEffect(() => {
    let receivedAuthEvent = false;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      receivedAuthEvent = true;
      setSession(session);
      setLoading(false);
    });

    const appStateSubscription =
      Platform.OS === "web"
        ? null
        : AppState.addEventListener("change", (state) => {
            const refresh =
              state === "active"
                ? supabase.auth.startAutoRefresh()
                : supabase.auth.stopAutoRefresh();

            void refresh.catch((error: unknown) => {
              console.error("Erreur de rafraîchissement de session :", error);
            });
          });

    if (Platform.OS !== "web") {
      const refresh =
        AppState.currentState === "active"
          ? supabase.auth.startAutoRefresh()
          : supabase.auth.stopAutoRefresh();

      void refresh.catch((error: unknown) => {
        console.error("Erreur de rafraîchissement de session :", error);
      });
    }

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        if (!receivedAuthEvent) setSession(data.session);
      })
      .catch((error: unknown) => {
        console.error("Erreur de restauration de session :", error);
        if (!receivedAuthEvent) setSession(null);
      })
      .finally(() => setLoading(false));

    return () => {
      subscription.unsubscribe();
      appStateSubscription?.remove();
      if (Platform.OS !== "web") {
        void supabase.auth.stopAutoRefresh().catch((error: unknown) => {
          console.error(
            "Erreur d'arrêt du rafraîchissement de session :",
            error,
          );
        });
      }
    };
  }, [setSession, setLoading]);
}
