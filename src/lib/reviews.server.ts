/** Public review collection is retired; this never reads or writes clinic data. */
export function rejectPublicReviewSubmission(): Response {
  return new Response("Not found", { status: 404 });
}