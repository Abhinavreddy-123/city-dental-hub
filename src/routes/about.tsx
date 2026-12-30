import { createFileRoute } from "@tanstack/react-router";
import { Heart, Award, Users, Clock, CheckCircle2 } from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Section, SectionHeader } from "@/components/ui/section";
import { Card, CardContent } from "@/components/ui/card";
import { DOCTORS } from "@/lib/site";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About City Dental Clinic — Since 2000 · Hanamkonda" },
      { name: "description", content: "Our story, our values, and the specialist team behind 26+ years of trusted dental care in Hanamkonda, Warangal." },
      { property: "og:title", content: "About City Dental Clinic" },
      { property: "og:description", content: "Since 2000 · Family-friendly dentistry in Hanamkonda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

const VALUE_ICONS = [Heart, Award, Users, Clock];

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
          <p className="mt-4 text-lg text-muted-foreground">
            {a.intro}
          </p>
        </div>
      </Section>

      <Section>
        <SectionHeader eyebrow={a.valuesEyebrow} title={a.valuesTitle} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {a.values.map(({ title, desc }, i) => {
            const Icon = VALUE_ICONS[i] ?? Heart;
            return (
            <Card key={title} className="border-border/60">
              <CardContent className="p-6">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-hero-gradient text-white shadow-md">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
              </CardContent>
            </Card>
            );
          })}
        </div>
      </Section>

      <Section className="bg-surface-tint">
        <SectionHeader eyebrow={a.teamEyebrow} title={a.teamTitle} description={a.teamDesc} />
        <div className="grid gap-8 md:grid-cols-2">
          {DOCTORS.map((base) => {
            const d = t.doctors[base.slug] ?? base;
            return (
            <Card key={base.slug} className="border-border/60">
              <CardContent className="p-8">
                <div className="flex items-center gap-4">
                  <div className="grid h-16 w-16 place-items-center rounded-2xl bg-hero-gradient text-2xl font-bold text-white shadow-md">
                    {base.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">{d.name}</h3>
                    <p className="text-xs font-medium text-muted-foreground">{d.qualifications}</p>
                  </div>
                </div>
                <p className="mt-4 text-sm text-muted-foreground">{d.bio}</p>
                <div className="mt-6">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-primary">{a.specialisations}</h4>
                  <ul className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                    {d.specializations.map((s) => (
                      <li key={s} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-strong" /> {s}
                      </li>
                    ))}
                  </ul>
                </div>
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

      <Section>
        <div className="mx-auto max-w-3xl rounded-3xl border border-border/60 bg-soft-gradient p-10 text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">{a.missionTitle}</h2>
          <p className="mt-4 text-muted-foreground">
            {a.mission}
          </p>
        </div>
      </Section>
    </SiteLayout>
  );
}