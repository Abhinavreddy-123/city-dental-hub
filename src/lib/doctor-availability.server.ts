import { TIME_SLOTS } from "@/lib/site";
import { admin, isClosed, timeToMinutes } from "@/lib/wa.server";

type Db = ReturnType<typeof admin>;

/** Length of one bookable slot. A window blocks every slot it overlaps at all. */
export const SLOT_MINUTES = 30;
export const DOCTOR_UNAVAILABLE_MESSAGE = "The doctor isn't available at that time. Please choose another time.";

export type Window = { doctor: string; all_day: boolean; start_time: string | null; end_time: string | null };

/** "12:15", "12:15:00", "12:15 PM" or "5:30pm" -> minutes since midnight; null when unreadable. */
export function clockToMinutes(value: string | null | undefined): number | null {
  if (!value) return null;
  const text = value.trim();
  const h24 = /^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(text);
  if (h24) return Number(h24[1]) * 60 + Number(h24[2]);
  const h12 = /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i.exec(text);
  if (!h12) return null;
  const hour = Number(h12[1]);
  if (hour < 1 || hour > 12) return null;
  return ((hour % 12) + (h12[3]!.toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(h12[2]);
}

/** Minutes -> "HH:MM" as the database stores it. */
export function minutesToClock(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** True when the window overlaps the 30-minute slot starting at `slot` (e.g. "12:00 PM"). */
export function windowBlocksSlot(w: Pick<Window, "all_day" | "start_time" | "end_time">, slot: string): boolean {
  if (w.all_day) return true;
  const start = clockToMinutes(w.start_time);
  const end = clockToMinutes(w.end_time);
  if (start === null || end === null) return false;
  const slotStart = timeToMinutes(slot);
  return start < slotStart + SLOT_MINUTES && end > slotStart;
}

/** Clinic slots a doctor cannot take on the day the windows belong to. */
export function blockedSlots(windows: Window[], doctor: string): Set<string> {
  const mine = windows.filter((w) => w.doctor === doctor);
  return new Set(TIME_SLOTS.filter((slot) => mine.some((w) => windowBlocksSlot(w, slot))));
}

/** All unavailability windows on one date, with the doctor's name as stored on appointments. */
export async function loadUnavailability(date: string, db: Db = admin()) {
  const { data, error } = await db
    .from("doctor_unavailability")
    .select("all_day, start_time, end_time, doctors!inner(name)")
    .eq("date", date);
  const windows: Window[] = (data ?? []).map((row) => ({
    doctor: row.doctors.name,
    all_day: row.all_day,
    start_time: row.start_time,
    end_time: row.end_time,
  }));
  return { windows, error };
}

/** The one check every booking path uses: is this doctor out for this slot? */
export async function isDoctorUnavailable(doctor: string, date: string, slot: string, db: Db = admin()) {
  const { windows, error } = await loadUnavailability(date, db);
  return { unavailable: windows.some((w) => w.doctor === doctor && windowBlocksSlot(w, slot)), error };
}

/** Error text when a doctor's date cannot be changed, or null. Past dates and Sundays are refused. */
export function validateAvailabilityDate(date: string, now = Date.now()): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "`date` must be YYYY-MM-DD.";
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return "`date` is not a real date.";
  const today = new Date(now + 5.5 * 60 * 60_000).toISOString().slice(0, 10);
  if (date < today) return "`date` is in the past.";
  if (isClosed(date)) return "The clinic is closed on Sundays.";
  return null;
}

/** Pending or confirmed appointments of this doctor that fall inside the given windows. Nothing is changed. */
export async function findAffectedAppointments(
  doctor: string,
  date: string,
  windows: Pick<Window, "all_day" | "start_time" | "end_time">[],
  db: Db = admin(),
) {
  const { data, error } = await db
    .from("appointments")
    .select("name, appointment_time")
    .eq("doctor", doctor)
    .eq("appointment_date", date)
    .in("status", ["pending", "confirmed"])
    .is("archived_at", null);
  const affected = (data ?? [])
    .filter((a) => windows.some((w) => windowBlocksSlot(w, a.appointment_time)))
    .sort((a, b) => timeToMinutes(a.appointment_time) - timeToMinutes(b.appointment_time))
    .map((a) => ({ time: a.appointment_time, patient_name: a.name }));
  return { affected, error };
}

/** Day status that matches the windows left on a date. */
export function statusFromWindows(windows: { all_day: boolean }[]): "available" | "unavailable" | "partial" {
  if (windows.length === 0) return "available";
  return windows.some((w) => w.all_day) ? "unavailable" : "partial";
}

export async function logAvailabilityChange(
  db: Db,
  entry: {
    doctor_id: string;
    action: string;
    date?: string | null;
    status?: string | null;
    start_time?: string | null;
    end_time?: string | null;
    changed_by: string;
    via: "whatsapp" | "admin";
  },
) {
  const { error } = await db.from("doctor_availability_log").insert({
    doctor_id: entry.doctor_id,
    action: entry.action,
    date: entry.date ?? null,
    status: entry.status ?? null,
    start_time: entry.start_time ?? null,
    end_time: entry.end_time ?? null,
    changed_by: entry.changed_by,
    via: entry.via,
  });
  if (error) console.error("Doctor availability log failed:", error.message);
}

/** Who to record for a WhatsApp change: the phone n8n passes, else the doctor's own number, else "n8n". */
export function changedByFrom(phone: string | null | undefined, doctorNumber: string | null): string {
  return phone?.trim() || doctorNumber || "n8n";
}
