-- Diagnostic strictement en lecture seule pour une erreur mentionnant
-- public.reservation (singulier).
WITH objets AS (
  SELECT
    'relation'::text AS type_objet,
    'public.reservation'::text AS nom_objet,
    COALESCE(pg_catalog.to_regclass('public.reservation')::text, 'ABSENTE')
      AS definition
  UNION ALL
  SELECT
    'relation',
    'public.reservations',
    COALESCE(pg_catalog.to_regclass('public.reservations')::text, 'ABSENTE')
  UNION ALL
  SELECT
    'fonction_attendue',
    'public.creer_reservation_atomique(uuid, jsonb, text)',
    COALESCE(
      pg_catalog.to_regprocedure(
        'public.creer_reservation_atomique(uuid,jsonb,text)'
      )::text,
      'ABSENTE'
    )
  UNION ALL
  SELECT
    'fonction',
    pg_catalog.format('%I.%I(%s)', n.nspname, p.proname,
      pg_catalog.pg_get_function_identity_arguments(p.oid)),
    pg_catalog.pg_get_functiondef(p.oid)
  FROM pg_catalog.pg_proc AS p
  JOIN pg_catalog.pg_namespace AS n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prokind = 'f'
    AND p.prosrc ~* '(^|[^[:alnum:]_])reservation([^[:alnum:]_]|$)'
  UNION ALL
  SELECT
    'policy',
    pg_catalog.format('%I.%I:%I', schemaname, tablename, policyname),
    COALESCE(qual, '') || E'\n' || COALESCE(with_check, '')
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND (COALESCE(qual, '') || ' ' || COALESCE(with_check, ''))
      ~* '(^|[^[:alnum:]_])reservation([^[:alnum:]_]|$)'
  UNION ALL
  SELECT
    'trigger',
    pg_catalog.format('%I.%I:%I', event_object_schema, event_object_table,
      trigger_name),
    action_statement
  FROM information_schema.triggers
  WHERE event_object_schema = 'public'
    AND action_statement ~* 'reservation'
)
SELECT type_objet, nom_objet, definition
FROM objets
ORDER BY type_objet, nom_objet;
