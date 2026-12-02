CREATE TABLE public.appointment_status_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  old_status text,
  new_status text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now(),
  changed_by text NOT NULL,
  via text NOT NULL
);
CREATE INDEX appointment_status_log_appt_idx ON public.appointment_status_log(appointment_id, changed_at);
GRANT ALL ON public.appointment_status_log TO service_role;
REVOKE ALL ON public.appointment_status_log FROM anon, authenticated;
ALTER TABLE public.appointment_status_log ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.log_appointment_status_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_via text;
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    v_via := CASE WHEN NEW.change_source = 'staff' THEN 'admin'
                  WHEN NEW.change_source = 'patient' THEN 'whatsapp_bot'
                  ELSE coalesce(NEW.change_source, 'unknown') END;
    INSERT INTO public.appointment_status_log(appointment_id, old_status, new_status, changed_by, via)
    VALUES (NEW.id, OLD.status, NEW.status,
            CASE WHEN v_uid IS NOT NULL THEN v_uid::text
                 WHEN NEW.change_source = 'patient' THEN 'patient'
                 ELSE 'system' END,
            v_via);
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.log_appointment_status_change() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_log_appointment_status_change
AFTER UPDATE OF status ON public.appointments
FOR EACH ROW EXECUTE FUNCTION public.log_appointment_status_change();