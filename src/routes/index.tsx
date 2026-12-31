import { createFileRoute, Link } from "@tanstack/react-router";
import { dentistSchema, pageHead } from "@/lib/seo";
import { Phone, ArrowRight } from "lucide-react";
import heroImg from "@/assets/hero.jpg";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { WhatsAppIcon } from "@/components/layout/WhatsAppButton";
import { Section, SectionHeader } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { SITE, SERVICES, DOCTORS } from "@/lib/site";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export const Route = createFileRoute("/")({
  head: () => ({
    ...pageHead(
      "/",
      "City Dental Clinic, Hanamkonda | Dental Services",
      "City Dental Clinic, Hanamkonda, Warangal. Dental services: general dentistry, root canal treatment, implants, orthodontics, pediatric and cosmetic dentistry.",
    ),
    scripts: [{ type: "application/ld+json", children: JSON.stringify(dentistSchema()) }],
  }),
  component: Index,
});

function Index() {
  const { t } = useLanguage();
  const h = t.home;

  return (
    <SiteLayout>
      {/* HERO */}
      <section className="border-b border-border/70 bg-surface-tint">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">{h.eyebrow}</p>
            <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
              {h.titleLine1}
              <br />
              <span className="text-primary">{h.titleLine2}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              {h.intro}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="hero" size="xl" data-floating-hide>
                <Link to="/book">{t.common.book} <ArrowRight className="h-4 w-4" /></Link>
              </Button>
              <Button asChild variant="outline" size="xl">
                <a href={`tel:${SITE.callNow}`}><Phone className="h-4 w-4" /> {SITE.callNowDisplay}</a>
              </Button>
              <Button asChild variant="outline" size="xl" className="border-whatsapp/40 text-whatsapp-strong hover:bg-whatsapp/10">
                <a href={SITE.whatsappLink} target="_blank" rel="noopener noreferrer" aria-label={t.common.bookWhatsApp}>
                  <WhatsAppIcon className="h-4 w-4 text-whatsapp-strong" /> {t.common.bookWhatsApp}
                </a>
              </Button>
            </div>
            <p className="mt-9 border-t border-border pt-5 text-sm text-muted-foreground">{h.hoursLine}</p>
          </div>
          <div className="mx-auto w-full max-w-lg">
            <div className="relative">
              <div className="absolute -bottom-4 -right-4 h-full w-full rounded-[10rem_10rem_2rem_2rem] border border-primary/30" aria-hidden="true" />
              <img
                src={heroImg}
                alt={h.heroAlt}
                width={1024}
                height={1024}
                className="relative aspect-[4/5] w-full rounded-[10rem_10rem_2rem_2rem] object-cover shadow-[var(--shadow-lg)]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* DOCTORS */}
      <Section className="bg-surface-tint">
        <SectionHeader align="left" eyebrow={h.doctorsEyebrow} title={h.doctorsTitle} description={h.doctorsDesc} />
        <div className="grid gap-10 md:grid-cols-2">
          {DOCTORS.map((base) => {
            const doc = t.doctors[base.slug] ?? base;
            return (
            <article key={base.slug} className="border-t-2 border-primary/40 pt-6">
              <div className="flex items-center gap-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-secondary font-display text-lg font-semibold text-secondary-foreground">
                  {base.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                </div>
                <div>
                  <h3 className="font-display text-2xl font-semibold">{doc.name}</h3>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">{doc.qualifications}</p>
                </div>
              </div>
            </article>
            );
          })}
        </div>
      </Section>

      {/* SERVICES PREVIEW */}
      <Section>
        <SectionHeader align="left" eyebrow={h.servicesEyebrow} title={h.servicesTitle} description={h.servicesDesc} />
        <div className="grid gap-x-12 md:grid-cols-2">
          {SERVICES.slice(0, 8).map((base) => {
            const s = t.servicesData[base.slug] ?? base;
            return (
            <article key={base.slug} className="border-t border-border py-5">
              <h3 className="font-display text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.summary}</p>
            </article>
            );
          })}
        </div>
        <div className="mt-8">
          <Button asChild variant="outline" size="lg">
            <Link to="/services">{h.viewAllServices} <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>
      </Section>

      {/* CTA */}
      <Section>
        <div className="rounded-[2rem] bg-foreground px-6 py-12 text-background sm:p-14">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-background/70">{h.ctaEyebrow}</p>
          <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">{h.ctaTitle}</h2>
          <p className="mt-4 max-w-xl leading-relaxed text-background/80">{h.ctaDesc}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="hero" size="xl" data-floating-hide>
              <Link to="/book">{t.common.book}</Link>
            </Button>
            <Button asChild variant="outline" size="xl" className="border-background/40 bg-transparent text-background hover:bg-background/10 hover:text-background">
              <a href={`tel:${SITE.callNow}`}><Phone className="h-4 w-4" /> {SITE.callNowDisplay}</a>
            </Button>
            <Button asChild variant="outline" size="xl" className="border-background/40 bg-transparent text-background hover:bg-background/10 hover:text-background">
              <a href={SITE.whatsappLink} target="_blank" rel="noopener noreferrer" aria-label={t.common.bookWhatsApp}>
                <WhatsAppIcon className="h-4 w-4 text-whatsapp" /> {t.common.bookWhatsApp}
              </a>
            </Button>
          </div>
        </div>
      </Section>
    </SiteLayout>
  );
}
