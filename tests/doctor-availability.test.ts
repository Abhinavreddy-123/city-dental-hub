import { expect, test } from "bun:test";
import { createBooking, toPublicBookingResult } from "../src/lib/booking.server";
import {
  blockedSlots, clockToMinutes, DOCTOR_UNAVAILABLE_MESSAGE, findAffectedUpcoming, moveToOtherDoctor, otherDoctorStatus,
  statusFromWindows, validateAvailabilityDate, windowBlocksSlot,
} from "../src/lib/doctor-availability.server";
import { DOCTORS } from "../src/lib/site";

// Isolated fake database: nothing here touches the clinic's data.
type Row = Record<string, unknown>;
function fakeDb(tables: Record<string, Row[]>) {
  class Query {
    private filters: ((r: Row) => boolean)[] = [];
    private payload: Row | null = null;
    private patch: Row | null = null;
    private head = false;
    constructor(private table: string) {}
    private rows() { return (tables[this.table] ??= []); }
    select(_c: string, o?: { head?: boolean }) { if (o?.head) this.head = true; return this; }
    eq(c: string, v: unknown) { this.filters.push((r) => r[c] === v); return this; }
    is(c: string, v: null) { this.filters.push((r) => (r[c] ?? null) === v); return this; }
    neq(c: string, v: unknown) { this.filters.push((r) => r[c] !== v); return this; }
    in(c: string, v: unknown[]) { this.filters.push((r) => v.includes(r[c])); return this; }
    gte(c: string, v: string) { this.filters.push((r) => String(r[c]) >= v); return this; }
    order() { return this; }
    limit() { return this; }
    insert(p: Row) { this.payload = p; return this; }
    update(p: Row) { this.patch = p; return this; }
    private match() { return this.rows().filter((r) => this.filters.every((f) => f(r))); }
    then(resolve: (v: unknown) => unknown) {
      const data = this.match();
      if (this.patch) for (const row of data) Object.assign(row, this.patch);
      return Promise.resolve(this.head ? { count: data.length, error: null } : { data, error: null }).then(resolve);
    }
    async maybeSingle() { return { data: this.match()[0] ?? null, error: null }; }
    async single() { const row = { id: `id-${this.rows().length + 1}`, ...this.payload }; this.rows().push(row); return { data: row, error: null }; }
  }
  return { from: (t: string) => new Query(t) } as never;
}

const NOW = Date.parse("2026-12-14T06:00:00Z"); // Monday 11:30 AM IST
const [reddy, kota] = [DOCTORS[0]!.name, DOCTORS[1]!.name];
const DATE = "2026-12-15";
let n = 0;
const input = (over: Row = {}) => ({
  name: "Test Patient", phone: `91111${String(10000 + n++)}`, service: "Consultation", doctor: reddy,
  appointment_date: DATE, appointment_time: "12:00 PM", notes: null, ...over,
});
const off = (doctor: string, over: Row = {}): Row => ({ date: DATE, all_day: true, start_time: null, end_time: null, internal_note: "private reason", doctors: { name: doctor }, ...over });

test("a window blocks every 30-minute slot it overlaps at all", () => {
  const w = { all_day: false, start_time: "12:15:00", end_time: "12:45:00" };
  expect(windowBlocksSlot(w, "12:00 PM")).toBe(true);
  expect(windowBlocksSlot(w, "12:30 PM")).toBe(true);
  expect(windowBlocksSlot(w, "11:30 AM")).toBe(false);
  expect(windowBlocksSlot(w, "01:00 PM")).toBe(false);
  // A window ending exactly when a slot starts does not block it.
  const hour = { all_day: false, start_time: "12:00", end_time: "13:00" };
  expect(windowBlocksSlot(hour, "12:30 PM")).toBe(true);
  expect(windowBlocksSlot(hour, "01:00 PM")).toBe(false);
  expect(windowBlocksSlot({ all_day: true, start_time: null, end_time: null }, "08:30 PM")).toBe(true);
  expect([...blockedSlots([{ doctor: reddy, ...w }], reddy)]).toEqual(["12:00 PM", "12:30 PM"]);
  expect(blockedSlots([{ doctor: reddy, ...w }], kota).size).toBe(0);
});

