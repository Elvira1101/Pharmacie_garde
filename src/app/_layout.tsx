import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { FavorisProvider } from "@/features/pharmacies";
import { useAuthInitializer } from "@/hooks/userAuthInitializer";
import { useAuthStore } from "@/store/auth";
import { ThemeProvider, policesACharger, useTheme } from "@/theme";

SplashScreen.preventAutoHideAsync();

function NavigateurRacine() {
  const { couleurs, estSombre } = useTheme();
  const session = useAuthStore((state) => state.session);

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
          <Stack.Screen name="inscription" />
        </Stack.Protected>

        {/* Routes accessibles après connexion */}
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(onglets)" />

          <Stack.Screen
            name="reservation"
            options={{
              presentation: "modal",
              animation: "slide_from_bottom",
            }}
          />

          <Stack.Screen name="paiement" />

          <Stack.Screen
            name="paiement-confirme"
            options={{
              presentation: "modal",
              animation: "slide_from_bottom",
            }}
          />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function LayoutRacine() {
  const [polices, erreurPolices] = useFonts(policesACharger);
  const pret = polices || erreurPolices;

  useAuthInitializer();

  const isAuthLoading = useAuthStore((state) => state.isLoading);

  useEffect(() => {
    if (pret && !isAuthLoading) {
      SplashScreen.hideAsync();
    }
  }, [pret, isAuthLoading]);

  if (!pret || isAuthLoading) return null;

  return (
    <ThemeProvider>
      <FavorisProvider>
        <NavigateurRacine />
      </FavorisProvider>
    </ThemeProvider>
  );
}
