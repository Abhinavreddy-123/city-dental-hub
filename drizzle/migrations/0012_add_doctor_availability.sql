CREATE TABLE public.doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  whatsapp_number text UNIQUE CHECK (whatsapp_number IS NULL OR whatsapp_number ~ '^\+[1-9][0-9]{7,14}$'),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.doctors TO service_role;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.doctor_unavailability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  date date NOT NULL,
  all_day boolean NOT NULL DEFAULT false,
  start_time time,
  end_time time,
  internal_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT doctor_unavailability_window CHECK (
    all_day OR (start_time IS NOT NULL AND end_time IS NOT NULL AND start_time < end_time)
  )
);
CREATE INDEX doctor_unavailability_doctor_date_idx ON public.doctor_unavailability (doctor_id, date);
CREATE INDEX doctor_unavailability_date_idx ON public.doctor_unavailability (date);
GRANT ALL ON public.doctor_unavailability TO service_role;
ALTER TABLE public.doctor_unavailability ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.doctor_day_status (
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  date date NOT NULL,
  status text NOT NULL CHECK (status IN ('available', 'unavailable', 'partial')),
  confirmed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (doctor_id, date)
);
GRANT ALL ON public.doctor_day_status TO service_role;
ALTER TABLE public.doctor_day_status ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.doctor_availability_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  action text NOT NULL,
  date date,
  status text,
  start_time time,
  end_time time,
  changed_by text NOT NULL,
  via text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX doctor_availability_log_doctor_idx ON public.doctor_availability_log (doctor_id, changed_at);
GRANT ALL ON public.doctor_availability_log TO service_role;
ALTER TABLE public.doctor_availability_log ENABLE ROW LEVEL SECURITY;

INSERT INTO public.doctors (name) VALUES ('Dr. P. Manoranjan Reddy'), ('Dr. Srujana Kota');