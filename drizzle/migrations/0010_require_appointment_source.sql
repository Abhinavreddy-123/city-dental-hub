UPDATE public.appointments SET source = 'unknown' WHERE source IS NULL;
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_source_allowed CHECK (source IN ('whatsapp_bot', 'website', 'admin', 'unknown'));
ALTER TABLE public.appointments ALTER COLUMN source SET NOT NULL;