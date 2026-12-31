import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";
import { z } from "zod";
import { rejectPublicReviewSubmission, rejectPublicReviewRead } from "./reviews.server";

function callerIp(): string | null {
  try {
    return getRequestIP({ xForwardedFor: true }) ?? null;
  } catch {
    return null;
  }
}

// Only these fields are accepted from the browser; status, source and ids are set on the server.
const appointmentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(20),
  service: z.string().trim().min(2).max(100),
  doctor: z.string().trim().min(2).max(100),
  appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  appointment_time: z.string().trim().min(4).max(10),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const submitAppointment = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => appointmentSchema.parse(data))
  .handler(async ({ data }) => {
    const { createBooking, toPublicBookingResult } = await import("./booking.server");
    const result = await createBooking(data, { source: "website", ip: callerIp() });
    if (result.ok) {
      try {
        const { queueStaffAlert } = await import("./staff-alert.server");
        queueStaffAlert({
          event: "new_booking",
          source: "website",
          appointment_id: result.id,
          name: data.name,
          phone: data.phone,
          email: null,
          doctor: result.doctor,
          service: data.service,
          appointment_date: data.appointment_date,
          appointment_time: data.appointment_time,
          notes: data.notes ?? null,
        });
      } catch (err) {
        console.error("Could not queue staff alert:", err);
      }
    }
    return toPublicBookingResult(result);
  });

const bookedSlotsSchema = z.object({
  doctor: z.string().trim().min(2).max(100),
  appointment_date: z.string().min(8).max(20),
});

export const getBookedSlots = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => bookedSlotsSchema.parse(data))
  .handler(async ({ data }) => {
    if (data.doctor === "Any Available") return { times: [] as string[] };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("appointments")
      .select("appointment_time")
      .eq("doctor", data.doctor)
      .eq("appointment_date", data.appointment_date)
      .neq("status", "cancelled")
          .is("archived_at", null);
    if (error) throw new Error(error.message);
    // Times the doctor is out are greyed out the same way; no reason is sent to the browser.
    const { blockedSlots, loadUnavailability } = await import("./doctor-availability.server");
    const { windows, error: windowsError } = await loadUnavailability(data.appointment_date, supabaseAdmin);
    if (windowsError) throw new Error(windowsError.message);
    const times = new Set([...(rows ?? []).map((r) => r.appointment_time), ...blockedSlots(windows, data.doctor)]);
    return { times: [...times] };
  });

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(20),
  subject: z.string().trim().min(2).max(150),
  message: z.string().trim().min(2).max(2000),
  website: z.string().max(200).optional().nullable(),
});

export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => contactSchema.parse(data))
  .handler(async ({ data }) => {
    const { createContact } = await import("./booking.server");
    const result = await createContact(data, { ip: callerIp() });
    if (!result.ok) return result;
    return { ok: true as const };
  });

// Keep the former endpoint as a tombstone: no validation or database write runs.
export const submitReview = createServerFn({ method: "POST" })
  .handler(async () => rejectPublicReviewSubmission());

// No app callers remain; retain the former read endpoint as a 404 tombstone too.
export const getApprovedReviews = createServerFn({ method: "GET" })
  .handler(async () => rejectPublicReviewRead());