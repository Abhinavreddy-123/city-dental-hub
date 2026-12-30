import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MapPin, Phone, Clock } from "lucide-react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { WhatsAppIcon } from "@/components/layout/WhatsAppButton";
import { Section, SectionHeader } from "@/components/ui/section";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitContact } from "@/lib/submissions.functions";
import { SITE } from "@/lib/site";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact City Dental Clinic · Hanamkonda, Warangal" },
      { name: "description", content: "Get in touch with City Dental Clinic in Hanamkonda. Address, phone numbers, and working hours." },
      { property: "og:title", content: "Contact City Dental Clinic" },
      { property: "og:description", content: "Reach us in Hanamkonda Chowrastha or call +91 98491 87844." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Contact,
});

function Contact() {
  const submit = useServerFn(submitContact);
  const [form, setForm] = useState({ name: "", phone: "", subject: "", message: "", website: "" });
  const { t, serverMessage } = useLanguage();
  const c = t.contact;
  const mut = useMutation({
    mutationFn: async () => submit({ data: form }),
    onSuccess: (result) => {
      if (!result.ok) {
        toast.error(serverMessage(result.message));
        return;
      }
      toast.success(c.sent);
      setForm({ name: "", phone: "", subject: "", message: "", website: "" });
    },
    onError: (e: any) => toast.error(e?.message ?? t.common.somethingWrong),
  });

  return (
    <SiteLayout>
      <Section className="bg-soft-gradient !py-16">
        <div className="mx-auto max-w-3xl text-center">
          <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-primary shadow-sm">{c.badge}</span>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">{c.title.pre}<span className="text-gradient">{c.title.accent}</span>{c.title.post}</h1>
        </div>
      </Section>

      <Section className="!pt-8">
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-border/60"><CardContent className="p-6">
            <MapPin className="h-6 w-6 text-primary" />
            <h3 className="mt-3 font-semibold">{c.address}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t.footer.address}</p>
          </CardContent></Card>
          <Card className="border-border/60"><CardContent className="p-6">
            <Phone className="h-6 w-6 text-primary" />
            <h3 className="mt-3 font-semibold">{c.phone}</h3>
            <ul className="mt-1 space-y-1 text-sm">
              {SITE.phones.map((p, i) => (
                <li key={p.label}><span className="text-muted-foreground">{c.phoneLabels[i] ?? p.label}:</span> <a className="font-medium text-primary" href={`tel:${p.value}`}>{p.display}</a></li>
              ))}
            </ul>
          </CardContent></Card>
          <Card className="border-border/60"><CardContent className="p-6">
            <Clock className="h-6 w-6 text-primary" />
            <h3 className="mt-3 font-semibold">{c.hours}</h3>
            <ul className="mt-1 space-y-1 text-sm text-muted-foreground">
              <li>{t.common.monSat} · {t.common.hoursValue}</li>
              <li>{t.common.sunday} · <span className="font-semibold text-destructive">{t.common.closed}</span></li>
            </ul>
          </CardContent></Card>
        </div>
      </Section>

      <Section className="!pt-0">
        <div className="overflow-hidden rounded-2xl border border-border/60 shadow-md">
          <iframe
            src={SITE.mapEmbed}
            title={c.mapTitle}
            className="h-[380px] w-full"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </Section>

      <Section className="bg-surface-tint">
        <div className="mx-auto max-w-2xl">
          <Card className="border-border/60"><CardContent className="p-8">
            <SectionHeader eyebrow={c.formEyebrow} title={c.formTitle} align="left" />
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
              <div><Label>{c.name}</Label><Input required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><Label>{c.phone}</Label><Input required type="tel" pattern="[0-9+\s-]{7,}" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              {/* Honeypot: hidden from people, filled only by bots. */}
              <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
                <label>
                  Website
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                </label>
              </div>
              <div className="sm:col-span-2"><Label>{c.subject}</Label><Input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
              <div className="sm:col-span-2"><Label>{c.message}</Label><Textarea required minLength={5} rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
              <div className="sm:col-span-2">
                <Button type="submit" variant="hero" size="lg" className="w-full" disabled={mut.isPending} data-floating-hide>
                  {mut.isPending ? c.sending : c.send}
                </Button>
              </div>
            </form>
            <div className="mt-6 border-t border-border/60 pt-5">
              <p className="text-sm text-muted-foreground">{c.preferChat}</p>
              <Button asChild variant="outline" className="mt-3 border-[#25D366]/50 text-[#128C7E] hover:bg-[#25D366]/10">
                <a href={SITE.whatsappLink} target="_blank" rel="noopener noreferrer" aria-label={t.common.bookWhatsApp}>
                  <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> {t.common.bookWhatsApp}
                </a>
              </Button>
            </div>
          </CardContent></Card>
        </div>
      </Section>
    </SiteLayout>
  );
}