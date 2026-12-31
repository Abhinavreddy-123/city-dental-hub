import { createFileRoute } from "@tanstack/react-router";
import { shareHead } from "@/lib/seo";
import { useState } from "react";
import { queryOptions, useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Section, SectionHeader } from "@/components/ui/section";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getApprovedReviews, submitReview } from "@/lib/submissions.functions";
import { format } from "date-fns";
import { fill, useLanguage } from "@/lib/i18n/LanguageProvider";

const reviewsQO = () =>
  queryOptions({ queryKey: ["approved-reviews"], queryFn: () => getApprovedReviews() });

export const Route = createFileRoute("/reviews")({
  head: () => ({
    meta: [
      { title: "Patient Reviews · City Dental Clinic Hanamkonda" },
      { name: "description", content: "Read what our patients say about City Dental Clinic Hanamkonda." },
      { property: "og:title", content: "Patient Reviews · City Dental Clinic" },
      { property: "og:description", content: "Patient reviews for City Dental Clinic Hanamkonda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...shareHead("/reviews").meta,
    ],
    links: shareHead("/reviews").links,
  }),
  loader: ({ context }) => {
    context.queryClient.ensureQueryData(reviewsQO());
  },
  component: Reviews,
});

function Reviews() {
  const { data: reviews } = useSuspenseQuery(reviewsQO());
  const submit = useServerFn(submitReview);
  const qc = useQueryClient();
  const { t } = useLanguage();
  const rv = t.reviews;
  const [form, setForm] = useState({ name: "", location: "", rating: 5, treatment: "", message: "" });

  const mut = useMutation({
    mutationFn: async () => submit({ data: { ...form, location: form.location || null, treatment: form.treatment || null } }),
    onSuccess: () => {
      toast.success(rv.thanks);
      setForm({ name: "", location: "", rating: 5, treatment: "", message: "" });
      qc.invalidateQueries({ queryKey: ["approved-reviews"] });
    },
    onError: (e: any) => toast.error(e?.message ?? t.common.somethingWrong),
  });

  return (
    <SiteLayout>
      <Section className="bg-soft-gradient !py-16">
        <div className="mx-auto max-w-3xl text-center">
          <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-primary shadow-sm">{rv.badge}</span>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">{rv.title.pre}<span className="text-gradient">{rv.title.accent}</span>{rv.title.post}</h1>
        </div>
      </Section>

      <Section>
        <div className={reviews.length <= 2 ? "mx-auto grid max-w-4xl gap-6 md:grid-cols-2" : "grid gap-6 md:grid-cols-2 lg:grid-cols-3"}>
          {reviews.map((r) => (
            <Card key={r.id} className="border-border/60"><CardContent className="p-6">
              <div className="flex gap-1 text-amber-500">
                {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
              </div>
              <p className="mt-3 text-sm">“{r.message}”</p>
              <div className="mt-4 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-foreground">{r.name}</p>
                  <p className="text-muted-foreground">{r.treatment ?? t.common.patient} · {r.location ?? t.common.hanamkonda}</p>
                </div>
                <span className="text-muted-foreground">{format(new Date(r.created_at as any), "MMM yyyy")}</span>
              </div>
            </CardContent></Card>
          ))}
        </div>
      </Section>

      <Section className="bg-surface-tint">
        <SectionHeader eyebrow={rv.formEyebrow} title={rv.formTitle} description={rv.formDesc} />
        <Card className="mx-auto max-w-2xl border-border/60">
          <CardContent className="p-8">
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
              <div><Label>{rv.name}</Label><Input required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><Label>{rv.location}</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
              <div><Label>{rv.rating}</Label>
                <div className="mt-2 flex gap-1">
                  {[1,2,3,4,5].map((n) => (
                    <button type="button" key={n} onClick={() => setForm({ ...form, rating: n })} aria-label={fill(rv.rateAria, { n: String(n) })}>
                      <Star className={"h-6 w-6 " + (n <= form.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} />
                    </button>
                  ))}
                </div>
              </div>
              <div><Label>{rv.treatment}</Label><Input value={form.treatment} onChange={(e) => setForm({ ...form, treatment: e.target.value })} /></div>
              <div className="sm:col-span-2"><Label>{rv.yourReview}</Label><Textarea required minLength={5} rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
              <div className="sm:col-span-2">
                <Button type="submit" variant="hero" size="lg" className="w-full" disabled={mut.isPending}>
                  {mut.isPending ? rv.submitting : rv.submit}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </Section>
    </SiteLayout>
  );
}