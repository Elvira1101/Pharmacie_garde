import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { FavorisProvider } from "@/features/pharmacies";
import { BandeauEtatReseau } from "@/features/hors-ligne/components/BandeauEtatReseau";
import { CacheRequetesProvider } from "@/features/hors-ligne/components/CacheRequetesProvider";
import { useMoniteurReseau } from "@/features/hors-ligne/hooks/useMoniteurReseau";
import { useAuthInitializer } from "@/hooks/userAuthInitializer";
import { useProfileInitializer } from "@/hooks/useProfileInitializer";
import { useAuthStore } from "@/store/auth";
import { ThemeProvider, policesACharger, useTheme } from "@/theme";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function InitialiseurProfil({ children }: { children: React.ReactNode }) {
  useProfileInitializer();
  return children;
}

function NavigateurRacine() {
  const { couleurs, estSombre } = useTheme();
  const session = useAuthStore((state) => state.session);
  const profil = useAuthStore((state) => state.profil);
  const profilLoading = useAuthStore((state) => state.profilLoading);
  const inscriptionConfirmationEnCours = useAuthStore(
    (state) => state.inscriptionConfirmationEnCours,
  );

  useMoniteurReseau();

  const patientActif =
    profil?.type_utilisateur === "PATIENT" && profil.statut === "ACTIF";
  const pharmacienActif =
    profil?.type_utilisateur === "PHARMACIEN" && profil.statut === "ACTIF";
  const adminActif =
    profil?.type_utilisateur === "ADMIN" && profil.statut === "ACTIF";

  return (
    <>
      <StatusBar style={estSombre ? "light" : "dark"} />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: couleurs.arrierePlan,
          },
        }}
      >
        {/* Route d'entrée */}
        <Stack.Screen name="index" />

        {/* Routes accessibles sans connexion */}
        <Stack.Protected guard={!session}>
          <Stack.Screen name="bienvenue" />
          <Stack.Screen name="connexion" />
        </Stack.Protected>

        <Stack.Protected guard={!session || inscriptionConfirmationEnCours}>
          <Stack.Screen name="inscription" />
        </Stack.Protected>

        {/* Routes accessibles après connexion */}
        <Stack.Protected guard={!!session && patientActif}>
          <Stack.Screen name="(onglets)" />
          <Stack.Screen name="catalogue" />
          <Stack.Screen name="mes-reservations" />

          <Stack.Screen
            name="reservation"
            options={{
              presentation: "modal",
              animation: "slide_from_bottom",
            }}
          />

          <Stack.Screen name="paiement" options={{ presentation: "card" }} />

          <Stack.Screen
            name="paiement-confirme"
            options={{
              presentation: "modal",
              animation: "slide_from_bottom",
            }}
          />
        </Stack.Protected>

        <Stack.Protected guard={!!session && pharmacienActif}>
          <Stack.Screen name="pharmacien" />
          <Stack.Screen name="profil-pharmacien" />
        </Stack.Protected>

        <Stack.Protected guard={!!session && adminActif}>
          <Stack.Screen name="admin" />
        </Stack.Protected>

        <Stack.Protected
          guard={
            !!session &&
            !profilLoading &&
            !patientActif &&
            !pharmacienActif &&
            !adminActif
          }
        >
          <Stack.Screen name="acces-refuse" />
        </Stack.Protected>
      </Stack>
      <BandeauEtatReseau />
    </>
  );
}

export default function LayoutRacine() {
  const [polices, erreurPolices] = useFonts(policesACharger);
  const pret = polices || erreurPolices;

  useAuthInitializer();

  const isAuthLoading = useAuthStore((state) => state.isLoading);
  const session = useAuthStore((state) => state.session);
  const profilLoading = useAuthStore((state) => state.profilLoading);

  useEffect(() => {
    if (pret && !isAuthLoading && (!session || !profilLoading)) {
      SplashScreen.hideAsync();
    }
  }, [pret, isAuthLoading, profilLoading, session]);

  if (!pret || isAuthLoading) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <InitialiseurProfil>
          <CacheRequetesProvider>
            <FavorisProvider>
              <NavigateurRacine />
            </FavorisProvider>
          </CacheRequetesProvider>
        </InitialiseurProfil>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
