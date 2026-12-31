import { expect, test } from "bun:test";
import { rejectPublicReviewSubmission, rejectPublicReviewRead } from "../src/lib/reviews.server";

test("retired public review submission returns 404 rather than accepting a review", async () => {
  const response = rejectPublicReviewSubmission();
  expect(response.status).toBe(404);
  expect(response.ok).toBe(false);
  expect(await response.text()).toBe("Not found");
});

test("retired approved-review read returns 404 rather than stored reviews", async () => {
  const response = rejectPublicReviewRead();
  expect(response.status).toBe(404);
  expect(response.ok).toBe(false);
  expect(await response.text()).toBe("Not found");
});