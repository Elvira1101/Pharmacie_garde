import { useQuery } from "@tanstack/react-query";

import {
  listerCategories,
  listerOffresCatalogue,
} from "../services/catalogueService";

export function useCatalogue() {
  const offres = useQuery({
    queryKey: ["catalogue", "offres"],
    queryFn: listerOffresCatalogue,
  });
  const categories = useQuery({
    queryKey: ["catalogue", "categories"],
    queryFn: listerCategories,
  });

  return { offres, categories };
}