test("times, dates and day status are read correctly", () => {
  expect(clockToMinutes("12:15")).toBe(735);
  expect(clockToMinutes("5:30 pm")).toBe(1050);
  expect(clockToMinutes("12:00 AM")).toBe(0);
  expect(clockToMinutes("25:00")).toBeNull();
  expect(clockToMinutes("soon")).toBeNull();
  expect(validateAvailabilityDate("2026-12-13", NOW)).toContain("past");
  expect(validateAvailabilityDate("2026-12-20", NOW)).toContain("Sundays");
  expect(validateAvailabilityDate("2026-02-31", NOW)).toContain("real date");
  expect(validateAvailabilityDate("2026-12-14", NOW)).toBeNull(); // today is allowed
  expect(statusFromWindows([])).toBe("available");
  expect(statusFromWindows([{ all_day: false }])).toBe("partial");
  expect(statusFromWindows([{ all_day: false }, { all_day: true }])).toBe("unavailable");
});

test("website booking with a doctor who is out is refused with only the fixed message", async () => {
  const tables = { appointments: [] as Row[], doctor_unavailability: [off(reddy)] };
  const result = await createBooking(input(), { source: "website", now: NOW, db: fakeDb(tables) });
  const shown = toPublicBookingResult(result);
  expect(shown).toEqual({ ok: false, reason: "doctor_unavailable", message: DOCTOR_UNAVAILABLE_MESSAGE });
  expect(JSON.stringify(shown)).not.toContain("private reason");
  expect(tables.appointments).toHaveLength(0);
});

test("Any Available goes to the doctor who is in, and is refused only when both are out", async () => {
  const oneOut = { appointments: [] as Row[], doctor_unavailability: [off(kota)] };
  const booked = await createBooking(input({ doctor: "Any Available" }), { source: "website", now: NOW, db: fakeDb(oneOut) });
  expect(booked).toMatchObject({ ok: true, doctor: reddy });
  const bothOut = { appointments: [] as Row[], doctor_unavailability: [off(kota), off(reddy)] };
  const refused = await createBooking(input({ doctor: "Any Available" }), { source: "website", now: NOW, db: fakeDb(bothOut) });
  expect(refused).toMatchObject({ ok: false, reason: "doctor_unavailable" });
  expect(bothOut.appointments).toHaveLength(0);
});

test("time off on another date or outside the slot does not block", async () => {
  const tables = { appointments: [] as Row[], doctor_unavailability: [off(reddy, { date: "2026-12-16" }), off(reddy, { all_day: false, start_time: "17:30:00", end_time: "18:00:00" })] };
  const result = await createBooking(input(), { source: "website", now: NOW, db: fakeDb(tables) });
  expect(result.ok).toBe(true);
});

test("staff are warned first and can book anyway; the booking keeps source admin", async () => {
  const tables = { appointments: [] as Row[], doctor_unavailability: [off(reddy)] };
  const warned = await createBooking(input(), { source: "admin", now: NOW, db: fakeDb(tables) });
  expect(warned).toMatchObject({ ok: false, reason: "doctor_unavailable" });
  expect(tables.appointments).toHaveLength(0);
  const forced = await createBooking(input(), { source: "admin", allowUnavailable: true, now: NOW, db: fakeDb(tables) });
  expect(forced).toMatchObject({ ok: true, doctor: reddy });
  expect(tables.appointments[0]).toMatchObject({ source: "admin", change_source: "staff", status: "pending" });
  // The website can never use the override.
  const web = await createBooking({ ...input(), allowUnavailable: true } as never, { source: "website", now: NOW, db: fakeDb(tables) });
  expect(web).toMatchObject({ ok: false, reason: "doctor_unavailable" });
});

// ---- Needs attention (computed, never stored) ----
const appt = (id: string, over: Row = {}): Row => ({
  id, name: `Patient ${id}`, phone: "9000000001", phone_e164: "+919000000001", doctor: reddy,
  appointment_date: DATE, appointment_time: "12:00 PM", status: "confirmed", archived_at: null, ...over,
});
const partial = (doctor: string) => off(doctor, { all_day: false, start_time: "12:15:00", end_time: "12:45:00" });
const ids = async (tables: Record<string, Row[]>, date?: string) =>
  (await findAffectedUpcoming({ now: NOW, db: fakeDb(tables), ...(date ? { date } : {}) })).appointments.map((a) => a.id);

