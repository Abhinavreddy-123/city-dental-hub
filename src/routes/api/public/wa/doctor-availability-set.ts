import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { admin, jsonError, jsonOk, rateLimit, requireSharedSecret } from "@/lib/wa.server";
import {
  changedByFrom,
  clockToMinutes,
  findAffectedAppointments,
  logAvailabilityChange,
  minutesToClock,
  statusFromWindows,
  validateAvailabilityDate,
} from "@/lib/doctor-availability.server";

const schema = z.object({
  doctor_id: z.string().uuid(),
  date: z.string().trim(),
  status: z.enum(["available", "unavailable", "partial"]),
  start_time: z.string().trim().max(12).optional().nullable(),
  end_time: z.string().trim().max(12).optional().nullable(),
  internal_note: z.string().trim().max(500).optional().nullable(),
  changed_by_phone: z.string().trim().max(20).optional().nullable(),
});

export const Route = createFileRoute("/api/public/wa/doctor-availability-set")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const unauthorized = requireSharedSecret(request);
        if (unauthorized) return unauthorized;
        if (!rateLimit("doctor-availability-set", 60, 60_000)) {
          return jsonError("rate_limited", "Too many requests. Try again shortly.", 429);
        }
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return jsonError("invalid_input", "Body must be valid JSON.", 400);
        }
        const parsed = schema.safeParse(body);
        if (!parsed.success) return jsonError("invalid_input", "Validation failed.", 400, parsed.error.flatten());
        const input = parsed.data;

        const dateError = validateAvailabilityDate(input.date);
        if (dateError) return jsonError("invalid_input", dateError, 400);

        const hasStart = Boolean(input.start_time);
        const hasEnd = Boolean(input.end_time);
        const start = clockToMinutes(input.start_time);
        const end = clockToMinutes(input.end_time);
        if ((hasStart && start === null) || (hasEnd && end === null)) {
          return jsonError("invalid_input", "Times must look like 12:15 or 12:15 PM.", 400);
        }
        if (hasStart !== hasEnd) return jsonError("invalid_input", "Send both `start_time` and `end_time`, or neither.", 400);
        if (input.status === "partial" && !hasStart) {
          return jsonError("invalid_input", "`partial` needs `start_time` and `end_time`.", 400);
        }
        if (start !== null && end !== null && start >= end) {
          return jsonError("invalid_input", "`start_time` must be before `end_time`.", 400);
        }

        const db = admin();
        const { data: doctor, error: doctorError } = await db
          .from("doctors")
          .select("id, name, whatsapp_number")
          .eq("id", input.doctor_id)
          .eq("active", true)
          .maybeSingle();
        if (doctorError) return jsonError("db_error", doctorError.message, 500);
        if (!doctor) return jsonError("not_found", "No active doctor with that id.", 404);

        const timed = input.status !== "available" && start !== null && end !== null;
        const window = {
          all_day: !timed,
          start_time: timed ? minutesToClock(start!) : null,
          end_time: timed ? minutesToClock(end!) : null,
        };

        // available: clear the day. Whole day out: replace the day's windows. A timed window: add it (once).
        let removal = db.from("doctor_unavailability").delete().eq("doctor_id", doctor.id).eq("date", input.date);
        if (timed) removal = removal.eq("start_time", window.start_time!).eq("end_time", window.end_time!);
        const { error: removeError } = await removal;
        if (removeError) return jsonError("db_error", removeError.message, 500);

        if (input.status !== "available") {
          const { error: insertError } = await db.from("doctor_unavailability").insert({
            doctor_id: doctor.id,
            date: input.date,
            ...window,
            internal_note: input.internal_note || null,
          });
          if (insertError) return jsonError("db_error", insertError.message, 500);
        }

        const { data: remaining, error: remainingError } = await db
          .from("doctor_unavailability")
          .select("all_day, start_time, end_time")
          .eq("doctor_id", doctor.id)
          .eq("date", input.date);
        if (remainingError) return jsonError("db_error", remainingError.message, 500);

        const status = statusFromWindows(remaining ?? []);
        const { error: statusError } = await db
          .from("doctor_day_status")
          .upsert({ doctor_id: doctor.id, date: input.date, status, confirmed_at: new Date().toISOString() });
        if (statusError) return jsonError("db_error", statusError.message, 500);

        await logAvailabilityChange(db, {
          doctor_id: doctor.id,
          action: "set",
          date: input.date,
          status: input.status,
          start_time: window.start_time,
          end_time: window.end_time,
          changed_by: changedByFrom(input.changed_by_phone, doctor.whatsapp_number),
          via: "whatsapp",
        });

        // Report only; nothing is cancelled and no patient is messaged.
        const { affected, error: affectedError } = await findAffectedAppointments(
          doctor.name,
          input.date,
          remaining ?? [],
          db,
        );
        if (affectedError) return jsonError("db_error", affectedError.message, 500);

        return jsonOk({ saved: true, doctor_id: doctor.id, date: input.date, status, affected_appointments: affected });
      },
    },
  },
});
