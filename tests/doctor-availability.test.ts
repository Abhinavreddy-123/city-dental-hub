import { expect, test } from "bun:test";
import { createBooking, toPublicBookingResult } from "../src/lib/booking.server";
import {
  blockedSlots, clockToMinutes, DOCTOR_UNAVAILABLE_MESSAGE, statusFromWindows, validateAvailabilityDate, windowBlocksSlot,
} from "../src/lib/doctor-availability.server";
import { DOCTORS } from "../src/lib/site";

// Isolated fake database: nothing here touches the clinic's data.
type Row = Record<string, unknown>;
function fakeDb(tables: Record<string, Row[]>) {
  class Query {
    private filters: ((r: Row) => boolean)[] = [];
    private payload: Row | null = null;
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
    private match() { return this.rows().filter((r) => this.filters.every((f) => f(r))); }
    then(resolve: (v: unknown) => unknown) {
      const data = this.match();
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
