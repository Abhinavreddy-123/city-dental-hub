import { createFileRoute, redirect } from "@tanstack/react-router";

// Preserve old links without exposing testimonials or a submission form.
export const Route = createFileRoute("/reviews")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 301 });
  },
});
