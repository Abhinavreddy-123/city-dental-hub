import { afterAll, beforeAll, beforeEach, expect, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";

// The real migrations run in an in-memory database; the clinic database is never touched.
const db = new PGlite();
const id = "00000000-0000-4000-8000-000000000002";
const KOTA = "Dr. Srujana Kota";
const REDDY = "Dr. P. Manoranjan Reddy";

beforeAll(async () => {
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT NULL::uuid';
    CREATE TABLE public.appointments (
      id uuid PRIMARY KEY, name text, phone text, phone_e164 text, doctor text,
      status text, appointment_date date, appointment_time text, created_at timestamptz,
      change_source text, followup_sent_at timestamptz, followup_attempts int NOT NULL DEFAULT 0,
      followup_claimed_at timestamptz
    );
    CREATE FUNCTION public.normalize_phone_e164(_phone text) RETURNS text
    LANGUAGE sql IMMUTABLE AS 'SELECT _phone';
  `);
  for (const migration of [
    "0002_add_one_hour_appointment_reminders.sql",
    "0003_record_one_hour_reminder_result.sql",
    "0004_skip_reminders_without_phone.sql",
    "0007_add_appointment_status_log.sql",
    "0011_archive_appointments.sql",
    "0012_add_doctor_availability.sql",
    "0013_needs_attention_reminders_and_doctor_log.sql",
  ]) {
    await db.exec(await readFile(new URL(`../drizzle/migrations/${migration}`, import.meta.url), "utf8"));
  }
}, 60_000);
beforeEach(async () => {
  await db.exec("TRUNCATE public.appointments CASCADE; TRUNCATE public.doctor_unavailability;");
  await db.query(`
    INSERT INTO public.appointments (id, name, phone, phone_e164, doctor, status, appointment_date, appointment_time, created_at, change_source)
    SELECT $1, 'Isolated reminder test', '+919000000001', '+919000000001', $2, 'confirmed',
      ((now() + interval '60 minutes') AT TIME ZONE 'Asia/Kolkata')::date,
      to_char((now() + interval '60 minutes') AT TIME ZONE 'Asia/Kolkata', 'HH12:MI AM'),
      now() - interval '2 hours', 'staff'
  `, [id, KOTA]);
});
afterAll(async () => { await db.close(); });

const claim = async () => (await db.query<{ id: string }>("SELECT * FROM public.claim_due_1h_reminders()")).rows;
const timeOff = (doctor: string) => db.query(`
  INSERT INTO public.doctor_unavailability (doctor_id, date, all_day)
  SELECT d.id, a.appointment_date, true FROM public.doctors d, public.appointments a WHERE d.name = $1`, [doctor]);

test("the one-hour reminder skips an affected appointment without claiming it, and returns once the window is cleared", async () => {
  await timeOff(KOTA);
  expect(await claim()).toEqual([]);
  expect((await db.query("SELECT reminder_1h_claimed_at FROM public.appointments")).rows).toEqual([{ reminder_1h_claimed_at: null }]);
  await db.exec("TRUNCATE public.doctor_unavailability");
  expect(await claim()).toEqual([expect.objectContaining({ id })]);
});

test("time off of the other doctor does not stop the reminder", async () => {
  await timeOff(REDDY);
  expect(await claim()).toEqual([expect.objectContaining({ id })]);
});

test("the database uses the same overlap rule: 12:15-12:45 blocks the 12:00 and 12:30 slots only", async () => {
  await db.query(`
    INSERT INTO public.doctor_unavailability (doctor_id, date, start_time, end_time)
    SELECT id, date '2099-01-06', time '12:15', time '12:45' FROM public.doctors WHERE name = $1`, [KOTA]);
  const out = async (doctor: string, time: string, date = "2099-01-06") =>
    (await db.query<{ out: boolean }>("SELECT public.appointment_doctor_is_out($1, $2::date, $3) AS out", [doctor, date, time])).rows[0]?.out;
  expect(await out(KOTA, "12:00 PM")).toBe(true);
  expect(await out(KOTA, "12:30 PM")).toBe(true);
  expect(await out(KOTA, "11:30 AM")).toBe(false);
  expect(await out(KOTA, "01:00 PM")).toBe(false);
  expect(await out(REDDY, "12:00 PM")).toBe(false);
  expect(await out(KOTA, "12:00 PM", "2099-01-07")).toBe(false);
});

test("moving an appointment to the other doctor is written to the status log by the database", async () => {
  await db.query("UPDATE public.appointments SET doctor = $1, change_source = 'staff' WHERE id = $2", [REDDY, id]);
  const log = (await db.query("SELECT old_status, new_status, old_doctor, new_doctor, via FROM public.appointment_status_log")).rows;
  expect(log).toEqual([{ old_status: "confirmed", new_status: "confirmed", old_doctor: KOTA, new_doctor: REDDY, via: "admin" }]);
  // A plain status change still logs, without doctor fields.
  await db.query("UPDATE public.appointments SET status = 'cancelled' WHERE id = $1", [id]);
  const last = (await db.query("SELECT new_status, old_doctor, new_doctor FROM public.appointment_status_log ORDER BY changed_at DESC, new_status LIMIT 1")).rows;
  expect(last).toEqual([{ new_status: "cancelled", old_doctor: null, new_doctor: null }]);
});
