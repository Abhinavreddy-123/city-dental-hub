import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ShieldCheck, Award, HeartHandshake, Users, Star, Phone, ArrowRight } from "lucide-react";
import heroImg from "@/assets/hero.jpg";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { WhatsAppIcon } from "@/components/layout/WhatsAppButton";
import { Section, SectionHeader } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SITE, SERVICES, DOCTORS } from "@/lib/site";
import { getApprovedReviews } from "@/lib/submissions.functions";

const reviewsQO = () =>
  queryOptions({ queryKey: ["approved-reviews"], queryFn: () => getApprovedReviews() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "City Dental Clinic · Hanamkonda" },
      { name: "description", content: "Trusted family dental care in Hanamkonda since 2000. Book a visit with City Dental Clinic for gentle, comprehensive treatment." },
      { property: "og:title", content: "City Dental Clinic · Hanamkonda" },
      { property: "og:description", content: "Family dental care in Hanamkonda since 2000. Book your visit online." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => {
    context.queryClient.ensureQueryData(reviewsQO());
  },
  component: Index,
});

const HIGHLIGHTS = [
  { icon: ShieldCheck, title: "Safe & Sterile", desc: "Hospital-grade sterilisation on every instrument." },
  { icon: Award, title: "Expert Doctors", desc: "26+ years of specialist experience." },
  { icon: HeartHandshake, title: "Family Friendly", desc: "Warm, gentle care for every age." },
  { icon: Users, title: "Patient First", desc: "Transparent plans, honest advice, always." },
];

