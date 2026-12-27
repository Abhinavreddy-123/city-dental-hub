import { createFileRoute } from "@tanstack/react-router";
import { jsonError, jsonOk, rateLimit, requireSharedSecret } from "@/lib/wa.server";
import { findAffectedUpcoming } from "@/lib/doctor-availability.server";

export const Route = createFileRoute("/api/public/wa/affected-appointments")({
  server: {
    handlers: {
      // Read-only: upcoming appointments on one date that fall inside their doctor's time off.
      GET: async ({ request }: { request: Request }) => {
        const unauthorized = requireSharedSecret(request);
        if (unauthorized) return unauthorized;
        if (!rateLimit("affected-appointments", 240, 60_000)) {
          return jsonError("rate_limited", "Too many requests. Try again shortly.", 429);
        }
        const date = new URL(request.url).searchParams.get("date") ?? "";
        const parsed = new Date(`${date}T00:00:00Z`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
          return jsonError("invalid_input", "Query param `date` must be a real date, YYYY-MM-DD.", 400);
        }
        const { appointments, error } = await findAffectedUpcoming({ date });
        if (error) {
          console.error("Affected appointments lookup failed:", error.message);
          return jsonError("db_error", "Could not load affected appointments. Please try again.", 500);
        }
        return jsonOk({
          date,
          appointments: appointments.map((a) => ({
            time: a.appointment_time,
            doctor: a.doctor,
            patient_name: a.name,
            phone: a.phone_e164 ?? a.phone,
          })),
        });
      },
    },
  },
});
