import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton, ChampSaisie, Texte } from "@/components/ui";
import { obtenirUrlImagePublique } from "@/lib/storageImages";
import { useTheme } from "@/theme";

import { useCatalogue } from "../hooks/useCatalogue";
import type { Offre } from "../modeles";
import { usePanierStore } from "../store/panier";

function formaterFCFA(montant: number): string {
  return `${new Intl.NumberFormat("fr-CM", {
    maximumFractionDigits: 0,
  }).format(montant)} FCFA`;
}

function CarteOffre({
  offre,
  quantitePanier,
  onAjouter,
}: {
  offre: Offre;
  quantitePanier: number;
  onAjouter: (offre: Offre) => void;
}) {
  const { couleurs, espacements, rayons } = useTheme();
  const imageUrl = obtenirUrlImagePublique(offre.medicament.image_path);
  const [imageErreurPour, setImageErreurPour] = useState<string | null>(null);
  const imageEnErreur = imageErreurPour === imageUrl;
  const detailsMedicament = [
    offre.medicament.principe_actif,
    offre.medicament.dosage,
    offre.medicament.forme,
  ].filter(Boolean);

  return (
    <View
      style={{
        padding: espacements.m,
        gap: espacements.s,
        borderWidth: 1,
        borderColor: couleurs.bordure,
        borderRadius: rayons.grand,
        backgroundColor: couleurs.surface,
      }}
    >
      <View style={{ flexDirection: "row", gap: espacements.s }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: rayons.moyen,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: couleurs.surfaceSecondaire,
          }}
        >
          {imageUrl && !imageEnErreur ? (
            <Image
              source={{ uri: imageUrl }}
              contentFit="cover"
              cachePolicy="disk"
              transition={150}
              accessibilityLabel={`Photo de ${offre.medicament.nom}`}
              onError={() => setImageErreurPour(imageUrl)}
              style={{ width: "100%", height: "100%" }}
            />
          ) : (
            <Ionicons
              name="medkit-outline"
              size={28}
              color={couleurs.texteSecondaire}
            />
          )}
        </View>
        <View style={{ flex: 1, gap: espacements.xs }}>
          <Texte variante="titre2" poids="gras">
            {offre.medicament.nom}
          </Texte>
          {detailsMedicament.length > 0 ? (
            <Texte variante="secondaire" couleur="texteSecondaire">
              {detailsMedicament.join(" · ")}
            </Texte>
          ) : null}
        </View>
      </View>

      <View style={{ gap: 2 }}>
        <Texte variante="secondaire" poids="semiGras">
          {offre.pharmacie.nom}
        </Texte>
        <Texte variante="legende" couleur="texteSecondaire">
          {[
            offre.pharmacie.adresse,
            offre.pharmacie.quartier,
            offre.pharmacie.ville,
          ]
            .filter(Boolean)
            .join(", ")}
        </Texte>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: espacements.s,
        }}
      >
        <View style={{ gap: 2 }}>
          <Texte variante="titre2" poids="gras" couleur="primaire">
            {formaterFCFA(offre.prix_unitaire)}
          </Texte>
          <Texte variante="legende" couleur="texteSecondaire">
            Disponible auprès de cette pharmacie
          </Texte>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ajouter ${offre.medicament.nom} au panier`}
          accessibilityState={{
            disabled: !offre.disponible || offre.quantite < 1,
          }}
          disabled={!offre.disponible || offre.quantite < 1}
          onPress={() => onAjouter(offre)}
          style={{
            minHeight: 44,
            minWidth: 44,
            paddingHorizontal: espacements.s,
            borderRadius: rayons.moyen,
            backgroundColor: couleurs.primaireConteneur,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: espacements.xs,
            opacity: offre.disponible && offre.quantite > 0 ? 1 : 0.45,
          }}
        >
          <Ionicons name="add" size={20} color={couleurs.primaire} />
          <Texte variante="legende" poids="semiGras" couleur="primaire">
            {quantitePanier > 0 ? `Ajouter (${quantitePanier})` : "Ajouter"}
          </Texte>
        </Pressable>
      </View>
    </View>
  );
}

export function EcranCatalogueMedicaments() {
  const { couleurs, espacements } = useTheme();
  const router = useRouter();
  const { offres, categories } = useCatalogue();
  const ajouter = usePanierStore((state) => state.ajouter);
  const vider = usePanierStore((state) => state.vider);
  const lignesPanier = usePanierStore((state) => state.lignes);
  const [recherche, setRecherche] = useState("");
  const [categorieActive, setCategorieActive] = useState<string | null>(null);

  const resultat = useMemo(() => {
    const terme = recherche.trim().toLocaleLowerCase();
    return (offres.data ?? []).filter((offre) => {
      const correspondCategorie =
        !categorieActive || offre.medicament.categorie_id === categorieActive;
      const texteMedicament = [
        offre.medicament.nom,
        offre.medicament.principe_actif,
        offre.medicament.dosage,
        offre.medicament.forme,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase();
      return correspondCategorie && (!terme || texteMedicament.includes(terme));
    });
  }, [categorieActive, offres.data, recherche]);

  const nombreArticles = Object.values(lignesPanier).reduce(
    (total, ligne) => total + ligne.quantite,
    0,
  );

  function ajouterAuPanier(offre: Offre) {
    const panier = usePanierStore.getState();
    if (panier.pharmacieId && panier.pharmacieId !== offre.pharmacie_id) {
      Alert.alert(
        "Changer de pharmacie ?",
        "Votre panier contient déjà des médicaments provenant d'une autre pharmacie. Vous devez finaliser ou vider votre panier avant de commander dans cette pharmacie.",
        [
          {
            text: "Conserver mon panier actuel",
            style: "cancel",
          },
          {
            text: "Vider mon panier et changer de pharmacie",
            style: "destructive",
            onPress: () => {
              vider();
              const erreur = ajouter(offre);
              if (erreur) Alert.alert("Panier non modifié", erreur);
            },
          },
        ],
      );
      return;
    }

    const erreur = ajouter(offre);
    if (erreur) Alert.alert("Panier non modifié", erreur);
  }

  const entete = (
    <View style={{ gap: espacements.m, paddingBottom: espacements.m }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: espacements.s,
        }}
      >
        <View style={{ flex: 1 }}>
          <Texte variante="titre1" poids="gras">
            Médicaments
          </Texte>
          <Texte variante="secondaire" couleur="texteSecondaire">
            Prix et disponibilités réels des pharmacies.
          </Texte>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ouvrir le panier, ${nombreArticles} article(s)`}
          onPress={() => router.push("/reservation")}
          style={{
            minHeight: 44,
            paddingHorizontal: espacements.s + 2,
            borderRadius: 22,
            backgroundColor: couleurs.primaireConteneur,
            flexDirection: "row",
            alignItems: "center",
            gap: espacements.xs,
          }}
        >
          <Ionicons name="cart-outline" size={18} color={couleurs.primaire} />
          <Texte variante="legende" poids="semiGras" couleur="primaire">
            Panier {nombreArticles}
          </Texte>
        </Pressable>
      </View>

      <ChampSaisie
        etiquette="Rechercher un médicament"
        placeholder="Nom, principe actif, dosage ou forme"
        value={recherche}
        onChangeText={setRecherche}
        autoCapitalize="none"
        returnKeyType="search"
        iconeGauche="search-outline"
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: espacements.s }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: categorieActive === null }}
          onPress={() => setCategorieActive(null)}
          style={{
            minHeight: 40,
            paddingHorizontal: espacements.m,
            borderRadius: 20,
            justifyContent: "center",
            backgroundColor:
              categorieActive === null
                ? couleurs.primaireConteneur
                : couleurs.surface,
            borderWidth: 1,
            borderColor:
              categorieActive === null ? couleurs.primaire : couleurs.bordure,
          }}
        >
          <Texte
            variante="legende"
            poids="semiGras"
            couleur={categorieActive === null ? "primaire" : "texteSecondaire"}
          >
            Toutes
          </Texte>
        </Pressable>
        {(categories.data ?? []).map((categorie) => {
          const selectionnee = categorieActive === categorie.id;
          return (
            <Pressable
              key={categorie.id}
              accessibilityRole="button"
              accessibilityState={{ selected: selectionnee }}
              onPress={() =>
                setCategorieActive(selectionnee ? null : categorie.id)
              }
              style={{
                minHeight: 40,
                paddingHorizontal: espacements.m,
                borderRadius: 20,
                justifyContent: "center",
                backgroundColor: selectionnee
                  ? couleurs.primaireConteneur
                  : couleurs.surface,
                borderWidth: 1,
                borderColor: selectionnee
                  ? couleurs.primaire
                  : couleurs.bordure,
              }}
            >
              <Texte
                variante="legende"
                poids="semiGras"
                couleur={selectionnee ? "primaire" : "texteSecondaire"}
              >
                {categorie.nom}
              </Texte>
            </Pressable>
          );
        })}
      </ScrollView>

      {categories.isError ? (
        <Texte variante="legende" couleur="erreur">
          Les catégories n’ont pas pu être chargées.
        </Texte>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: couleurs.arrierePlan }}
    >
      {offres.isLoading ? (
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: espacements.m,
          }}
        >
          <ActivityIndicator size="large" color={couleurs.primaire} />
          <Texte variante="secondaire" couleur="texteSecondaire">
            Chargement du catalogue Supabase…
          </Texte>
        </View>
      ) : offres.isError ? (
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            padding: espacements.m,
            gap: espacements.m,
          }}
        >
          <Texte variante="titre2" poids="gras">
            Catalogue indisponible
          </Texte>
          <Texte variante="secondaire" couleur="erreur">
            {offres.error instanceof Error
              ? offres.error.message
              : "Une erreur est survenue pendant le chargement."}
          </Texte>
          <Bouton
            libelle="Réessayer"
            icone="refresh-outline"
            onPress={() => void offres.refetch()}
          />
        </View>
      ) : (
        <FlatList
          data={resultat}
          keyExtractor={(offre) => offre.id}
          renderItem={({ item }) => (
            <CarteOffre
              offre={item}
              quantitePanier={lignesPanier[item.id]?.quantite ?? 0}
              onAjouter={ajouterAuPanier}
            />
          )}
          ListHeaderComponent={entete}
          ListEmptyComponent={
            <View
              style={{
                alignItems: "center",
                paddingVertical: espacements.xl,
                gap: espacements.s,
              }}
            >
              <Texte variante="titre2" poids="semiGras">
                {offres.data?.length
                  ? "Aucun résultat"
                  : "Aucune offre disponible"}
              </Texte>
              <Texte
                variante="secondaire"
                couleur="texteSecondaire"
                style={{ textAlign: "center" }}
              >
                {offres.data?.length
                  ? "Essayez un autre nom ou une autre catégorie."
                  : "Aucune offre active avec un stock positif n’est actuellement enregistrée."}
              </Texte>
            </View>
          }
          contentContainerStyle={{
            padding: espacements.m,
            paddingBottom: espacements.xl,
            gap: espacements.s + espacements.xs,
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </SafeAreaView>
  );
}
