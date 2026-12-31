import { afterAll, beforeAll, beforeEach, expect, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";

// Execute the actual migration against fake data, never live clinic reviews.
const db = new PGlite();
beforeAll(async () => {
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated;
    CREATE TABLE public.reviews (id integer PRIMARY KEY, name text, message text, rating integer, approved boolean);
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO anon, authenticated;
    CREATE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql STABLE AS
      $$ SELECT current_setting('test.is_admin', true) = 'yes' $$;
    ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Admins can delete reviews" ON public.reviews FOR DELETE TO authenticated USING (is_admin());
    CREATE POLICY "Admins can update reviews" ON public.reviews FOR UPDATE TO authenticated USING (is_admin());
    CREATE POLICY "Admins can view all reviews" ON public.reviews FOR SELECT TO authenticated USING (is_admin());
    CREATE POLICY "Anyone can submit reviews" ON public.reviews FOR INSERT TO anon, authenticated
      WITH CHECK (length(name) > 0 AND length(message) > 0 AND rating >= 1 AND rating <= 5 AND approved = false);
    CREATE POLICY "Anyone can view approved reviews" ON public.reviews FOR SELECT TO anon, authenticated USING (approved = true);
  `);
  await db.exec(await readFile(new URL("../drizzle/migrations/0014_close_public_review_inserts.sql", import.meta.url), "utf8"));
}, 60_000);
beforeEach(async () => {
  await db.exec(`RESET ROLE; SET test.is_admin = 'no'; TRUNCATE public.reviews;
    INSERT INTO public.reviews VALUES (1, 'Fake approved', 'Test', 5, true), (2, 'Fake pending', 'Test', 3, false);`);
});
afterAll(async () => { await db.close(); });

for (const role of ["anon", "authenticated"]) {
  test(`${role} cannot insert reviews`, async () => {
    await db.exec(`SET ROLE ${role}`);
    await expect(db.exec("INSERT INTO public.reviews VALUES (3, 'Fake new', 'Test', 5, false)")).rejects.toThrow("row-level security");
  });
  test(`${role} cannot update reviews`, async () => {
    await db.exec(`SET ROLE ${role}`);
    expect((await db.query("UPDATE public.reviews SET message = 'Changed' WHERE id = 1 RETURNING id")).rows).toEqual([]);
    await db.exec("RESET ROLE");
    expect((await db.query("SELECT message FROM public.reviews WHERE id = 1")).rows).toEqual([{ message: "Test" }]);
  });
  test(`${role} cannot delete reviews`, async () => {
    await db.exec(`SET ROLE ${role}`);
    expect((await db.query("DELETE FROM public.reviews WHERE id = 1 RETURNING id")).rows).toEqual([]);
    await db.exec("RESET ROLE");
    expect((await db.query("SELECT count(*)::integer AS count FROM public.reviews")).rows).toEqual([{ count: 2 }]);
  });
}

test("admins can read pending reviews, approve them, and delete fake reviews", async () => {
  await db.exec("SET test.is_admin = 'yes'; SET ROLE authenticated");
  expect((await db.query("SELECT id FROM public.reviews ORDER BY id")).rows).toEqual([{ id: 1 }, { id: 2 }]);
  expect((await db.query("UPDATE public.reviews SET approved = true WHERE id = 2 RETURNING approved")).rows).toEqual([{ approved: true }]);
  expect((await db.query("DELETE FROM public.reviews WHERE id = 2 RETURNING id")).rows).toEqual([{ id: 2 }]);
});

test("approved-review direct reads remain unchanged", async () => {
  await db.exec("SET ROLE anon");
  expect((await db.query("SELECT id FROM public.reviews ORDER BY id")).rows).toEqual([{ id: 1 }]);
});