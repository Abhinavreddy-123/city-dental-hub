import { createFileRoute } from "@tanstack/react-router";
import { admin, jsonError, jsonOk, rateLimit, requireSharedSecret } from "@/lib/wa.server";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_DAYS = 92;

export const Route = createFileRoute("/api/public/wa/doctor-availability")({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const unauthorized = requireSharedSecret(request);
        if (unauthorized) return unauthorized;
        if (!rateLimit("doctor-availability", 240, 60_000)) {
          return jsonError("rate_limited", "Too many requests. Try again shortly.", 429);
        }
        const params = new URL(request.url).searchParams;
        const doctorId = params.get("doctor_id") ?? "";
        if (!UUID.test(doctorId)) return jsonError("invalid_input", "Query param `doctor_id` must be a doctor id.", 400);

        const today = new Date(Date.now() + 5.5 * 60 * 60_000).toISOString().slice(0, 10);
        const from = params.get("from") || today;
        const plus = (date: string, days: number) =>
          new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
        if (!DATE.test(from) || Number.isNaN(Date.parse(`${from}T00:00:00Z`))) {
          return jsonError("invalid_input", "`from` must be YYYY-MM-DD.", 400);
        }
        const to = params.get("to") || plus(from, 30);
        if (!DATE.test(to) || Number.isNaN(Date.parse(`${to}T00:00:00Z`))) {
          return jsonError("invalid_input", "`to` must be YYYY-MM-DD.", 400);
        }
        if (to < from) return jsonError("invalid_input", "`to` must not be before `from`.", 400);
        if (to > plus(from, MAX_DAYS)) return jsonError("invalid_input", `The range can be at most ${MAX_DAYS} days.`, 400);

        const db = admin();
        const { data: doctor, error: doctorError } = await db
          .from("doctors")
          .select("id, name")
          .eq("id", doctorId)
          .maybeSingle();
        if (doctorError) return jsonError("db_error", doctorError.message, 500);
        if (!doctor) return jsonError("not_found", "No doctor with that id.", 404);

        // The internal note is deliberately not returned.
        const [windows, statuses] = await Promise.all([
          db
            .from("doctor_unavailability")
            .select("id, date, all_day, start_time, end_time")
            .eq("doctor_id", doctorId)
            .gte("date", from)
            .lte("date", to)
            .order("date", { ascending: true })
            .order("start_time", { ascending: true }),
          db
            .from("doctor_day_status")
            .select("date, status, confirmed_at")
            .eq("doctor_id", doctorId)
            .gte("date", from)
            .lte("date", to)
            .order("date", { ascending: true }),
        ]);
        if (windows.error) return jsonError("db_error", windows.error.message, 500);
        if (statuses.error) return jsonError("db_error", statuses.error.message, 500);

        return jsonOk({
          doctor_id: doctor.id,
          name: doctor.name,
          from,
          to,
          windows: (windows.data ?? []).map((w) => ({
            ...w,
            start_time: w.start_time?.slice(0, 5) ?? null,
            end_time: w.end_time?.slice(0, 5) ?? null,
          })),
          day_statuses: statuses.data ?? [],
        });
      },
    },
  },
});
