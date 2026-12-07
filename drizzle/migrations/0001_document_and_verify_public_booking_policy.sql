COMMENT ON POLICY "Anyone can create appointment" ON public.appointments IS 'Public submissions must be pending, unlinked to private patients and match an active service snapshot; private reads remain admin-only.';
-- Run with a privileged test connection: psql -v ON_ERROR_STOP=1 -f this_file
-- Each test insert rolls back inside a subtransaction; no patient data remains.
DO $tests$
DECLARE
  svc public.services%ROWTYPE;
  role_name text;
  payload jsonb;
  patch jsonb;
  row_data public.appointments%ROWTYPE;
BEGIN
  SELECT * INTO STRICT svc FROM public.services WHERE active ORDER BY position LIMIT 1;
  payload := jsonb_build_object(
    'id', gen_random_uuid(), 'service_id', svc.id, 'service_name', svc.name,
    'patient_name', 'Teste de segurança', 'patient_phone', '81999999999',
    'starts_at', now() + interval '30 days',
    'ends_at', now() + interval '30 days' + make_interval(mins => svc.duration_minutes),
    'price_snapshot', svc.price, 'status', 'pending'
  );
  FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    EXECUTE format('SET LOCAL ROLE %I', role_name);
    row_data := jsonb_populate_record(NULL::public.appointments, payload);
    BEGIN
      INSERT INTO public.appointments (id,service_id,service_name,patient_name,patient_phone,starts_at,ends_at,price_snapshot,status)
      VALUES (row_data.id,row_data.service_id,row_data.service_name,row_data.patient_name,row_data.patient_phone,row_data.starts_at,row_data.ends_at,row_data.price_snapshot,row_data.status);
      IF EXISTS (SELECT 1 FROM public.appointments WHERE id = row_data.id) THEN
        RAISE EXCEPTION 'Public users must not read private appointments';
      END IF;
      RAISE SQLSTATE 'Z0001' USING MESSAGE = 'Valid insert passed; roll back test row';
    EXCEPTION WHEN SQLSTATE 'Z0001' THEN NULL;
    END;

    FOR patch IN SELECT value FROM jsonb_array_elements(jsonb_build_array(
      jsonb_build_object('status', 'confirmed'),
      jsonb_build_object('price_snapshot', svc.price + 1),
      jsonb_build_object('service_name', 'Serviço adulterado'),
      jsonb_build_object('ends_at', now() + interval '30 days 1 minute'),
      jsonb_build_object('patient_id', '00000000-0000-4000-8000-000000000001'),
      jsonb_build_object('service_id', NULL),
      jsonb_build_object('patient_phone', 'x'),
      jsonb_build_object('patient_name', 'ab'),
      jsonb_build_object('notes', repeat('x', 501)),
      jsonb_build_object('patient_email', 'invalid'),
      jsonb_build_object('starts_at', now() - interval '1 day', 'ends_at', now() - interval '1 day' + make_interval(mins => svc.duration_minutes))
    )) LOOP
      row_data := jsonb_populate_record(NULL::public.appointments, payload || patch);
      BEGIN
        INSERT INTO public.appointments (id,service_id,service_name,patient_name,patient_phone,patient_email,notes,starts_at,ends_at,price_snapshot,status,patient_id)
        VALUES (row_data.id,row_data.service_id,row_data.service_name,row_data.patient_name,row_data.patient_phone,row_data.patient_email,row_data.notes,row_data.starts_at,row_data.ends_at,row_data.price_snapshot,row_data.status,row_data.patient_id);
        RAISE EXCEPTION 'Invalid public appointment was accepted: %', patch;
      EXCEPTION WHEN insufficient_privilege THEN NULL;
      END;
    END LOOP;
    RESET ROLE;
    RAISE NOTICE 'Passed valid insert, private read and 11 invalid inserts for %', role_name;
  END LOOP;
END;
$tests$;