function Index() {
  const { data: reviews } = useSuspenseQuery(reviewsQO());
  const featured = reviews.slice(0, 3);

  return (
    <SiteLayout>
      {/* HERO */}
      <section className="border-b border-border/70 bg-surface-tint">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">Hanamkonda · Family dental care since 2000</p>
            <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
              Healthy Smiles,
              <br />
              <span className="text-primary">Happy Lives.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              City Dental Clinic in Hanamkonda has been caring for patients since 2000, with root canal treatment, pediatric dental care and cosmetic dentistry, all under one roof.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="hero" size="xl" data-floating-hide>
                <Link to="/book">Book Appointment <ArrowRight className="h-4 w-4" /></Link>
              </Button>
              <Button asChild variant="outline" size="xl">
                <a href={`tel:${SITE.callNow}`}><Phone className="h-4 w-4" /> {SITE.callNowDisplay}</a>
              </Button>
              <Button asChild variant="outline" size="xl" className="border-whatsapp/40 text-whatsapp-strong hover:bg-whatsapp/10">
                <a href={SITE.whatsappLink} target="_blank" rel="noopener noreferrer" aria-label="Book on WhatsApp">
                  <WhatsAppIcon className="h-4 w-4 text-whatsapp-strong" /> Book on WhatsApp
                </a>
              </Button>
            </div>
            <dl className="mt-9 flex items-center gap-4 border-t border-border pt-5">
              <dt className="font-display text-4xl font-semibold text-primary">26+</dt>
              <dd className="text-sm text-muted-foreground">
                years of experience
                <span className="mt-1 block text-xs">Mon–Sat 11AM–2PM, 5:30PM–9PM · Sunday closed</span>
              </dd>
            </dl>
          </div>
          <div className="mx-auto w-full max-w-lg">
            <div className="relative">
              <div className="absolute -bottom-4 -right-4 h-full w-full rounded-[10rem_10rem_2rem_2rem] border border-primary/30" aria-hidden="true" />
              <img
                src={heroImg}
                alt="Friendly dentist with patient at City Dental Clinic Hanamkonda"
                width={1024}
                height={1024}
                className="relative aspect-[4/5] w-full rounded-[10rem_10rem_2rem_2rem] object-cover shadow-[var(--shadow-lg)]"
              />
            </div>
            <p className="mt-7 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" /> 100% sterile · Autoclaved every visit
            </p>
          </div>
        </div>
      </section>

      {/* HIGHLIGHTS */}
      <Section className="!py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="border-l-2 border-secondary pl-5">
              <Icon className="h-5 w-5 text-primary" />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* DOCTORS */}
      <Section className="bg-surface-tint">
        <SectionHeader align="left" eyebrow="Meet Our Doctors" title="Specialists you can trust" description="Both our doctors are members of the Indian Dental Association and are known for their gentle chair-side manner." />
        <div className="grid gap-10 md:grid-cols-2">
          {DOCTORS.map((doc) => (
            <article key={doc.slug} className="border-t-2 border-primary/40 pt-6">
              <div className="flex items-center gap-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-secondary font-display text-lg font-semibold text-secondary-foreground">
                  {doc.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                </div>
                <div>
                  <h3 className="font-display text-2xl font-semibold">{doc.name}</h3>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">{doc.qualifications}</p>
                </div>
              </div>
              <p className="mt-5 leading-relaxed text-muted-foreground">{doc.bio}</p>
              <p className="mt-4 text-sm font-semibold text-primary">{doc.focus}</p>
            </article>
          ))}
        </div>
      </Section>

      {/* SERVICES PREVIEW */}
      <Section>
        <SectionHeader align="left" eyebrow="Our Services" title="Complete dental care under one roof" description="From routine cleaning to full-mouth rehabilitation, we handle everything in-house." />
        <div className="grid gap-x-12 md:grid-cols-2">
          {SERVICES.slice(0, 8).map((s) => (
            <article key={s.slug} className="border-t border-border py-5">
              <h3 className="font-display text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.summary}</p>
            </article>
          ))}
        </div>
        <div className="mt-8">
          <Button asChild variant="outline" size="lg">
            <Link to="/services">View all services <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>
      </Section>

      {/* TESTIMONIALS */}
      <Section className="bg-secondary/35">
        <SectionHeader eyebrow="Loved by families" title="What our patients say" />
        <div className={featured.length <= 2 ? "mx-auto grid max-w-4xl gap-6 md:grid-cols-2" : "grid gap-6 md:grid-cols-3"}>
          {featured.map((r) => (
            <Card key={r.id} className="border-border/70 bg-card shadow-none">
              <CardContent className="p-7">
                <div className="flex gap-1 text-primary" aria-label={`${r.rating} out of 5 stars`}>
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" aria-hidden="true" />
                  ))}
                </div>
                <p className="mt-4 font-display text-lg leading-relaxed">“{r.message}”</p>
                <div className="mt-5 border-t border-border pt-4 text-sm">
                  <p className="font-semibold">{r.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{r.treatment ?? "Patient"} · {r.location ?? "Hanamkonda"}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </Section>

      {/* CTA */}
      <Section>
        <div className="rounded-[2rem] bg-foreground px-6 py-12 text-background sm:p-14">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-background/70">Appointments</p>
          <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">Ready for a healthier smile?</h2>
          <p className="mt-4 max-w-xl leading-relaxed text-background/80">Book your appointment online in under a minute — or call us for immediate assistance.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="hero" size="xl" data-floating-hide>
              <Link to="/book">Book Appointment</Link>
            </Button>
            <Button asChild variant="outline" size="xl" className="border-background/40 bg-transparent text-background hover:bg-background/10 hover:text-background">
              <a href={`tel:${SITE.callNow}`}><Phone className="h-4 w-4" /> {SITE.callNowDisplay}</a>
            </Button>
            <Button asChild variant="outline" size="xl" className="border-background/40 bg-transparent text-background hover:bg-background/10 hover:text-background">
              <a href={SITE.whatsappLink} target="_blank" rel="noopener noreferrer" aria-label="Book on WhatsApp">
                <WhatsAppIcon className="h-4 w-4 text-whatsapp" /> Book on WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </Section>
    </SiteLayout>
  );
}
