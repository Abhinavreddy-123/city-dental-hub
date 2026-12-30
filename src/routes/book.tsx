import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarCheck, Phone, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { WhatsAppIcon } from "@/components/layout/WhatsAppButton";
import { Section } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { submitAppointment, getBookedSlots } from "@/lib/submissions.functions";
import { SERVICES, DOCTORS, TIME_SLOTS, SITE } from "@/lib/site";
import { fill, useLanguage } from "@/lib/i18n/LanguageProvider";

export const Route = createFileRoute("/book")({
  head: () => ({
    meta: [
      { title: "Book a Dental Appointment · City Dental Clinic Hanamkonda" },
      { name: "description", content: "Book your dental appointment online at City Dental Clinic Hanamkonda. Choose your service, doctor and time slot in under a minute." },
      { property: "og:title", content: "Book Appointment · City Dental Clinic" },
      { property: "og:description", content: "Online booking · Mon–Sat · 11AM–2PM, 5:30PM–9PM · Closed Sunday." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Book,
});

function todayStr() {
  const d = new Date();
  return format(d, "yyyy-MM-dd");
}

function Book() {
  const submit = useServerFn(submitAppointment);
  const fetchBooked = useServerFn(getBookedSlots);
  const { t, serverMessage } = useLanguage();
  const b = t.book;
  // Form values stay in English (the server and staff read them); only the labels are translated.
  const serviceLabel = (value: string) => {
    if (value === "Not Sure / General Consultation") return b.notSure;
    if (value === "Emergency") return b.emergency;
    const match = SERVICES.find((s) => s.title === value);
    return (match && t.servicesData[match.slug]?.title) ?? value;
  };
  const doctorLabel = (value: string) => {
    if (value === "Any Available") return b.anyDoctor;
    const match = DOCTORS.find((d) => d.name === value);
    return (match && t.doctors[match.slug]?.name) ?? value;
  };
  const [done, setDone] = useState<null | { name: string; date: string; time: string; service: string; doctor: string }>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    service: "",
    doctor: "Any Available",
    appointment_date: "",
    appointment_time: "",
    notes: "",
  });

  const bookedQuery = useQuery({
    queryKey: ["booked-slots", form.doctor, form.appointment_date],
    enabled: Boolean(form.appointment_date) && form.doctor !== "Any Available",
    queryFn: () => fetchBooked({ data: { doctor: form.doctor, appointment_date: form.appointment_date } }),
  });
  const bookedTimes: string[] = bookedQuery.data?.times ?? [];

  const mut = useMutation({
    mutationFn: async () => {
      if (form.appointment_date) {
        const d = new Date(form.appointment_date);
        if (d.getDay() === 0) throw new Error(b.sundayError);
      }
      return submit({ data: { ...form, notes: form.notes || null } });
    },
    onSuccess: (result) => {
      if (!result.ok) {
        setProblem(serverMessage(result.message));
        toast.error(serverMessage(result.message));
        if (result.reason === "slot_taken" || result.reason === "doctor_unavailable") {
          void bookedQuery.refetch();
          setForm((f) => ({ ...f, appointment_time: "" }));
        }
        return;
      }
      setProblem(null);
      setDone({
        name: form.name,
        date: form.appointment_date,
        time: form.appointment_time,
        service: form.service,
        doctor: result.doctor,
      });
      toast.success(b.received);
    },
    onError: (e: any) => {
      const msg: string = e?.message ?? t.common.somethingWrong;
      toast.error(serverMessage(msg));
      if (msg.includes("just booked")) {
        void bookedQuery.refetch();
        setForm((f) => ({ ...f, appointment_time: "" }));
      }
    },
  });

  if (done) {
    return (
      <SiteLayout>
        <Section className="!py-24">
          <Card className="mx-auto max-w-lg border-border/60 text-center">
            <CardContent className="p-10">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald/15 text-emerald-strong">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h1 className="mt-4 text-2xl font-bold">{fill(b.doneTitle, { name: done.name.split(" ")[0] ?? done.name })}</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {b.doneDesc}
              </p>
              <dl className="mt-6 space-y-2 rounded-2xl border border-border/60 bg-surface-tint p-4 text-left text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">{b.service}</dt><dd className="font-medium">{serviceLabel(done.service)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">{b.doctor}</dt><dd className="font-medium">{doctorLabel(done.doctor)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">{b.date}</dt><dd className="font-medium">{done.date}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">{b.time}</dt><dd className="font-medium">{done.time}</dd></div>
              </dl>
              <p className="mt-4 text-xs text-muted-foreground">{b.change}</p>
              <a href={`tel:${SITE.callNow}`} className="mt-1 inline-flex items-center gap-2 font-semibold text-primary">
                <Phone className="h-4 w-4" /> {SITE.callNowDisplay}
              </a>
              <div className="mt-5 border-t border-border/60 pt-4">
                <p className="text-xs text-muted-foreground">{b.questions}</p>
                <Button asChild variant="outline" size="sm" className="mt-2 border-[#25D366]/50 text-[#128C7E] hover:bg-[#25D366]/10">
                  <a href={SITE.whatsappLink} target="_blank" rel="noopener noreferrer" aria-label={t.common.whatsappAria}>
                    <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> {b.openWhatsApp}
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </Section>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <Section className="bg-soft-gradient !py-16">
        <div className="mx-auto max-w-3xl text-center">
          <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-primary shadow-sm">{b.badge}</span>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">{b.title.pre}<span className="text-gradient">{b.title.accent}</span>{b.title.post}</h1>
          <p className="mt-3 text-muted-foreground">{b.intro}</p>
        </div>
      </Section>

      <Section className="!pt-8">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-3">
          <Card className="border-border/60 lg:col-span-2">
            <CardContent className="p-8">
              <form
                className="grid gap-5 sm:grid-cols-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  mut.mutate();
                }}
              >
                <div className="sm:col-span-1">
                  <Label htmlFor="name">{b.fullName}</Label>
                  <Input id="name" required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="sm:col-span-1">
                  <Label htmlFor="phone">{b.phone}</Label>
                  <Input id="phone" required type="tel" inputMode="tel" pattern="[0-9+\s-]{7,}" placeholder="+91 " value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div>
                  <Label>{b.service}</Label>
                  <Select value={form.service} onValueChange={(v) => setForm({ ...form, service: v })}>
                    <SelectTrigger><SelectValue placeholder={b.selectService} /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Not Sure / General Consultation">{b.notSure}</SelectItem>
                      {SERVICES.map((s) => <SelectItem key={s.slug} value={s.title}>{serviceLabel(s.title)}</SelectItem>)}
                      <SelectItem value="Emergency">{b.emergency}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>{b.preferredDoctor}</Label>
                  <Select value={form.doctor} onValueChange={(v) => setForm({ ...form, doctor: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Any Available">{b.anyDoctor}</SelectItem>
                      {DOCTORS.map((d) => <SelectItem key={d.slug} value={d.name}>{doctorLabel(d.name)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="date">{b.date}</Label>
                  <Input id="date" type="date" required min={todayStr()} value={form.appointment_date} onChange={(e) => setForm({ ...form, appointment_date: e.target.value })} />
                  <p className="mt-1 text-xs text-muted-foreground">{b.closedSundays}</p>
                </div>
                <div>
                  <Label>{b.timeSlot}</Label>
                  <Select value={form.appointment_time} onValueChange={(v) => setForm({ ...form, appointment_time: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder={bookedQuery.isFetching ? b.checking : b.chooseTime} />
                    </SelectTrigger>
                    <SelectContent>
                      {TIME_SLOTS.map((slot) => {
                        const taken = bookedTimes.includes(slot);
                        return (
                          <SelectItem key={slot} value={slot} disabled={taken}>
                            {slot}{taken ? ` · ${b.notAvailable}` : ""}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  {form.doctor !== "Any Available" && form.appointment_date && bookedTimes.length > 0 && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {fill(b.greyedOut, { doctor: doctorLabel(form.doctor) })}
                    </p>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="notes">{b.notes}</Label>
                  <Textarea id="notes" rows={4} maxLength={1000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
                {problem && (
                  <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive sm:col-span-2">
                    {problem}
                  </p>
                )}
                <div className="sm:col-span-2">
                  <Button
                    type="submit"
                    variant="hero"
                    size="xl"
                    className="w-full"
                    data-floating-hide
                    disabled={mut.isPending || !form.service || !form.appointment_date || !form.appointment_time}
                  >
                    <CalendarCheck className="h-4 w-4" />
                    {mut.isPending ? b.booking : b.request}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
          <div className="space-y-4">
            <Card className="border-border/60 bg-surface-tint">
              <CardContent className="p-6">
                <h3 className="font-semibold">{b.helpTitle}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{b.helpDesc}</p>
                <a href={`tel:${SITE.callNow}`} className="mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-md" style={{ background: "var(--gradient-cta)" }}>
                  <Phone className="h-4 w-4" /> {SITE.callNowDisplay}
                </a>
              </CardContent>
            </Card>
            <Card className="border-border/60">
              <CardContent className="p-6 text-sm">
                <h3 className="font-semibold">{b.clinicHours}</h3>
                <ul className="mt-3 space-y-1 text-muted-foreground">
                  <li>{t.common.monSat} · {t.common.hoursValue}</li>
                  <li>{t.common.sunday} · {t.common.closed}</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </Section>
    </SiteLayout>
  );
}