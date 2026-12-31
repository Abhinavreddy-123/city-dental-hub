import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Section, SectionHeader } from "@/components/ui/section";
import { Card, CardContent } from "@/components/ui/card";
import { DOCTORS } from "@/lib/site";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export const Route = createFileRoute("/about")({
  head: () => pageHead(
    "/about",
    "About | City Dental Clinic, Hanamkonda",
    "City Dental Clinic, Hanamkonda, Warangal. Dr. P. Manoranjan Reddy: MDS (Endodontics), BDS. Dr. Srujana Kota: BDS, FAGE (Manipal).",
  ),
  component: About,
});

function About() {
  const { t } = useLanguage();
  const a = t.about;
  return (
    <SiteLayout>
      <Section className="bg-soft-gradient !py-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-primary shadow-sm">{a.badge}</span>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">
            {a.title.pre}<span className="text-gradient">{a.title.accent}</span>{a.title.post}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">{a.intro}</p>
        </div>
      </Section>
      <Section className="bg-surface-tint">
        <SectionHeader eyebrow={a.teamEyebrow} title={a.teamTitle} />
        <div className="grid gap-8 md:grid-cols-2">
          {DOCTORS.map((base) => {
            const d = t.doctors[base.slug] ?? base;
            return (
              <Card key={base.slug} className="border-border/60">
                <CardContent className="p-8">
                  <h3 className="text-xl font-bold">{d.name}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{d.qualifications}</p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {d.memberships.map((m) => (
                      <span key={m} className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">{m}</span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </Section>
    </SiteLayout>
  );
}
