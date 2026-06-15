
-- ROLES
CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users read own roles" ON public.user_roles
FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- SERVICES
CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  duration_minutes integer NOT NULL DEFAULT 60 CHECK (duration_minutes > 0),
  price numeric(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  position integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active services" ON public.services
FOR SELECT TO anon, authenticated USING (active = true OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage services" ON public.services
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- CLINIC SCHEDULE
CREATE TABLE public.clinic_schedule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (weekday)
);
GRANT SELECT ON public.clinic_schedule TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.clinic_schedule TO authenticated;
GRANT ALL ON public.clinic_schedule TO service_role;
ALTER TABLE public.clinic_schedule ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone reads schedule" ON public.clinic_schedule
FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Admins manage schedule" ON public.clinic_schedule
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- APPOINTMENTS
CREATE TYPE public.appointment_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');

CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id uuid REFERENCES public.services(id) ON DELETE SET NULL,
  service_name text NOT NULL,
  patient_name text NOT NULL,
  patient_phone text NOT NULL,
  patient_email text,
  notes text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  price_snapshot numeric(10,2) NOT NULL DEFAULT 0,
  status public.appointment_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);
GRANT INSERT ON public.appointments TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.appointments TO authenticated;
GRANT ALL ON public.appointments TO service_role;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

CREATE INDEX ON public.appointments (starts_at);
CREATE INDEX ON public.appointments (status);

CREATE POLICY "Anyone can create appointment" ON public.appointments
FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "Admins view appointments" ON public.appointments
FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage appointments" ON public.appointments
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete appointments" ON public.appointments
FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Public view for busy slots (no PII)
CREATE OR REPLACE VIEW public.appointment_busy_slots
WITH (security_invoker = true) AS
SELECT starts_at, ends_at
FROM public.appointments
WHERE status NOT IN ('cancelled', 'no_show');

-- Make the view readable by anon: needs a permissive SELECT policy on the underlying table
-- BUT we don't want anon to read PII. Solution: use a SECURITY DEFINER function instead.
DROP VIEW public.appointment_busy_slots;

CREATE OR REPLACE FUNCTION public.get_busy_slots(_from timestamptz, _to timestamptz)
RETURNS TABLE(starts_at timestamptz, ends_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT starts_at, ends_at FROM public.appointments
  WHERE status NOT IN ('cancelled', 'no_show')
    AND starts_at >= _from AND starts_at < _to
$$;
GRANT EXECUTE ON FUNCTION public.get_busy_slots(timestamptz, timestamptz) TO anon, authenticated;

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER trg_services_updated BEFORE UPDATE ON public.services
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_schedule_updated BEFORE UPDATE ON public.clinic_schedule
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_appointments_updated BEFORE UPDATE ON public.appointments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- SEED
INSERT INTO public.services (name, description, duration_minutes, price, position) VALUES
  ('Avaliação', 'Consulta inicial para diagnóstico e plano de tratamento.', 30, 0, 1),
  ('Limpeza dental', 'Profilaxia completa com remoção de tártaro e polimento.', 45, 150, 2),
  ('Restauração', 'Restauração estética em resina composta.', 60, 250, 3),
  ('Clareamento dental', 'Clareamento profissional com gel de alta concentração.', 90, 800, 4);

INSERT INTO public.clinic_schedule (weekday, start_time, end_time) VALUES
  (1, '08:00', '18:00'),
  (2, '08:00', '18:00'),
  (3, '08:00', '18:00'),
  (4, '08:00', '18:00'),
  (5, '08:00', '18:00'),
  (6, '08:00', '12:00');
