import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EnteteAppOfficine } from "@/components/branding";
import { Bouton, ChampSaisie, Texte } from "@/components/ui";
import { PrefixeTelephone } from "@/features/authentification";
import { pharmaciesService } from "@/features/pharmacies";
import { useTheme } from "@/theme";
import { formaterTelephone } from "@/utils/validation";

import { BannierePaiementIndisponible } from "../components/BannierePaiementIndisponible";
import { RecapitulatifPaiement } from "../components/RecapitulatifPaiement";
import { SelecteurPaiementMobile } from "../components/SelecteurPaiementMobile";
import { schemaPayeur, type DonneesPayeur } from "../schemas/paiementSchema";
import {
  MEDICAMENT_PAR_DEFAUT,
  QUANTITE_PAR_DEFAUT,
  type CodeOperateur,
} from "../data/operateurs";

/** Écran 7 — Paiement en attente de l'intégration d'un prestataire. */
export function EcranPaiement() {
  const { couleurs, espacements, rayons } = useTheme();
  const router = useRouter();
  const { id, medicament, quantite } = useLocalSearchParams<{
    id?: string;
    medicament?: string;
    quantite?: string;
  }>();

  const [operateur, setOperateur] = useState<CodeOperateur>("mtn");
  const { control } = useForm<DonneesPayeur>({
    resolver: zodResolver(schemaPayeur),
    mode: "onBlur",
    defaultValues: { nom: "", telephone: "" },
  });

  const pharmacie = pharmaciesService.obtenirPharmacieParId(id);
  const nomMedicament =
    medicament && medicament.trim().length > 0
      ? medicament
      : MEDICAMENT_PAR_DEFAUT;
  const quantiteAffichee =
    quantite && quantite.trim().length > 0 ? quantite : QUANTITE_PAR_DEFAUT;

  function retour() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.dismissTo("/accueil");
    }
  }

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={{ flex: 1, backgroundColor: couleurs.arrierePlan }}
    >
      <EnteteAppOfficine titre="Détails Pharmacie" onRetour={retour} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: espacements.m,
          gap: espacements.m + espacements.xs,
        }}
      >
        {/* Barre locale : ‹ Retour | Paiement de la réservation */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: espacements.m,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retour au formulaire de réservation"
            hitSlop={espacements.s}
            onPress={retour}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 2,
              paddingVertical: espacements.xs,
            }}
          >
            <Ionicons name="chevron-back" size={20} color={couleurs.primaire} />
            <Texte variante="secondaire" poids="semiGras" couleur="primaire">
              Retour
            </Texte>
          </Pressable>

          <Texte
            variante="titre2"
            poids="gras"
            accessibilityRole="header"
            numberOfLines={1}
            style={{ flex: 1 }}
          >
            Paiement de la réservation
          </Texte>
        </View>

        <BannierePaiementIndisponible />

        <View style={{ gap: espacements.m }}>
          <View style={{ gap: espacements.xs }}>
            <Texte variante="titre2" poids="gras">
              Coordonnées du payeur
            </Texte>
            <Texte variante="legende" couleur="texteSecondaire">
              Saisissez le nom et le numéro de la personne qui effectuera le
              paiement. Ces coordonnées ne sont pas envoyées tant que le
              paiement reste indisponible.
            </Texte>
          </View>

          <Controller
            control={control}
            name="nom"
            render={({ field: { onBlur, onChange, value }, fieldState }) => (
              <ChampSaisie
                etiquette="Nom complet du payeur"
                placeholder="Ex. Marie Ngo"
                autoComplete="name"
                textContentType="name"
                autoCapitalize="words"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                erreur={fieldState.error?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="telephone"
            render={({ field: { onBlur, onChange, value }, fieldState }) => (
              <ChampSaisie
                etiquette="Téléphone du payeur"
                indice="Orange / MTN / Camtel"
                prefixe={<PrefixeTelephone />}
                iconeGauche="call-outline"
                placeholder="6XX XX XX XX"
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                maxLength={12}
                value={value}
                onBlur={onBlur}
                onChangeText={(texte) => onChange(formaterTelephone(texte))}
                erreur={fieldState.error?.message}
              />
            )}
          />
        </View>

        {/* Carte récapitulatif */}
        <RecapitulatifPaiement
          nomPharmacie={pharmacie.nom}
          medicament={nomMedicament}
          quantite={quantiteAffichee}
        />

        {/* Sélecteur MTN MoMo / Orange Money */}
        <SelecteurPaiementMobile valeur={operateur} onChange={setOperateur} />

        {/* Aucun appel au prestataire n'est effectué */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: espacements.s + espacements.xs,
            padding: espacements.m - espacements.xs,
            borderRadius: rayons.moyen,
            backgroundColor: couleurs.surfaceSecondaire,
            borderWidth: 1,
            borderColor: couleurs.bordure,
          }}
        >
          <Ionicons
            name="hand-left-outline"
            size={20}
            color={couleurs.primaire}
          />
          <Texte
            variante="legende"
            couleur="texteSecondaire"
            style={{ flex: 1 }}
          >
            Le choix du prestataire est informatif. Aucune invite USSD ni
            demande de paiement ne sera envoyée.
          </Texte>
        </View>

        {/* Bouton principal + mention de certification */}
        <View style={{ gap: espacements.s + 2 }}>
          <Bouton
            libelle="Paiement indisponible"
            icone="time-outline"
            desactive
          />

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: espacements.xs + 2,
            }}
          >
            <Ionicons
              name="information-circle-outline"
              size={14}
              color={couleurs.texteSecondaire}
            />
            <Texte
              variante="legende"
              couleur="texteSecondaire"
              style={{ textAlign: "center" }}
            >
              Le montant et le statut devront être vérifiés côté serveur.
            </Texte>
          </View>
          <Texte
            variante="legende"
            couleur="texteSecondaire"
            style={{ textAlign: "center" }}
          >
            Un reçu ne pourra être émis qu’après validation du paiement par le
            prestataire côté serveur.
          </Texte>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
