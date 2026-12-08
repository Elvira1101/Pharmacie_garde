-- Migration additive du circuit catalogue, stock et reservation.
-- Revuee par rapport au schema public existant. Ne pas executer en production
-- avant validation et sauvegarde ; aucune donnee metier n'est creee ici.

BEGIN;

ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS cle_idempotence text,
  ADD COLUMN IF NOT EXISTS empreinte_requete jsonb;

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public.reservations'::regclass
      AND conname = 'reservations_idempotency_pair_check'
  ) THEN
    ALTER TABLE public.reservations
      ADD CONSTRAINT reservations_idempotency_pair_check
      CHECK ((cle_idempotence IS NULL) = (empreinte_requete IS NULL));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public.reservations'::regclass
      AND conname = 'reservations_idempotency_key_length_check'
  ) THEN
    ALTER TABLE public.reservations
      ADD CONSTRAINT reservations_idempotency_key_length_check
      CHECK (
        cle_idempotence IS NULL
        OR pg_catalog.char_length(cle_idempotence) BETWEEN 8 AND 128
      );
  END IF;
END
$migration$;

CREATE UNIQUE INDEX IF NOT EXISTS reservations_patient_idempotency_uidx
  ON public.reservations (patient_id, cle_idempotence)
  WHERE cle_idempotence IS NOT NULL;
CREATE INDEX IF NOT EXISTS reservations_patient_date_idx
  ON public.reservations (patient_id, date_reservation DESC);
CREATE INDEX IF NOT EXISTS reservations_pharmacie_statut_date_idx
  ON public.reservations (pharmacie_id, statut, date_reservation DESC);
CREATE INDEX IF NOT EXISTS details_reservations_reservation_id_idx
  ON public.details_reservations (reservation_id);
CREATE INDEX IF NOT EXISTS details_reservations_stock_id_idx
  ON public.details_reservations (stock_id);
CREATE INDEX IF NOT EXISTS stocks_pharmacies_medicament_disponible_idx
  ON public.stocks_pharmacies (medicament_id, pharmacie_id)
  WHERE disponible = true AND quantite > 0;

