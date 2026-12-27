CREATE FUNCTION public.appointment_doctor_is_out(p_doctor text, p_date date, p_time text)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.doctor_unavailability u
    JOIN public.doctors d ON d.id = u.doctor_id
    WHERE d.name = p_doctor
      AND u.date = p_date
      AND (
        u.all_day
        OR (u.start_time < p_time::time + interval '30 minutes' AND u.end_time > p_time::time)
      )
  );
$function$;
REVOKE ALL ON FUNCTION public.appointment_doctor_is_out(text, date, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.appointment_doctor_is_out(text, date, text) TO service_role;

CREATE OR REPLACE FUNCTION public.claim_due_1h_reminders()
 RETURNS TABLE(id uuid, name text, doctor text, appointment_time text, phone_e164 text)
 LANGUAGE sql
 SET search_path TO 'public'
AS $function$
  UPDATE public.appointments AS a
  SET reminder_1h_claimed_at = now()
  WHERE a.id IN (
    SELECT candidate.id FROM public.appointments AS candidate
    WHERE public.appointment_is_due_for_1h_reminder(
      candidate.status, candidate.appointment_date, candidate.appointment_time,
      candidate.created_at, candidate.reminder_1h_claimed_at,
      candidate.reminder_1h_sent_at, now()
    )
      AND candidate.archived_at IS NULL
      AND nullif(btrim(coalesce(candidate.phone_e164,
        public.normalize_phone_e164(candidate.phone))), '') ~ '^\+[1-9][0-9]{7,14}$'
      AND NOT public.appointment_doctor_is_out(
        candidate.doctor, candidate.appointment_date, candidate.appointment_time)
    FOR UPDATE SKIP LOCKED
  )
  RETURNING a.id, a.name, a.doctor,
    to_char(a.appointment_time::time, 'FMHH12:MI AM'),
    coalesce(a.phone_e164, public.normalize_phone_e164(a.phone));
$function$;

ALTER TABLE public.appointment_status_log ADD COLUMN old_doctor text, ADD COLUMN new_doctor text;

CREATE OR REPLACE FUNCTION public.log_appointment_status_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_via text;
  v_doctor_changed boolean := NEW.doctor IS DISTINCT FROM OLD.doctor;
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status OR v_doctor_changed THEN
    v_via := CASE WHEN NEW.change_source = 'staff' THEN 'admin'
                  WHEN NEW.change_source = 'patient' THEN 'whatsapp_bot'
                  ELSE coalesce(NEW.change_source, 'unknown') END;
    INSERT INTO public.appointment_status_log(appointment_id, old_status, new_status, changed_by, via, old_doctor, new_doctor)
    VALUES (NEW.id, OLD.status, NEW.status,
            CASE WHEN v_uid IS NOT NULL THEN v_uid::text
                 WHEN NEW.change_source = 'patient' THEN 'patient'
                 ELSE 'system' END,
            v_via,
            CASE WHEN v_doctor_changed THEN OLD.doctor END,
            CASE WHEN v_doctor_changed THEN NEW.doctor END);
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER trg_log_appointment_status_change ON public.appointments;
CREATE TRIGGER trg_log_appointment_status_change
AFTER UPDATE OF status, doctor ON public.appointments
FOR EACH ROW EXECUTE FUNCTION public.log_appointment_status_change();