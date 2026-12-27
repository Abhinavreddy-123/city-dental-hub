import { expect, test } from "bun:test";
import { BLOCKED_MESSAGE, createBooking, createContact, toPublicBookingResult, validateBookingWhen } from "../src/lib/booking.server";
import { csvCell, toCsv } from "../src/lib/csv";
import { DOCTORS, TIME_SLOTS } from "../src/lib/site";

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
    insert(p: Row) { this.payload = p; if (this.table !== "appointments") this.rows().push(p); return this; }
    private match() { return this.rows().filter((r) => this.filters.every((f) => f(r))); }
    then(resolve: (v: unknown) => unknown) {
      const data = this.match();
      return Promise.resolve(this.head ? { count: data.length, error: null } : { data, error: null }).then(resolve);
    }
    async maybeSingle() { return { data: this.match()[0] ?? null, error: null }; }
    async single() {
      const row = { id: `id-${this.rows().length + 1}`, created_at: new Date(NOW).toISOString(), phone_e164: "+91" + String(this.payload!["phone"]).replace(/\D/g, "").slice(-10), ...this.payload };
      this.rows().push(row);
      return { data: row, error: null };
    }
  }
  return { from: (t: string) => new Query(t) } as never;
}

const NOW = Date.parse("2026-12-14T06:00:00Z"); // Monday 11:30 AM IST
const doctor = DOCTORS[0]!.name;
const time = TIME_SLOTS[5]!; // 01:30 PM
let n = 0;
const input = (over: Row = {}) => ({
  name: "Test Patient", phone: `90000${String(10000 + n++)}`, service: "Consultation", doctor,
  appointment_date: "2026-12-15", appointment_time: time, notes: null, ...over,
});
const upcoming = (phone: string): Row => ({
  id: "existing", name: "Someone Else", phone, phone_e164: `+91${phone}`, doctor: DOCTORS[1]!.name,
  appointment_date: "2099-12-16", appointment_time: TIME_SLOTS[0], status: "confirmed", created_at: "2026-12-01T00:00:00Z",
});

test("website booking is saved with server-set source, status and change_source", async () => {
  const tables = { appointments: [] as Row[] };
  const extra = { source: "admin", status: "confirmed", id: "attacker" };
  const result = await createBooking({ ...input(), ...extra } as never, { source: "website", now: NOW, db: fakeDb(tables) });
  expect(result.ok).toBe(true);
  expect(tables.appointments[0]).toMatchObject({ source: "website", status: "pending", change_source: "patient" });
  expect(tables.appointments[0]!["id"]).not.toBe("attacker");
});

test("admin booking is saved with source admin and change_source staff", async () => {
  const tables = { appointments: [] as Row[] };
  await createBooking(input(), { source: "admin", now: NOW, db: fakeDb(tables) });
  expect(tables.appointments[0]).toMatchObject({ source: "admin", change_source: "staff", status: "pending" });
});

test("rejects past times, Sundays, unknown slots, bad dates and bad phones", async () => {
  expect(validateBookingWhen("2026-12-14", "11:00 AM", NOW)).toContain("future"); // earlier today
  expect(validateBookingWhen("2026-12-13", time, NOW)).not.toBeNull(); // yesterday (and a Sunday)
  expect(validateBookingWhen("2026-12-20", time, NOW)).toContain("Sundays");
  expect(validateBookingWhen("2026-12-15", "03:00 PM", NOW)).toContain("time slots");
  expect(validateBookingWhen("2026-02-31", time, NOW)).toContain("valid date");
  expect(validateBookingWhen("2026-12-14", "05:30 PM", NOW)).toBeNull(); // later today
  const tables = { appointments: [] as Row[] };
  const bad = await createBooking(input({ phone: "12345" }), { source: "website", now: NOW, db: fakeDb(tables) });
  expect(bad).toMatchObject({ ok: false, reason: "invalid" });
  expect(tables.appointments).toHaveLength(0);
});

test("a taken slot is refused", async () => {
  const tables = { appointments: [{ ...upcoming("9111100000"), doctor, appointment_date: "2026-12-15", appointment_time: time }] };
  const result = await createBooking(input(), { source: "website", now: NOW, db: fakeDb(tables) });
  expect(result).toMatchObject({ ok: false, reason: "slot_taken" });
  expect(tables.appointments).toHaveLength(1);
});

test("website duplicate is blocked with only the generic message and no appointment details", async () => {
  const tables = { appointments: [upcoming("9222200000")] };
  const result = await createBooking(input({ phone: "9222200000" }), { source: "website", now: NOW, db: fakeDb(tables) });
  const shown = toPublicBookingResult(result);
  expect(shown).toEqual({ ok: false, reason: "blocked", message: BLOCKED_MESSAGE });
  expect(JSON.stringify(shown)).not.toContain("Someone Else");
  expect(tables.appointments).toHaveLength(1);
});