CREATE OR REPLACE FUNCTION public.lister_pharmacies_gerees()
RETURNS TABLE (pharmacie_id uuid, nom text, statut text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT ph.id, ph.nom::text, ph.statut::text
  FROM public.pharmacies AS ph
  JOIN public.pharmacie_pharmaciens AS pp
    ON pp.pharmacie_id = ph.id
  JOIN public.profils_pharmaciens AS pf
    ON pf.pharmacien_id = pp.pharmacien_id
  JOIN public.profiles AS p
    ON p.id = pp.pharmacien_id
  WHERE pp.pharmacien_id = (SELECT auth.uid())
    AND p.type_utilisateur = 'PHARMACIEN'
    AND p.statut = 'ACTIF'
    AND pf.statut_verification = 'VALIDE'
    AND ph.statut = 'ACTIVE'
$function$;

CREATE OR REPLACE FUNCTION public.enregistrer_offre_pharmacie(
  p_pharmacie_id uuid,
  p_medicament_id uuid,
  p_prix_unitaire numeric,
  p_quantite integer,
  p_disponible boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_stock_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentification requise' USING ERRCODE = '42501';
  END IF;

  IF NOT public.est_admin()
     AND NOT public.est_pharmacien_de(p_pharmacie_id) THEN
    RAISE EXCEPTION 'Acces refuse pour cette pharmacie' USING ERRCODE = '42501';
  END IF;

  IF p_prix_unitaire IS NULL
     OR p_prix_unitaire < 0
     OR p_prix_unitaire <> pg_catalog.trunc(p_prix_unitaire)
     OR p_quantite IS NULL
     OR p_quantite < 0
     OR p_disponible IS NULL THEN
    RAISE EXCEPTION 'Prix entier FCFA et quantite positive ou nulle requis'
      USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.pharmacies AS ph
    WHERE ph.id = p_pharmacie_id
      AND (ph.statut = 'ACTIVE' OR public.est_admin())
  ) THEN
    RAISE EXCEPTION 'Pharmacie inconnue ou inactive' USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.medicaments AS m
    WHERE m.id = p_medicament_id
      AND m.statut = 'ACTIF'
  ) THEN
    RAISE EXCEPTION 'Medicament absent ou inactif' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.stocks_pharmacies (
    pharmacie_id,
    medicament_id,
    prix_unitaire,
    quantite,
    disponible,
    updated_at
  )
  VALUES (
    p_pharmacie_id,
    p_medicament_id,
    p_prix_unitaire,
    p_quantite,
    p_disponible,
    pg_catalog.now()
  )
  ON CONFLICT (pharmacie_id, medicament_id)
  DO UPDATE SET
    prix_unitaire = EXCLUDED.prix_unitaire,
    quantite = EXCLUDED.quantite,
    disponible = EXCLUDED.disponible,
    updated_at = pg_catalog.now()
  RETURNING id INTO v_stock_id;

  RETURN v_stock_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_enregistrer_pharmacie(
  p_nom text,
  p_adresse text,
  p_ville text,
  p_quartier text,
  p_telephone text,
  p_description text,
  p_latitude double precision,
  p_longitude double precision,
  p_statut text,
  p_pharmacie_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_pharmacie_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.est_admin() THEN
    RAISE EXCEPTION 'Acces administrateur requis' USING ERRCODE = '42501';
  END IF;

  IF nullif(pg_catalog.btrim(p_nom), '') IS NULL
     OR nullif(pg_catalog.btrim(p_adresse), '') IS NULL
     OR nullif(pg_catalog.btrim(p_ville), '') IS NULL
     OR p_statut IS NULL
     OR p_statut NOT IN ('EN_ATTENTE', 'ACTIVE', 'SUSPENDUE') THEN
    RAISE EXCEPTION 'Nom, adresse, ville ou statut invalide'
      USING ERRCODE = '22023';
  END IF;

  IF p_latitude IS NOT NULL AND (p_latitude < -90 OR p_latitude > 90) THEN
    RAISE EXCEPTION 'Latitude invalide' USING ERRCODE = '22023';
  END IF;
  IF p_longitude IS NOT NULL AND (p_longitude < -180 OR p_longitude > 180) THEN
    RAISE EXCEPTION 'Longitude invalide' USING ERRCODE = '22023';
  END IF;

  IF p_pharmacie_id IS NULL THEN
    INSERT INTO public.pharmacies (
      nom, description, adresse, ville, quartier, telephone,
      latitude, longitude, statut
    )
    VALUES (
      pg_catalog.btrim(p_nom), p_description, pg_catalog.btrim(p_adresse),
      pg_catalog.btrim(p_ville), p_quartier, p_telephone,
      p_latitude, p_longitude, p_statut
    )
    RETURNING id INTO v_pharmacie_id;
  ELSE
    UPDATE public.pharmacies
    SET nom = pg_catalog.btrim(p_nom),
        description = p_description,
        adresse = pg_catalog.btrim(p_adresse),
        ville = pg_catalog.btrim(p_ville),
        quartier = p_quartier,
        telephone = p_telephone,
        latitude = p_latitude,
        longitude = p_longitude,
        statut = p_statut,
        updated_at = pg_catalog.now()
    WHERE id = p_pharmacie_id
    RETURNING id INTO v_pharmacie_id;

    IF v_pharmacie_id IS NULL THEN
      RAISE EXCEPTION 'Pharmacie introuvable' USING ERRCODE = 'P0002';
    END IF;
  END IF;

  RETURN v_pharmacie_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_enregistrer_medicament(
  p_medicament_id uuid,
  p_categorie_id uuid,
  p_nom text,
  p_description text,
  p_principe_actif text,
  p_dosage text,
  p_forme text,
  p_ordonnance_requise boolean,
  p_statut text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_medicament_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.est_admin() THEN
    RAISE EXCEPTION 'Acces administrateur requis' USING ERRCODE = '42501';
  END IF;

  IF nullif(pg_catalog.btrim(p_nom), '') IS NULL
     OR p_ordonnance_requise IS NULL
     OR p_statut IS NULL
     OR p_statut NOT IN ('ACTIF', 'INACTIF') THEN
    RAISE EXCEPTION 'Nom, statut ou prescription invalide'
      USING ERRCODE = '22023';
  END IF;

  IF p_medicament_id IS NULL THEN
    INSERT INTO public.medicaments (
      categorie_id, nom, description, principe_actif, dosage, forme,
      ordonnance_requise, statut
    )
    VALUES (
      p_categorie_id, pg_catalog.btrim(p_nom), p_description,
      p_principe_actif, p_dosage, p_forme, p_ordonnance_requise, p_statut
    )
    RETURNING id INTO v_medicament_id;
  ELSE
    UPDATE public.medicaments
    SET categorie_id = p_categorie_id,
        nom = pg_catalog.btrim(p_nom),
        description = p_description,
        principe_actif = p_principe_actif,
        dosage = p_dosage,
        forme = p_forme,
        ordonnance_requise = p_ordonnance_requise,
        statut = p_statut
    WHERE id = p_medicament_id
    RETURNING id INTO v_medicament_id;

    IF v_medicament_id IS NULL THEN
      RAISE EXCEPTION 'Medicament introuvable' USING ERRCODE = 'P0002';
    END IF;
  END IF;

  RETURN v_medicament_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_associer_pharmacien(
  p_pharmacien_id uuid,
  p_pharmacie_id uuid,
  p_role_pharmacie text,
  p_numero_ordre text,
  p_specialite text,
  p_diplome text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_statut_profil text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.est_admin() THEN
    RAISE EXCEPTION 'Acces administrateur requis' USING ERRCODE = '42501';
  END IF;

  IF p_role_pharmacie IS NULL
     OR p_role_pharmacie NOT IN ('TITULAIRE', 'GERANT', 'PHARMACIEN')
     OR nullif(pg_catalog.btrim(p_numero_ordre), '') IS NULL
     OR nullif(pg_catalog.btrim(p_diplome), '') IS NULL THEN
    RAISE EXCEPTION 'Role, numero d''ordre et diplome requis'
      USING ERRCODE = '22023';
  END IF;

  SELECT p.statut
    INTO v_statut_profil
  FROM public.profiles AS p
  WHERE p.id = p_pharmacien_id
    AND p.type_utilisateur <> 'ADMIN'
  FOR UPDATE;

  IF NOT FOUND OR v_statut_profil <> 'ACTIF' THEN
    RAISE EXCEPTION 'Compte actif non administrateur requis'
      USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.pharmacies AS ph
    WHERE ph.id = p_pharmacie_id
      AND ph.statut <> 'SUSPENDUE'
  ) THEN
    RAISE EXCEPTION 'Pharmacie introuvable ou suspendue'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.profiles
  SET type_utilisateur = 'PHARMACIEN',
      updated_at = pg_catalog.now()
  WHERE id = p_pharmacien_id;

  INSERT INTO public.profils_pharmaciens (
    pharmacien_id, numero_ordre, specialite, diplome,
    statut_verification, date_validation
  )
  VALUES (
    p_pharmacien_id, pg_catalog.btrim(p_numero_ordre),
    nullif(pg_catalog.btrim(p_specialite), ''),
    pg_catalog.btrim(p_diplome), 'VALIDE', pg_catalog.now()
  )
  ON CONFLICT (pharmacien_id)
  DO UPDATE SET
    numero_ordre = EXCLUDED.numero_ordre,
    specialite = EXCLUDED.specialite,
    diplome = EXCLUDED.diplome,
    statut_verification = 'VALIDE',
    date_validation = pg_catalog.now();

  INSERT INTO public.pharmacie_pharmaciens (
    pharmacie_id, pharmacien_id, role_pharmacie, date_affectation
  )
  VALUES (
    p_pharmacie_id, p_pharmacien_id, p_role_pharmacie, pg_catalog.now()
  )
  ON CONFLICT (pharmacie_id, pharmacien_id)
  DO UPDATE SET
    role_pharmacie = EXCLUDED.role_pharmacie,
    date_affectation = EXCLUDED.date_affectation;
END;
$function$;

CREATE OR REPLACE FUNCTION public.creer_reservation_atomique(
  p_pharmacie_id uuid,
  p_lignes jsonb,
  p_cle_idempotence text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_patient_id uuid;
  v_reservation_id uuid;
  v_candidate_id uuid;
  v_numero_reservation text;
  v_request_fingerprint jsonb;
  v_existing_fingerprint jsonb;
  v_lignes_normalisees jsonb;
  v_ligne record;
  v_prix numeric;
  v_prix_attendu numeric;
  v_quantite_stock integer;
  v_stock_disponible boolean;
  v_statut_medicament text;
  v_sous_total numeric;
  v_montant_total numeric := 0;
BEGIN
  v_patient_id := auth.uid();

  IF v_patient_id IS NULL THEN
    RAISE EXCEPTION 'Authentification requise' USING ERRCODE = '42501';
  END IF;
  IF p_cle_idempotence IS NULL
     OR pg_catalog.char_length(p_cle_idempotence) NOT BETWEEN 8 AND 128 THEN
    RAISE EXCEPTION 'Cle d''idempotence invalide' USING ERRCODE = '22023';
  END IF;
  IF p_lignes IS NULL
     OR pg_catalog.jsonb_typeof(p_lignes) IS DISTINCT FROM 'array'
     OR pg_catalog.jsonb_array_length(p_lignes) NOT BETWEEN 1 AND 50 THEN
    RAISE EXCEPTION 'Une a cinquante lignes sont requises'
      USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.jsonb_array_elements(p_lignes) AS elements(item)
    WHERE pg_catalog.jsonb_typeof(elements.item) IS DISTINCT FROM 'object'
       OR elements.item ->> 'stock_id' IS NULL
       OR elements.item ->> 'quantite' IS NULL
       OR elements.item ->> 'prix_unitaire_attendu' IS NULL
  ) THEN
    RAISE EXCEPTION 'Chaque ligne doit contenir stock_id, quantite et prix attendu'
      USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.jsonb_array_elements(p_lignes) AS elements(item)
    WHERE (elements.item ->> 'quantite')::integer <= 0
       OR (elements.item ->> 'prix_unitaire_attendu')::numeric < 0
       OR (elements.item ->> 'prix_unitaire_attendu')::numeric
          <> pg_catalog.trunc((elements.item ->> 'prix_unitaire_attendu')::numeric)
  ) THEN
    RAISE EXCEPTION 'Quantite et prix attendu invalides' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_catalog.jsonb_array_elements(p_lignes) AS elements(item)
    GROUP BY (elements.item ->> 'stock_id')::uuid
    HAVING pg_catalog.count(DISTINCT (elements.item ->> 'prix_unitaire_attendu')::numeric) > 1
  ) THEN
    RAISE EXCEPTION 'Prix attendu incoherent pour une meme offre'
      USING ERRCODE = '22023';
  END IF;

  SELECT pg_catalog.jsonb_agg(
           pg_catalog.jsonb_build_object(
             'stock_id', normalise.stock_id,
             'quantite', normalise.quantite,
             'prix_unitaire_attendu', normalise.prix_unitaire_attendu
           )
           ORDER BY normalise.stock_id
         )
    INTO v_lignes_normalisees
  FROM (
    SELECT
      (elements.item ->> 'stock_id')::uuid AS stock_id,
      pg_catalog.sum((elements.item ->> 'quantite')::integer)::integer AS quantite,
      pg_catalog.min((elements.item ->> 'prix_unitaire_attendu')::numeric)
        AS prix_unitaire_attendu
    FROM pg_catalog.jsonb_array_elements(p_lignes) AS elements(item)
    GROUP BY (elements.item ->> 'stock_id')::uuid
  ) AS normalise;

  SELECT pg_catalog.jsonb_build_object(
           'pharmacie_id', p_pharmacie_id,
           'lignes', pg_catalog.jsonb_agg(
             pg_catalog.jsonb_build_object(
               'stock_id', item.stock_id,
               'quantite', item.quantite
             )
             ORDER BY item.stock_id
           )
         )
    INTO v_request_fingerprint
  FROM pg_catalog.jsonb_to_recordset(v_lignes_normalisees)
    AS item(stock_id uuid, quantite integer, prix_unitaire_attendu numeric);

  IF NOT EXISTS (
    SELECT 1
    FROM public.profiles AS p
    JOIN public.profils_patients AS pp ON pp.patient_id = p.id
    WHERE p.id = v_patient_id
      AND p.type_utilisateur = 'PATIENT'
      AND p.statut = 'ACTIF'
  ) THEN
    RAISE EXCEPTION 'Un profil patient actif est requis'
      USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.pharmacies AS ph
    WHERE ph.id = p_pharmacie_id
      AND ph.statut = 'ACTIVE'
  ) THEN
    RAISE EXCEPTION 'Pharmacie inconnue ou inactive' USING ERRCODE = '22023';
  END IF;

  SELECT r.id, r.empreinte_requete
    INTO v_reservation_id, v_existing_fingerprint
  FROM public.reservations AS r
  WHERE r.patient_id = v_patient_id
    AND r.cle_idempotence = p_cle_idempotence;

  IF FOUND THEN
    IF v_existing_fingerprint IS DISTINCT FROM v_request_fingerprint THEN
      RAISE EXCEPTION 'Cle deja utilisee pour une autre reservation'
        USING ERRCODE = '22023';
    END IF;
    RETURN v_reservation_id;
  END IF;

  v_candidate_id := pg_catalog.gen_random_uuid();
  v_numero_reservation :=
    'RES-' || pg_catalog.upper(pg_catalog.replace(v_candidate_id::text, '-', ''));

  INSERT INTO public.reservations (
    id, numero_reservation, patient_id, pharmacie_id,
    statut, montant_total, updated_at, cle_idempotence, empreinte_requete
  )
  VALUES (
    v_candidate_id, v_numero_reservation, v_patient_id, p_pharmacie_id,
    'EN_ATTENTE', 0, pg_catalog.now(), p_cle_idempotence, v_request_fingerprint
  )
  ON CONFLICT (patient_id, cle_idempotence)
    WHERE cle_idempotence IS NOT NULL
  DO NOTHING
  RETURNING id INTO v_reservation_id;

  IF v_reservation_id IS NULL THEN
    SELECT r.id, r.empreinte_requete
      INTO v_reservation_id, v_existing_fingerprint
    FROM public.reservations AS r
    WHERE r.patient_id = v_patient_id
      AND r.cle_idempotence = p_cle_idempotence;

    IF NOT FOUND OR v_existing_fingerprint IS DISTINCT FROM v_request_fingerprint THEN
      RAISE EXCEPTION 'Conflit de reservation idempotente'
        USING ERRCODE = '40001';
    END IF;
    RETURN v_reservation_id;
  END IF;

  FOR v_ligne IN
    SELECT item.stock_id, item.quantite, item.prix_unitaire_attendu
    FROM pg_catalog.jsonb_to_recordset(v_lignes_normalisees)
      AS item(stock_id uuid, quantite integer, prix_unitaire_attendu numeric)
    ORDER BY item.stock_id
  LOOP
    SELECT s.prix_unitaire, s.quantite, s.disponible, m.statut
      INTO v_prix, v_quantite_stock, v_stock_disponible, v_statut_medicament
    FROM public.stocks_pharmacies AS s
    JOIN public.medicaments AS m ON m.id = s.medicament_id
    WHERE s.id = v_ligne.stock_id
      AND s.pharmacie_id = p_pharmacie_id
    FOR UPDATE OF s;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Offre absente de cette pharmacie'
        USING ERRCODE = '22023';
    END IF;
    IF v_statut_medicament <> 'ACTIF'
       OR NOT v_stock_disponible
       OR v_quantite_stock < v_ligne.quantite THEN
      RAISE EXCEPTION 'Offre inactive ou stock insuffisant'
        USING ERRCODE = '22023';
    END IF;
    IF v_prix <> v_ligne.prix_unitaire_attendu THEN
      RAISE EXCEPTION 'Le prix a change ; actualisez le panier'
        USING ERRCODE = '40001';
    END IF;

    UPDATE public.stocks_pharmacies
    SET quantite = quantite - v_ligne.quantite,
        updated_at = pg_catalog.now()
    WHERE id = v_ligne.stock_id
      AND pharmacie_id = p_pharmacie_id
      AND disponible = true
      AND quantite >= v_ligne.quantite;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Le stock a change ; veuillez reessayer'
        USING ERRCODE = '40001';
    END IF;

    v_sous_total := v_prix * v_ligne.quantite;
    v_montant_total := v_montant_total + v_sous_total;

    -- sous_total est genere par PostgreSQL a partir du prix et de la quantite.
    INSERT INTO public.details_reservations (
      reservation_id, stock_id, quantite, prix_unitaire
    )
    VALUES (
      v_reservation_id, v_ligne.stock_id, v_ligne.quantite, v_prix
    );
  END LOOP;

  UPDATE public.reservations
  SET montant_total = v_montant_total,
      updated_at = pg_catalog.now()
  WHERE id = v_reservation_id
    AND patient_id = v_patient_id;

  RETURN v_reservation_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.restaurer_stock_reservation_terminee()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF OLD.statut IN ('ANNULEE', 'REFUSEE', 'EXPIREE', 'RECUPEREE') THEN
    RAISE EXCEPTION 'Une reservation terminee ne peut pas etre reouverte'
      USING ERRCODE = '22023';
  END IF;

  IF NEW.statut IN ('ANNULEE', 'REFUSEE', 'EXPIREE') THEN
    UPDATE public.stocks_pharmacies AS s
    SET quantite = s.quantite + lignes.quantite,
        updated_at = pg_catalog.now()
    FROM (
      SELECT
        d.stock_id,
        r.pharmacie_id,
        pg_catalog.sum(d.quantite)::integer AS quantite
      FROM public.details_reservations AS d
      JOIN public.reservations AS r ON r.id = d.reservation_id
      WHERE d.reservation_id = NEW.id
      GROUP BY d.stock_id, r.pharmacie_id
    ) AS lignes
    WHERE s.id = lignes.stock_id
      AND s.pharmacie_id = lignes.pharmacie_id;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS reservations_restituer_stock_terminee
  ON public.reservations;
