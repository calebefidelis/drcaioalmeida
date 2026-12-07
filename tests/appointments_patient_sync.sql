-- Run with a privileged test connection: psql -v ON_ERROR_STOP=1 -f this_file
-- The inner subtransaction rolls back every test row after the assertions pass.
DO $tests$
DECLARE
  svc public.services%ROWTYPE;
  first_appointment_id uuid := gen_random_uuid();
  second_appointment_id uuid := gen_random_uuid();
  first_patient_id uuid;
  second_patient_id uuid;
  matching_patients integer;
  test_phone text := '559' || lpad((floor(random() * 100000000))::bigint::text, 8, '0');
  formatted_phone text;
BEGIN
  SELECT * INTO STRICT svc FROM public.services WHERE active ORDER BY position LIMIT 1;
  formatted_phone := '(' || substr(test_phone, 1, 2) || ') ' || substr(test_phone, 3, 5) || '-' || substr(test_phone, 8, 4);

  BEGIN
    INSERT INTO public.appointments (
      id, service_id, service_name, patient_name, patient_phone,
      starts_at, ends_at, price_snapshot, status
    ) VALUES (
      first_appointment_id, svc.id, svc.name, 'Teste sincronização', test_phone,
      now() + interval '31 days', now() + interval '31 days' + make_interval(mins => svc.duration_minutes),
      svc.price, 'pending'
    );

    SELECT patient_id INTO first_patient_id FROM public.appointments WHERE id = first_appointment_id;
    IF first_patient_id IS NULL THEN
      RAISE EXCEPTION 'A new appointment must be linked to a patient';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.patients
      WHERE id = first_patient_id
        AND name = 'Teste sincronização'
        AND regexp_replace(phone, '[^0-9]', '', 'g') = test_phone
    ) THEN
      RAISE EXCEPTION 'A new appointment must create the patient with the booking contact data';
    END IF;

    INSERT INTO public.appointments (
      id, service_id, service_name, patient_name, patient_phone,
      starts_at, ends_at, price_snapshot, status
    ) VALUES (
      second_appointment_id, svc.id, svc.name, 'Teste sincronização', formatted_phone,
      now() + interval '32 days', now() + interval '32 days' + make_interval(mins => svc.duration_minutes),
      svc.price, 'pending'
    );

    SELECT patient_id INTO second_patient_id FROM public.appointments WHERE id = second_appointment_id;
    IF second_patient_id IS DISTINCT FROM first_patient_id THEN
      RAISE EXCEPTION 'The same normalized phone must reuse the existing patient';
    END IF;

    SELECT count(*) INTO matching_patients
    FROM public.patients
    WHERE regexp_replace(phone, '[^0-9]', '', 'g') = test_phone;
    IF matching_patients <> 1 THEN
      RAISE EXCEPTION 'Repeated bookings must not duplicate patients; found %', matching_patients;
    END IF;

    RAISE SQLSTATE 'Z0001' USING MESSAGE = 'Assertions passed; roll back test rows';
  EXCEPTION WHEN SQLSTATE 'Z0001' THEN
    NULL;
  END;

  RAISE NOTICE 'Passed patient creation, appointment linking and normalized-phone deduplication';
END;
$tests$;