test("the per-phone daily cap returns the identical blocked response", async () => {
  const recent = Array.from({ length: 5 }, (_, i) => ({ ...upcoming("9333300000"), id: `c${i}`, status: "cancelled", created_at: new Date(NOW - 3600_000).toISOString() }));
  const result = await createBooking(input({ phone: "9333300000" }), { source: "website", now: NOW, db: fakeDb({ appointments: recent }) });
  expect(toPublicBookingResult(result)).toEqual({ ok: false, reason: "blocked", message: BLOCKED_MESSAGE });
});

test("admin duplicate needs the explicit Book anyway override", async () => {
  const tables = { appointments: [upcoming("9444400000")] };
  const refused = await createBooking(input({ phone: "9444400000" }), { source: "admin", now: NOW, db: fakeDb(tables) });
  expect(refused).toMatchObject({ ok: false, reason: "already_has_upcoming" });
  expect(tables.appointments).toHaveLength(1);
  const forced = await createBooking(input({ phone: "9444400000" }), { source: "admin", allowAdditional: true, now: NOW, db: fakeDb(tables) });
  expect(forced.ok).toBe(true);
  expect(tables.appointments).toHaveLength(2);
});

test("website booking is rate-limited to 5 attempts per hour per phone and 20 per IP", async () => {
  const db = fakeDb({ appointments: [] });
  const phone = "9555500000";
  const results = [];
  for (let i = 0; i < 6; i++) results.push(await createBooking(input({ phone, appointment_time: "bad" }), { source: "website", now: NOW, db }));
  expect(results.every((r) => !r.ok && r.reason === "invalid")).toBe(true); // invalid input never reaches the limiter
  const tries = [];
  for (let i = 0; i < 6; i++) tries.push(await createBooking(input({ phone, appointment_time: TIME_SLOTS[6 + i]! }), { source: "website", allowAdditional: true, now: NOW, db: fakeDb({ appointments: [] }) }));
  expect(tries.slice(0, 5).every((r) => r.ok)).toBe(true);
  expect(tries[5]).toMatchObject({ ok: false, reason: "rate_limited" });
  const byIp = [];
  for (let i = 0; i < 21; i++) byIp.push(await createBooking(input({ phone: `95666${String(10000 + i)}` }), { source: "website", ip: "203.0.113.9", allowAdditional: true, now: NOW, db: fakeDb({ appointments: [] }) }));
  expect(byIp.slice(0, 20).every((r) => r.ok)).toBe(true);
  expect(byIp[20]).toMatchObject({ ok: false, reason: "rate_limited" });
});

test("contact form: honeypot submissions are dropped, real ones saved unresolved", async () => {
  const tables = { contact_submissions: [] as Row[] };
  const base = { name: "Visitor", phone: "9666600000", subject: "Hello", message: "A question" };
  expect(await createContact({ ...base, website: "http://spam" }, { db: fakeDb(tables) })).toEqual({ ok: true, saved: false });
  expect(tables.contact_submissions).toHaveLength(0);
  expect(await createContact({ ...base, resolved: true } as never, { db: fakeDb(tables) })).toEqual({ ok: true, saved: true });
  expect(tables.contact_submissions[0]).toMatchObject({ resolved: false, name: "Visitor" });
});

test("CSV export neutralises formula-like cells", () => {
  for (const start of ["=", "+", "-", "@", "\t", "\r"]) expect(csvCell(`${start}cmd`)).toBe(`"'${start}cmd"`);
  expect(csvCell("Ravi")).toBe('"Ravi"');
  expect(toCsv([{ name: "Ravi", phone: "+91 91107 03836" }])).toBe('"name","phone"\n"Ravi","+91 91107 03836"');
  expect(toCsv([{ name: "+91 91107 03836", phone: "+1+1" }])).toBe('"name","phone"\n"\'+91 91107 03836","\'+1+1"');
  expect(toCsv([{ phone: "+SUM(A1)" }])).toBe('"phone"\n"\'+SUM(A1)"');
  expect(csvCell('say "hi"')).toBe('"say ""hi"""');
});

test("an archived appointment neither holds its slot nor counts as the phone's upcoming appointment", async () => {
  const phone = "9000077777";
  const archived = { ...upcoming(phone), doctor, appointment_date: "2026-12-15", appointment_time: time, archived_at: "2026-12-14T00:00:00Z" };
  const tables = { appointments: [archived] };
  const result = await createBooking(input({ phone }), { source: "website", now: NOW, db: fakeDb(tables) });
  expect(result.ok).toBe(true);
  // The same row, not archived, blocks both ways.
  const live = { appointments: [{ ...archived, archived_at: null }] };
  const blocked = await createBooking(input({ phone }), { source: "website", now: NOW, db: fakeDb(live) });
  expect(blocked.ok).toBe(false);
  const taken = await createBooking(input(), { source: "website", now: NOW, db: fakeDb(live) });
  expect(taken).toMatchObject({ ok: false, reason: "slot_taken" });
});
