ALTER TABLE public.appointments ADD COLUMN archived_at timestamptz;

DROP INDEX IF EXISTS public.uq_appointments_active_slot;
CREATE UNIQUE INDEX uq_appointments_active_slot
  ON public.appointments (appointment_date, appointment_time, doctor)
  WHERE status <> 'cancelled' AND archived_at IS NULL;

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
    FOR UPDATE SKIP LOCKED
  )
  RETURNING a.id, a.name, a.doctor,
    to_char(a.appointment_time::time, 'FMHH12:MI AM'),
    coalesce(a.phone_e164, public.normalize_phone_e164(a.phone));
$function$;

CREATE OR REPLACE FUNCTION public.followup_candidates(p_now timestamp with time zone DEFAULT now())
 RETURNS SETOF appointments
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT c.* FROM public.appointments c
  WHERE c.status = 'no_show'
    AND c.archived_at IS NULL
    AND c.followup_sent_at IS NULL
    AND c.followup_attempts < 3
    AND (c.followup_claimed_at IS NULL OR c.followup_claimed_at < p_now - interval '15 minutes')
    AND c.appointment_date BETWEEN (p_now AT TIME ZONE 'Asia/Kolkata')::date - 3
                               AND (p_now AT TIME ZONE 'Asia/Kolkata')::date - 1
    AND (p_now AT TIME ZONE 'Asia/Kolkata')::time >= time '10:00'
    AND (p_now AT TIME ZONE 'Asia/Kolkata')::time < time '20:00'
    AND nullif(btrim(coalesce(c.phone_e164, public.normalize_phone_e164(c.phone))), '') ~ '^\+[1-9][0-9]{7,14}$'
    AND NOT EXISTS (
      SELECT 1 FROM public.appointments o
      WHERE o.id <> c.id
        AND o.archived_at IS NULL
        AND o.phone_e164 = coalesce(c.phone_e164, public.normalize_phone_e164(c.phone))
        AND o.status IN ('pending', 'confirmed')
        AND (o.appointment_date + o.appointment_time::time) > (p_now AT TIME ZONE 'Asia/Kolkata')
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.appointments o
      WHERE o.id <> c.id
        AND o.phone_e164 = coalesce(c.phone_e164, public.normalize_phone_e164(c.phone))
        AND o.followup_sent_at > p_now - interval '14 days'
    )
$function$;