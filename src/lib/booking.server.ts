import { TIME_SLOTS } from "@/lib/site";
import {
  admin,
  findSlotClash,
  findUpcomingAppointments,
  isClosed,
  normalizePhone,
  rateLimit,
  timeToMinutes,
  WA_DOCTORS,
} from "@/lib/wa.server";
import { DOCTOR_UNAVAILABLE_MESSAGE, loadUnavailability, windowBlocksSlot } from "@/lib/doctor-availability.server";

/** The only text the website may show when a phone's existing bookings block a new one. */
export const BLOCKED_MESSAGE =
  "We couldn't complete this booking online. To change an existing appointment or book another, please message us on WhatsApp or call the clinic.";
export const SLOT_TAKEN_MESSAGE =
  "Sorry, this slot was just booked by another patient — please choose a different time or doctor";
export const RATE_LIMIT_MESSAGE = "Too many attempts. Please try again later or call the clinic.";
const GENERIC_ERROR = "Something went wrong while booking. Please try again or call the clinic.";

const ANY_DOCTOR = "Any Available";
const FALLBACK_DOCTORS = ["Dr. Srujana Kota", "Dr. P. Manoranjan Reddy"];
const E164 = /^\+[1-9][0-9]{7,14}$/;
const HOUR = 60 * 60_000;

type Db = ReturnType<typeof admin>;

export type BookingInput = {
  name: string;
  phone: string;
  service: string;
  doctor: string;
  appointment_date: string;
  appointment_time: string;
  notes?: string | null | undefined;
};

export type BookingOptions = {
  /** Set by the server, never by the caller's input. */
  source: "website" | "admin";
  /** Staff-only override of the one-upcoming-appointment-per-phone rule. */
  allowAdditional?: boolean;
  /** Staff-only override: book inside a doctor's unavailable window. */
  allowUnavailable?: boolean;
  ip?: string | null;
  now?: number;
  db?: Db;
};

export type BookingResult =
  | { ok: true; id: string; doctor: string }
  | { ok: false; reason: "invalid" | "slot_taken" | "doctor_unavailable" | "rate_limited" | "phone_limit"; message: string }
  | {
      ok: false;
      reason: "already_has_upcoming";
      message: string;
      existing: { name: string; doctor: string; date: string; time: string };
    };

/** Returns an error message when the date/time is not a real, future, open clinic slot (India time). */
export function validateBookingWhen(date: string, time: string, now = Date.now()): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Please choose a valid date.";
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    return "Please choose a valid date.";
  }
  if (!TIME_SLOTS.includes(time)) return "Please choose one of the clinic's time slots.";
  if (isClosed(date)) return "We are closed on Sundays. Please pick another day.";
  const nowIST = new Date(now + 5.5 * HOUR);
  const today = nowIST.toISOString().slice(0, 10);
  const nowMinutes = nowIST.getUTCHours() * 60 + nowIST.getUTCMinutes();
  if (date < today || (date === today && timeToMinutes(time) <= nowMinutes)) {
    return "Please choose a date and time in the future.";
  }
  return null;
}

/**
 * The single server-side path for website and admin-portal bookings.
 * Status, source and change_source are fixed here; nothing from the caller can set them.
 */
