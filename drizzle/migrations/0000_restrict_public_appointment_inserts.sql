ALTER POLICY "Anyone can create appointment" ON public.appointments
TO anon, authenticated
WITH CHECK (
  status = 'pending'::public.appointment_status
  AND patient_id IS NULL
  AND isfinite(starts_at) AND isfinite(ends_at)
  AND starts_at > now() AND ends_at > starts_at
  AND char_length(btrim(patient_name)) BETWEEN 3 AND 120
  AND char_length(btrim(patient_phone)) BETWEEN 10 AND 20
  AND patient_phone ~ '^[0-9[:space:]()+-]+$'
  AND (patient_email IS NULL OR (char_length(patient_email) <= 255 AND patient_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'))
  AND (notes IS NULL OR char_length(notes) <= 500)
  AND EXISTS (
    SELECT 1 FROM public.services s
    WHERE s.id = appointments.service_id
      AND s.active = true
      AND s.name = appointments.service_name
      AND s.price = appointments.price_snapshot
      AND s.duration_minutes > 0
      AND appointments.ends_at = appointments.starts_at + make_interval(mins => s.duration_minutes)
  )
);