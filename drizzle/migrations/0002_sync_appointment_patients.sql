CREATE OR REPLACE FUNCTION public.sync_appointment_patient(_appointment_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  appointment_row public.appointments%ROWTYPE;
  matched_patient_id uuid;
  normalized_phone text;
BEGIN
  SELECT * INTO appointment_row
  FROM public.appointments
  WHERE id = _appointment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Agendamento não encontrado';
  END IF;

  IF appointment_row.patient_id IS NOT NULL THEN
    RETURN appointment_row.patient_id;
  END IF;

  normalized_phone := regexp_replace(appointment_row.patient_phone, '[^0-9]', '', 'g');

  SELECT p.id INTO matched_patient_id
  FROM public.patients p
  WHERE (
    appointment_row.patient_email IS NOT NULL
    AND p.email IS NOT NULL
    AND lower(btrim(p.email)) = lower(btrim(appointment_row.patient_email))
  ) OR (
    length(normalized_phone) >= 10
    AND regexp_replace(coalesce(p.phone, ''), '[^0-9]', '', 'g') = normalized_phone
  )
  ORDER BY
    CASE
      WHEN appointment_row.patient_email IS NOT NULL
        AND p.email IS NOT NULL
        AND lower(btrim(p.email)) = lower(btrim(appointment_row.patient_email))
      THEN 0
      ELSE 1
    END,
    p.created_at ASC
  LIMIT 1;

  IF matched_patient_id IS NULL THEN
    INSERT INTO public.patients (name, email, phone)
    VALUES (
      btrim(appointment_row.patient_name),
      NULLIF(btrim(appointment_row.patient_email), ''),
      btrim(appointment_row.patient_phone)
    )
    RETURNING id INTO matched_patient_id;
  ELSE
    UPDATE public.patients
    SET
      email = coalesce(nullif(btrim(email), ''), nullif(btrim(appointment_row.patient_email), '')),
      phone = coalesce(nullif(btrim(phone), ''), btrim(appointment_row.patient_phone))
    WHERE id = matched_patient_id;
  END IF;

  UPDATE public.appointments
  SET patient_id = matched_patient_id
  WHERE id = _appointment_id
    AND patient_id IS NULL;

  RETURN matched_patient_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.link_appointment_patient()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF NEW.patient_id IS NULL THEN
    PERFORM public.sync_appointment_patient(NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_appointment_patient(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.link_appointment_patient() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER appointments_link_patient
AFTER INSERT ON public.appointments
FOR EACH ROW
EXECUTE FUNCTION public.link_appointment_patient();

SELECT public.sync_appointment_patient(id)
FROM public.appointments
WHERE patient_id IS NULL;