export async function createBooking(input: BookingInput, opts: BookingOptions): Promise<BookingResult> {
  const invalid = (message: string) => ({ ok: false as const, reason: "invalid" as const, message });
  const name = input.name.trim();
  const service = input.service.trim();
  const notes = input.notes?.trim() || null;
  if (name.length < 2 || name.length > 100) return invalid("Please enter the patient's full name.");
  if (service.length < 2 || service.length > 100) return invalid("Please choose a service.");
  if (notes && notes.length > 1000) return invalid("Notes are too long.");
  const phoneE164 = normalizePhone(input.phone);
  if (!phoneE164 || !E164.test(phoneE164)) return invalid("Please enter a valid phone number.");
  if (input.doctor !== ANY_DOCTOR && !WA_DOCTORS.includes(input.doctor)) return invalid("Please choose a doctor.");
  const whenError = validateBookingWhen(input.appointment_date, input.appointment_time, opts.now);
  if (whenError) return invalid(whenError);

  if (opts.source === "website") {
    const ipOk = opts.ip ? rateLimit(`web-book:ip:${opts.ip}`, 20, HOUR) : true;
    const phoneOk = rateLimit(`web-book:phone:${phoneE164}`, 5, HOUR);
    if (!ipOk || !phoneOk) return { ok: false, reason: "rate_limited", message: RATE_LIMIT_MESSAGE };
  }

  const db = opts.db ?? admin();

  if (opts.allowAdditional !== true) {
    const { appointments, error } = await findUpcomingAppointments(phoneE164, undefined, db);
    if (error) {
      console.error("Booking: could not check existing appointments:", error.message);
      throw new Error(GENERIC_ERROR);
    }
    const existing = appointments[0];
    if (existing) {
      return {
        ok: false,
        reason: "already_has_upcoming",
        message: BLOCKED_MESSAGE,
        existing: {
          name: existing.name,
          doctor: existing.doctor,
          date: existing.appointment_date,
          time: existing.appointment_time,
        },
      };
    }
  }

  if (opts.source === "website") {
    // Durable per-phone cap (survives restarts, unlike the in-memory limiter).
    const dayStart = new Date((opts.now ?? Date.now()) - 24 * HOUR).toISOString();
    const { count, error } = await db
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("phone_e164", phoneE164)
      .gte("created_at", dayStart);
    if (error) {
      console.error("Booking: could not count recent bookings:", error.message);
      throw new Error(GENERIC_ERROR);
    }
    if ((count ?? 0) >= 5) return { ok: false, reason: "phone_limit", message: BLOCKED_MESSAGE };
  }

  const { windows, error: windowsError } = await loadUnavailability(input.appointment_date, db);
  if (windowsError) {
    console.error("Booking: doctor availability check failed:", windowsError.message);
    throw new Error(GENERIC_ERROR);
  }
  const isOut = (doctor: string) =>
    windows.some((w) => w.doctor === doctor && windowBlocksSlot(w, input.appointment_time));
  const requested = input.doctor === ANY_DOCTOR ? FALLBACK_DOCTORS : [input.doctor];
  // Doctors who are in come first; ones who are out are only tried with the staff override.
  const candidates = [
    ...requested.filter((doctor) => !isOut(doctor)),
    ...(opts.allowUnavailable === true ? requested.filter(isOut) : []),
  ];
  if (candidates.length === 0) {
    return { ok: false, reason: "doctor_unavailable", message: DOCTOR_UNAVAILABLE_MESSAGE };
  }
  for (const doctor of candidates) {
    const { clash, error: clashError } = await findSlotClash(
      doctor,
      input.appointment_date,
      input.appointment_time,
      db,
    );
    if (clashError) {
      console.error("Booking: slot check failed:", clashError.message);
      throw new Error(GENERIC_ERROR);
    }
    if (clash) continue;

    const { data, error } = await db
      .from("appointments")
      .insert({
        name,
        phone: input.phone.trim(),
        service,
        doctor,
        appointment_date: input.appointment_date,
        appointment_time: input.appointment_time,
        notes,
        status: "pending",
        source: opts.source,
        change_source: opts.source === "admin" ? "staff" : "patient",
      })
      .select("id")
      .single();
    if (error) {
      if (error.code === "23505" || error.message.includes("uq_appointments_active_slot")) continue;
      console.error("Booking: insert failed:", error.message);
      throw new Error(GENERIC_ERROR);
    }
    return { ok: true, id: data.id, doctor };
  }
  return { ok: false, reason: "slot_taken", message: SLOT_TAKEN_MESSAGE };
}

/**
 * What the public website may see. Every block tied to a phone's existing bookings
 * collapses to one identical response, so the form never confirms which numbers have appointments.
 */
export function toPublicBookingResult(result: BookingResult) {
  if (result.ok) return { ok: true as const, doctor: result.doctor };
  if (result.reason === "already_has_upcoming" || result.reason === "phone_limit") {
    return { ok: false as const, reason: "blocked" as const, message: BLOCKED_MESSAGE };
  }
  return { ok: false as const, reason: result.reason, message: result.message };
}

export type ContactInput = {
  name: string;
  phone: string;
  subject: string;
  message: string;
  /** Honeypot: real visitors never see or fill this field. */
  website?: string | null | undefined;
};

/** Saves a contact message with the service role. `resolved` is always set here. */
export async function createContact(
  input: ContactInput,
  opts: { ip?: string | null; db?: Db } = {},
): Promise<{ ok: true; saved: boolean } | { ok: false; message: string }> {
  if (input.website && input.website.trim() !== "") return { ok: true, saved: false };
  const phoneE164 = normalizePhone(input.phone);
  if (!phoneE164 || !E164.test(phoneE164)) return { ok: false, message: "Please enter a valid phone number." };
  const ipOk = opts.ip ? rateLimit(`web-contact:ip:${opts.ip}`, 5, HOUR) : true;
  const phoneOk = rateLimit(`web-contact:phone:${phoneE164}`, 5, HOUR);
  if (!ipOk || !phoneOk) return { ok: false, message: RATE_LIMIT_MESSAGE };
  const db = opts.db ?? admin();
  const { error } = await db.from("contact_submissions").insert({
    name: input.name.trim(),
    phone: input.phone.trim(),
    subject: input.subject.trim(),
    message: input.message.trim(),
    resolved: false,
  });
  if (error) {
    console.error("Contact: insert failed:", error.message);
    throw new Error("Something went wrong. Please try again or call the clinic.");
  }
  return { ok: true, saved: true };
}
