import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { admin, jsonError, jsonOk, rateLimit, requireSharedSecret } from "@/lib/wa.server";
import {
  changedByFrom,
  clockToMinutes,
  logAvailabilityChange,
  minutesToClock,
  statusFromWindows,
  validateAvailabilityDate,
} from "@/lib/doctor-availability.server";

const schema = z.object({
  doctor_id: z.string().uuid(),
  date: z.string().trim(),
  start_time: z.string().trim().max(12).optional().nullable(),
  end_time: z.string().trim().max(12).optional().nullable(),
  changed_by_phone: z.string().trim().max(20).optional().nullable(),
});

export const Route = createFileRoute("/api/public/wa/doctor-availability-clear")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const unauthorized = requireSharedSecret(request);
        if (unauthorized) return unauthorized;
        if (!rateLimit("doctor-availability-clear", 60, 60_000)) {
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
        if (hasStart !== hasEnd) return jsonError("invalid_input", "Send both `start_time` and `end_time`, or neither.", 400);
        if (hasStart && (start === null || end === null || start >= end)) {
          return jsonError("invalid_input", "Times must look like 12:15 or 12:15 PM, with start before end.", 400);
        }

        const db = admin();
        const { data: doctor, error: doctorError } = await db
          .from("doctors")
          .select("id, whatsapp_number")
          .eq("id", input.doctor_id)
          .eq("active", true)
          .maybeSingle();
        if (doctorError) return jsonError("db_error", doctorError.message, 500);
        if (!doctor) return jsonError("not_found", "No active doctor with that id.", 404);

        // No times: clear the whole date. With times: clear the window with exactly those times.
        let removal = db.from("doctor_unavailability").delete().eq("doctor_id", doctor.id).eq("date", input.date);
        if (hasStart) removal = removal.eq("start_time", minutesToClock(start!)).eq("end_time", minutesToClock(end!));
        const { data: removed, error: removeError } = await removal.select("id");
        if (removeError) return jsonError("db_error", removeError.message, 500);

        const { data: remaining, error: remainingError } = await db
          .from("doctor_unavailability")
          .select("all_day")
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
          action: "clear",
          date: input.date,
          status,
          start_time: hasStart ? minutesToClock(start!) : null,
          end_time: hasStart ? minutesToClock(end!) : null,
          changed_by: changedByFrom(input.changed_by_phone, doctor.whatsapp_number),
          via: "whatsapp",
        });

        return jsonOk({ cleared: removed?.length ?? 0, doctor_id: doctor.id, date: input.date, status });
      },
    },
  },
});
