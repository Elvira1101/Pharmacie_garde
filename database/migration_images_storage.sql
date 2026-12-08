-- Public media for non-sensitive catalogue and pharmacy images only.
-- Do not put prescriptions or other private files in this bucket.
BEGIN;

ALTER TABLE public.medicaments
  ADD COLUMN IF NOT EXISTS image_path text;
ALTER TABLE public.pharmacies
  ADD COLUMN IF NOT EXISTS image_path text;

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public.medicaments'::regclass
      AND conname = 'medicaments_image_path_prefix_check'
  ) THEN
    ALTER TABLE public.medicaments
      ADD CONSTRAINT medicaments_image_path_prefix_check
      CHECK (
        image_path IS NULL
        OR (
          image_path LIKE 'medicaments/' || id::text || '/%'
          AND image_path !~ '(^|/)\.\.?(/|$)'
          AND image_path !~ '[?#]'
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public.pharmacies'::regclass
      AND conname = 'pharmacies_image_path_prefix_check'
  ) THEN
    ALTER TABLE public.pharmacies
      ADD CONSTRAINT pharmacies_image_path_prefix_check
      CHECK (
        image_path IS NULL
        OR (
          image_path LIKE 'pharmacies/' || id::text || '/%'
          AND image_path !~ '(^|/)\.\.?(/|$)'
          AND image_path !~ '[?#]'
        )
      );
  END IF;
END
$migration$;

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'pharmacie-images',
  'pharmacie-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DO $bucket_check$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id = 'pharmacie-images'
      AND public = true
  ) THEN
    RAISE EXCEPTION
      'Le bucket pharmacie-images existe mais n''est pas public. Vérifiez sa configuration avant de poursuivre.';
  END IF;
END
$bucket_check$;

DROP POLICY IF EXISTS pharmacie_images_admin_select ON storage.objects;
CREATE POLICY pharmacie_images_admin_select
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'pharmacie-images'
    AND (SELECT public.est_admin())
  );

DROP POLICY IF EXISTS pharmacie_images_admin_insert ON storage.objects;
CREATE POLICY pharmacie_images_admin_insert
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'pharmacie-images'
    AND (SELECT public.est_admin())
    AND (
      (
        (storage.foldername(name))[1] = 'medicaments'
        AND EXISTS (
          SELECT 1
          FROM public.medicaments AS m
          WHERE m.id::text = (storage.foldername(name))[2]
        )
      )
      OR (
        (storage.foldername(name))[1] = 'pharmacies'
        AND EXISTS (
          SELECT 1
          FROM public.pharmacies AS ph
          WHERE ph.id::text = (storage.foldername(name))[2]
        )
      )
    )
  );

DROP POLICY IF EXISTS pharmacie_images_admin_update ON storage.objects;
CREATE POLICY pharmacie_images_admin_update
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'pharmacie-images'
    AND (SELECT public.est_admin())
  )
  WITH CHECK (
    bucket_id = 'pharmacie-images'
    AND (SELECT public.est_admin())
  );

DROP POLICY IF EXISTS pharmacie_images_admin_delete ON storage.objects;
CREATE POLICY pharmacie_images_admin_delete
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'pharmacie-images'
    AND (SELECT public.est_admin())
  );

CREATE OR REPLACE FUNCTION public.admin_definir_image_medicament(
  p_medicament_id uuid,
  p_image_path text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.est_admin() THEN
    RAISE EXCEPTION 'Accès administrateur requis' USING ERRCODE = '42501';
  END IF;

  IF p_image_path IS NOT NULL AND (
    p_image_path NOT LIKE 'medicaments/' || p_medicament_id::text || '/%'
    OR p_image_path ~ '(^|/)\.\.?(/|$)'
    OR p_image_path ~ '[?#]'
    OR NOT EXISTS (
      SELECT 1
      FROM storage.objects AS object
      WHERE object.bucket_id = 'pharmacie-images'
        AND object.name = p_image_path
    )
  ) THEN
    RAISE EXCEPTION 'Chemin d''image invalide ou fichier introuvable'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.medicaments
  SET image_path = p_image_path
  WHERE id = p_medicament_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Médicament introuvable' USING ERRCODE = '22023';
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_definir_image_pharmacie(
  p_pharmacie_id uuid,
  p_image_path text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.est_admin() THEN
    RAISE EXCEPTION 'Accès administrateur requis' USING ERRCODE = '42501';
  END IF;

  IF p_image_path IS NOT NULL AND (
    p_image_path NOT LIKE 'pharmacies/' || p_pharmacie_id::text || '/%'
    OR p_image_path ~ '(^|/)\.\.?(/|$)'
    OR p_image_path ~ '[?#]'
    OR NOT EXISTS (
      SELECT 1
      FROM storage.objects AS object
      WHERE object.bucket_id = 'pharmacie-images'
        AND object.name = p_image_path
    )
  ) THEN
    RAISE EXCEPTION 'Chemin d''image invalide ou fichier introuvable'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.pharmacies
  SET image_path = p_image_path
  WHERE id = p_pharmacie_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pharmacie introuvable' USING ERRCODE = '22023';
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_definir_image_medicament(uuid, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_definir_image_medicament(uuid, text)
  TO authenticated;

REVOKE ALL ON FUNCTION public.admin_definir_image_pharmacie(uuid, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_definir_image_pharmacie(uuid, text)
  TO authenticated;

COMMIT;
