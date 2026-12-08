import { supabase } from "@/lib/supabase";

export const BUCKET_IMAGES_CATALOGUE = "pharmacie-images";

export function obtenirUrlImagePublique(
  chemin: string | null | undefined,
): string | null {
  const cheminNormalise = chemin?.trim();
  if (
    !cheminNormalise ||
    !/^(medicaments|pharmacies)\/[0-9a-f-]{36}\/[^/\\?#]+$/i.test(
      cheminNormalise,
    )
  ) {
    return null;
  }

  const { data } = supabase.storage
    .from(BUCKET_IMAGES_CATALOGUE)
    .getPublicUrl(cheminNormalise);

  return data.publicUrl;
}
