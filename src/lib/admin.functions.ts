import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

async function ensureAdmin(ctx: { supabase: any; userId: string }) {
  const { data, error } = await ctx.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", ctx.userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin access required");
}

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await ensureAdmin(context);
    const [appts, contacts, reviews] = await Promise.all([
      context.supabase.from("appointments").select("*").order("created_at", { ascending: false }),
      context.supabase.from("contact_submissions").select("*").order("created_at", { ascending: false }),
      context.supabase.from("reviews").select("*").order("created_at", { ascending: false }),
    ]);
    if (appts.error) throw new Error(appts.error.message);
    if (contacts.error) throw new Error(contacts.error.message);
    if (reviews.error) throw new Error(reviews.error.message);
    return {
      appointments: appts.data ?? [],
      contacts: contacts.data ?? [],
      reviews: reviews.data ?? [],
    };
  });

export const checkIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    return { isAdmin: !!data, userId: context.userId };
  });

export const updateAppointmentStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      id: z.string().uuid(),
      status: z.enum(["pending", "confirmed", "completed", "cancelled", "no_show"]),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const { error } = await context.supabase
      .from("appointments")
      .update({ status: data.status, change_source: "staff" })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const deleteAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    // "Delete" archives: the row, its status log and digest entries are kept.
    const { error } = await context.supabase
      .from("appointments")
      .update({ archived_at: new Date().toISOString() })
      .eq("id", data.id)
      .is("archived_at", null);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

/** Brings an archived appointment back; refused when its slot has been booked by someone else meanwhile. */
export const restoreAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const { error } = await context.supabase
      .from("appointments")
      .update({ archived_at: null })
      .eq("id", data.id);
    if (error) {
      if (error.code === "23505" || error.message.includes("uq_appointments_active_slot")) {
        return {
          ok: false as const,
          message: "This slot has since been booked by another patient. Cancel or move that booking first, then restore.",
        };
      }
      throw new Error(error.message);
    }
    return { ok: true as const };
  });

export const resolveContact = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), resolved: z.boolean() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const { error } = await context.supabase
      .from("contact_submissions")
      .update({ resolved: data.resolved })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const deleteContact = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const { error } = await context.supabase.from("contact_submissions").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const approveReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), approved: z.boolean() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const { error } = await context.supabase
      .from("reviews")
      .update({ approved: data.approved })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const deleteReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const { error } = await context.supabase.from("reviews").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });
/** Undo a completed/no-show mark: back to confirmed, release any follow-up claim. */
export const undoAppointmentOutcome = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const { error } = await context.supabase
      .from("appointments")
      .update({ status: "confirmed", followup_claimed_at: null, change_source: "staff" })
      .eq("id", data.id)
      .in("status", ["completed", "no_show"]);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

/** Staff booking: admin role checked here on the server; source is always "admin". No staff alert, no patient message. */
export const createAdminAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      name: z.string().trim().min(2).max(100),
      phone: z.string().trim().min(7).max(20),
      service: z.string().trim().min(2).max(100),
      doctor: z.string().trim().min(2).max(100),
      appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      appointment_time: z.string().trim().min(4).max(10),
      notes: z.string().trim().max(1000).optional().nullable(),
      book_anyway: z.boolean().optional(),
      book_anyway_unavailable: z.boolean().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const { createBooking } = await import("./booking.server");
    const { book_anyway, book_anyway_unavailable, ...input } = data;
    return createBooking(input, {
      source: "admin",
      allowAdditional: book_anyway === true,
      allowUnavailable: book_anyway_unavailable === true,
    });
  });

/** Read-only view for staff: each doctor, their WhatsApp number and time off for the next 30 days. */
export const getDoctorAvailability = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await ensureAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const from = new Date(Date.now() + 5.5 * 60 * 60_000).toISOString().slice(0, 10);
    const to = new Date(Date.parse(`${from}T00:00:00Z`) + 30 * 86_400_000).toISOString().slice(0, 10);
    const [doctors, windows] = await Promise.all([
      supabaseAdmin.from("doctors").select("id, name, whatsapp_number, active").order("name"),
      supabaseAdmin
        .from("doctor_unavailability")
        .select("id, doctor_id, date, all_day, start_time, end_time, internal_note")
        .gte("date", from)
        .lte("date", to)
        .order("date")
        .order("start_time"),
    ]);
    if (doctors.error) throw new Error(doctors.error.message);
    if (windows.error) throw new Error(windows.error.message);
    return { from, to, doctors: doctors.data ?? [], windows: windows.data ?? [] };
  });

/** Staff set or clear a doctor's WhatsApp number here so it never passes through chat or code. */
export const updateDoctorWhatsapp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ doctor_id: z.string().uuid(), whatsapp_number: z.string().trim().max(20) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const { normalizePhone } = await import("./wa.server");
    const { logAvailabilityChange } = await import("./doctor-availability.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let number: string | null = null;
    if (data.whatsapp_number !== "") {
      number = normalizePhone(data.whatsapp_number);
      if (!number || !/^\+[1-9][0-9]{7,14}$/.test(number)) {
        return { ok: false as const, message: "Please enter a valid WhatsApp number, for example +91 98765 43210." };
      }
    }
    const { data: saved, error } = await supabaseAdmin
      .from("doctors")
      .update({ whatsapp_number: number })
      .eq("id", data.doctor_id)
      .select("id")
      .maybeSingle();
    if (error) {
      if (error.code === "23505") return { ok: false as const, message: "Another doctor already uses this number." };
      throw new Error(error.message);
    }
    if (!saved) return { ok: false as const, message: "Doctor not found." };
    await logAvailabilityChange(supabaseAdmin, {
      doctor_id: data.doctor_id,
      action: number ? "whatsapp_number_set" : "whatsapp_number_cleared",
      changed_by: context.userId,
      via: "admin",
    });
    return { ok: true as const, whatsapp_number: number };
  });

/** "Needs attention": upcoming appointments inside their doctor's time off, and whether the other doctor is free then. */
export const getNeedsAttention = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await ensureAdmin(context);
    const { findAffectedUpcoming, otherDoctorStatus } = await import("./doctor-availability.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const found = await findAffectedUpcoming({ db: supabaseAdmin });
    if (found.error) throw new Error(found.error.message);
    const items = await Promise.all(
      found.appointments.map(async (a) => {
        const status = await otherDoctorStatus(a, found.windows, supabaseAdmin);
        if (status.error) throw new Error(status.error.message);
        return { id: a.id, other_doctor: status.other, other_doctor_free: status.free };
      }),
    );
    return { items };
  });

/** Staff-only: move an affected appointment to the other doctor at the same date and time. No messages are sent. */
export const moveAppointmentToOtherDoctor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const { moveToOtherDoctor } = await import("./doctor-availability.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Checks read with the service role; the update runs as the signed-in staff member.
    return moveToOtherDoctor(data.id, { db: supabaseAdmin, writer: context.supabase });
  });
