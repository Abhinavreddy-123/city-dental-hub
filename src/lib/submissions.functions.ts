import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

function anonClient() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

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

const reviewSchema = z.object({
  name: z.string().trim().min(2).max(100),
  location: z.string().trim().max(100).optional().nullable(),
  rating: z.number().int().min(1).max(5),
  treatment: z.string().trim().max(100).optional().nullable(),
  message: z.string().trim().min(5).max(1500),
});

export const submitReview = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => reviewSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = anonClient();
    const { error } = await supabase.from("reviews").insert({ ...data, approved: false });
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const getApprovedReviews = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const supabase = anonClient();
    const { data, error } = await supabase
      .from("reviews")
      .select("id, name, location, rating, treatment, message, created_at")
      .eq("approved", true)
      .order("created_at", { ascending: false })
      .limit(60);
    if (error) {
      console.error("getApprovedReviews failed:", error.message);
      return [];
    }
    return data ?? [];
  } catch (err) {
    // Transient backend/network failure (e.g. upstream 521) — degrade gracefully
    console.error("getApprovedReviews threw:", err);
    return [];
  }
});