test("affected = upcoming, active appointment whose slot overlaps a window of ITS doctor, sorted by time", async () => {
  const tables = {
    doctor_unavailability: [partial(reddy)],
    appointments: [
      appt("late", { appointment_time: "12:30 PM" }),
      appt("early"),
      appt("outside", { appointment_time: "01:00 PM" }),
      appt("other-doctor", { doctor: kota }),
      appt("other-day", { appointment_date: "2026-12-16" }),
      appt("cancelled", { status: "cancelled" }),
      appt("completed", { status: "completed" }),
      appt("no-show", { status: "no_show" }),
      appt("archived", { archived_at: "2026-12-01T00:00:00Z" }),
    ],
  };
  expect(await ids(tables)).toEqual(["early", "late"]);
  expect(await ids(tables, DATE)).toEqual(["early", "late"]);
  expect(await ids(tables, "2026-12-16")).toEqual([]);
});

test("it clears by itself when the window goes, or the appointment is cancelled, archived or rescheduled", async () => {
  const tables = { doctor_unavailability: [partial(reddy)], appointments: [appt("a")] };
  expect(await ids(tables)).toEqual(["a"]);
  for (const change of [{ status: "cancelled" }, { archived_at: "2026-12-14T00:00:00Z" }, { appointment_time: "06:00 PM" }]) {
    const changed = { ...tables, appointments: [appt("a", change)] };
    expect(await ids(changed)).toEqual([]);
  }
  expect(await ids({ ...tables, doctor_unavailability: [] })).toEqual([]);
});

test("an appointment that has already started today is not upcoming", async () => {
  const today = "2026-12-14"; // NOW is 11:30 AM IST
  const tables = {
    doctor_unavailability: [off(reddy, { date: today })],
    appointments: [appt("started", { appointment_date: today, appointment_time: "11:00 AM" }), appt("later", { appointment_date: today, appointment_time: "06:00 PM" })],
  };
  expect(await ids(tables, today)).toEqual(["later"]);
});

test("the other doctor is free only when in and unbooked at that time", async () => {
  const windows = [{ doctor: reddy, date: DATE, all_day: true, start_time: null, end_time: null }];
  const slot = { doctor: reddy, appointment_date: DATE, appointment_time: "12:00 PM" };
  expect(await otherDoctorStatus(slot, windows, fakeDb({ appointments: [] }))).toMatchObject({ other: kota, free: true });
  const booked = { appointments: [appt("k", { doctor: kota })] };
  expect(await otherDoctorStatus(slot, windows, fakeDb(booked))).toMatchObject({ other: kota, free: false });
  const bothOut = [...windows, { ...windows[0]!, doctor: kota }];
  expect(await otherDoctorStatus(slot, bothOut, fakeDb({ appointments: [] }))).toMatchObject({ other: kota, free: false });
});

test("Move to other doctor: keeps date and time, marks the change as staff, and is refused unless the other doctor is free", async () => {
  const tables = { doctor_unavailability: [partial(reddy)], appointments: [appt("a")] };
  expect(await moveToOtherDoctor("a", { db: fakeDb(tables), now: NOW })).toEqual({ ok: true, doctor: kota });
  expect(tables.appointments[0]).toMatchObject({ doctor: kota, change_source: "staff", appointment_date: DATE, appointment_time: "12:00 PM", status: "confirmed" });
  // Now with Dr. Kota it is no longer affected, so a second move is refused.
  expect(await moveToOtherDoctor("a", { db: fakeDb(tables), now: NOW })).toMatchObject({ ok: false });

  const busy = { doctor_unavailability: [partial(reddy)], appointments: [appt("a"), appt("k", { doctor: kota })] };
  expect(await moveToOtherDoctor("a", { db: fakeDb(busy), now: NOW })).toMatchObject({ ok: false, message: `${kota} is not free at that time.` });
  expect(busy.appointments[0]).toMatchObject({ doctor: reddy });

  const bothOut = { doctor_unavailability: [partial(reddy), off(kota)], appointments: [appt("a")] };
  expect(await moveToOtherDoctor("a", { db: fakeDb(bothOut), now: NOW })).toMatchObject({ ok: false });
  const notAffected = { doctor_unavailability: [], appointments: [appt("a")] };
  expect(await moveToOtherDoctor("a", { db: fakeDb(notAffected), now: NOW })).toMatchObject({ ok: false });
  expect(notAffected.appointments[0]).toMatchObject({ doctor: reddy });
});

test("a doctor's time off can be set for today (a working day)", () => {
  expect(validateAvailabilityDate("2026-12-14", NOW)).toBeNull();
});