CREATE TRIGGER reservations_restituer_stock_terminee
  AFTER UPDATE OF statut ON public.reservations
  FOR EACH ROW
  WHEN (OLD.statut IS DISTINCT FROM NEW.statut)
  EXECUTE FUNCTION public.restaurer_stock_reservation_terminee();

CREATE OR REPLACE FUNCTION public.annuler_reservation_patient(
  p_reservation_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_patient_id uuid := auth.uid();
  v_statut text;
BEGIN
  IF v_patient_id IS NULL THEN
    RAISE EXCEPTION 'Authentification requise' USING ERRCODE = '42501';
  END IF;

  SELECT r.statut
    INTO v_statut
  FROM public.reservations AS r
  WHERE r.id = p_reservation_id
    AND r.patient_id = v_patient_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reservation introuvable' USING ERRCODE = '42501';
  END IF;
  IF v_statut = 'ANNULEE' THEN
    RETURN;
  END IF;
  IF v_statut <> 'EN_ATTENTE' THEN
    RAISE EXCEPTION 'Seule une reservation en attente peut etre annulee'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.reservations
  SET statut = 'ANNULEE',
      updated_at = pg_catalog.now()
  WHERE id = p_reservation_id
    AND patient_id = v_patient_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.changer_statut_reservation(
  p_reservation_id uuid,
  p_nouveau_statut text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_pharmacie_id uuid;
  v_statut_actuel text;
  v_admin boolean;
  v_pharmacien boolean;
  v_transition_autorisee boolean := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentification requise' USING ERRCODE = '42501';
  END IF;

  v_admin := public.est_admin();

  SELECT r.pharmacie_id, r.statut
    INTO v_pharmacie_id, v_statut_actuel
  FROM public.reservations AS r
  WHERE r.id = p_reservation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reservation introuvable' USING ERRCODE = 'P0002';
  END IF;

  v_pharmacien := public.est_pharmacien_de(v_pharmacie_id);
  IF NOT v_admin AND NOT v_pharmacien THEN
    RAISE EXCEPTION 'Reservation hors de votre pharmacie'
      USING ERRCODE = '42501';
  END IF;

  IF v_statut_actuel = 'EN_ATTENTE'
     AND p_nouveau_statut IN ('CONFIRMEE', 'REFUSEE') THEN
    v_transition_autorisee := true;
  ELSIF v_statut_actuel = 'CONFIRMEE'
     AND p_nouveau_statut IN ('PRETE', 'ANNULEE', 'REFUSEE') THEN
    v_transition_autorisee := true;
  ELSIF v_statut_actuel = 'PRETE'
     AND p_nouveau_statut IN ('RECUPEREE', 'ANNULEE') THEN
    v_transition_autorisee := true;
  ELSIF v_admin
     AND v_statut_actuel IN ('EN_ATTENTE', 'CONFIRMEE', 'PRETE')
     AND p_nouveau_statut = 'EXPIREE' THEN
    v_transition_autorisee := true;
  END IF;

  IF NOT v_transition_autorisee THEN
    RAISE EXCEPTION 'Transition de statut interdite'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.reservations
  SET statut = p_nouveau_statut,
      updated_at = pg_catalog.now()
  WHERE id = p_reservation_id;
END;
$function$;

-- Les mutations de ces tables passent par les RPC ci-dessus. Retirer aussi
-- les anciens droits par colonne, notamment ceux accordes sur les reservations.
REVOKE ALL PRIVILEGES
  ON TABLE public.pharmacies, public.medicaments, public.stocks_pharmacies,
            public.reservations, public.details_reservations
  FROM anon, authenticated;
REVOKE ALL PRIVILEGES (
  id, nom, description, adresse, ville, quartier, telephone,
  latitude, longitude, statut, created_at, updated_at
) ON TABLE public.pharmacies FROM anon, authenticated;
REVOKE ALL PRIVILEGES (
  id, categorie_id, nom, description, principe_actif, dosage, forme,
  ordonnance_requise, statut, created_at
) ON TABLE public.medicaments FROM anon, authenticated;
REVOKE ALL PRIVILEGES (
  id, pharmacie_id, medicament_id, prix_unitaire, quantite, disponible,
  updated_at
) ON TABLE public.stocks_pharmacies FROM anon, authenticated;
REVOKE ALL PRIVILEGES (
  id, numero_reservation, patient_id, pharmacie_id, date_reservation,
  date_retrait_prevue, statut, montant_total, commentaire, updated_at,
  cle_idempotence, empreinte_requete
) ON TABLE public.reservations FROM anon, authenticated;
REVOKE ALL PRIVILEGES (
  id, reservation_id, stock_id, quantite, prix_unitaire, sous_total
) ON TABLE public.details_reservations FROM anon, authenticated;

GRANT SELECT ON TABLE public.medicaments, public.stocks_pharmacies
  TO anon, authenticated;
GRANT SELECT ON TABLE public.pharmacies TO anon, authenticated;
GRANT SELECT ON TABLE public.reservations, public.details_reservations
  TO authenticated;

DROP POLICY IF EXISTS catalogue_medicaments_select_v1 ON public.medicaments;
DROP POLICY IF EXISTS catalogue_medicaments_limit_v1 ON public.medicaments;
CREATE POLICY catalogue_medicaments_select_v1
  ON public.medicaments FOR SELECT TO anon, authenticated
  USING (statut = 'ACTIF' OR (SELECT public.est_admin()));
CREATE POLICY catalogue_medicaments_limit_v1
  ON public.medicaments AS RESTRICTIVE FOR SELECT TO anon, authenticated
  USING (statut = 'ACTIF' OR (SELECT public.est_admin()));

DROP POLICY IF EXISTS stocks_pharmacies_select_v1 ON public.stocks_pharmacies;
DROP POLICY IF EXISTS stocks_pharmacies_limit_v1 ON public.stocks_pharmacies;
CREATE POLICY stocks_pharmacies_select_v1
  ON public.stocks_pharmacies FOR SELECT TO anon, authenticated
  USING (
    (
      disponible = true
      AND quantite > 0
      AND EXISTS (
        SELECT 1 FROM public.medicaments AS m
        WHERE m.id = medicament_id AND m.statut = 'ACTIF'
      )
      AND EXISTS (
        SELECT 1 FROM public.pharmacies AS ph
        WHERE ph.id = pharmacie_id AND ph.statut = 'ACTIVE'
      )
    )
    OR (SELECT public.est_admin())
    OR public.est_pharmacien_de(pharmacie_id)
    OR EXISTS (
      SELECT 1
      FROM public.details_reservations AS d
      JOIN public.reservations AS r ON r.id = d.reservation_id
      WHERE d.stock_id = stocks_pharmacies.id
        AND r.patient_id = (SELECT auth.uid())
    )
  );
CREATE POLICY stocks_pharmacies_limit_v1
  ON public.stocks_pharmacies AS RESTRICTIVE FOR SELECT TO anon, authenticated
  USING (
    (
      disponible = true
      AND quantite > 0
      AND EXISTS (
        SELECT 1 FROM public.medicaments AS m
        WHERE m.id = medicament_id AND m.statut = 'ACTIF'
      )
      AND EXISTS (
        SELECT 1 FROM public.pharmacies AS ph
        WHERE ph.id = pharmacie_id AND ph.statut = 'ACTIVE'
      )
    )
    OR (SELECT public.est_admin())
    OR public.est_pharmacien_de(pharmacie_id)
    OR EXISTS (
      SELECT 1
      FROM public.details_reservations AS d
      JOIN public.reservations AS r ON r.id = d.reservation_id
      WHERE d.stock_id = stocks_pharmacies.id
        AND r.patient_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS reservations_patient_select_v1 ON public.reservations;
DROP POLICY IF EXISTS reservations_patient_limit_v1 ON public.reservations;
CREATE POLICY reservations_patient_select_v1
  ON public.reservations FOR SELECT TO authenticated
  USING (
    patient_id = (SELECT auth.uid())
    OR (SELECT public.est_admin())
    OR public.est_pharmacien_de(pharmacie_id)
  );
CREATE POLICY reservations_patient_limit_v1
  ON public.reservations AS RESTRICTIVE FOR SELECT TO authenticated
  USING (
    patient_id = (SELECT auth.uid())
    OR (SELECT public.est_admin())
    OR public.est_pharmacien_de(pharmacie_id)
  );

DROP POLICY IF EXISTS details_reservations_patient_select_v1
  ON public.details_reservations;
DROP POLICY IF EXISTS details_reservations_patient_limit_v1
  ON public.details_reservations;
CREATE POLICY details_reservations_patient_select_v1
  ON public.details_reservations FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.reservations AS r
      WHERE r.id = reservation_id
        AND (
          r.patient_id = (SELECT auth.uid())
          OR (SELECT public.est_admin())
          OR public.est_pharmacien_de(r.pharmacie_id)
        )
    )
  );
CREATE POLICY details_reservations_patient_limit_v1
  ON public.details_reservations AS RESTRICTIVE FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.reservations AS r
      WHERE r.id = reservation_id
        AND (
          r.patient_id = (SELECT auth.uid())
          OR (SELECT public.est_admin())
          OR public.est_pharmacien_de(r.pharmacie_id)
        )
    )
  );

