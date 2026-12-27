import { createFileRoute } from "@tanstack/react-router";
import { admin, jsonError, jsonOk, normalizePhone, rateLimit, requireSharedSecret } from "@/lib/wa.server";

export const Route = createFileRoute("/api/public/wa/doctor-by-phone")({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const unauthorized = requireSharedSecret(request);
        if (unauthorized) return unauthorized;
        if (!rateLimit("doctor-by-phone", 240, 60_000)) {
          return jsonError("rate_limited", "Too many requests. Try again shortly.", 429);
        }
        const phone = normalizePhone(new URL(request.url).searchParams.get("phone") ?? "");
        if (!phone) return jsonError("invalid_input", "Query param `phone` is required.", 400);

        const { data, error } = await admin()
          .from("doctors")
          .select("id, name")
          .eq("whatsapp_number", phone)
          .eq("active", true)
          .maybeSingle();
        if (error) return jsonError("db_error", error.message, 500);
        return jsonOk({ is_doctor: Boolean(data), doctor_id: data?.id ?? null, name: data?.name ?? null });
      },
    },
  },
});