REVOKE ALL ON FUNCTION public.lister_pharmacies_gerees()
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lister_pharmacies_gerees()
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.est_admin()
  TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.est_pharmacien_de(uuid)
  TO authenticated;
REVOKE ALL ON FUNCTION public.enregistrer_offre_pharmacie(uuid, uuid, numeric, integer, boolean)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enregistrer_offre_pharmacie(uuid, uuid, numeric, integer, boolean)
  TO authenticated;
REVOKE ALL ON FUNCTION public.admin_enregistrer_pharmacie(
  text, text, text, text, text, text, double precision, double precision, text, uuid
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_enregistrer_pharmacie(
  text, text, text, text, text, text, double precision, double precision, text, uuid
) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_enregistrer_medicament(
  uuid, uuid, text, text, text, text, text, boolean, text
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_enregistrer_medicament(
  uuid, uuid, text, text, text, text, text, boolean, text
) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_associer_pharmacien(uuid, uuid, text, text, text, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_associer_pharmacien(uuid, uuid, text, text, text, text)
  TO authenticated;
REVOKE ALL ON FUNCTION public.creer_reservation_atomique(uuid, jsonb, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.creer_reservation_atomique(uuid, jsonb, text)
  TO authenticated;
REVOKE ALL ON FUNCTION public.annuler_reservation_patient(uuid)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.annuler_reservation_patient(uuid)
  TO authenticated;
REVOKE ALL ON FUNCTION public.changer_statut_reservation(uuid, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.changer_statut_reservation(uuid, text)
  TO authenticated;
REVOKE ALL ON FUNCTION public.restaurer_stock_reservation_terminee()
  FROM PUBLIC, anon, authenticated;

COMMIT;
