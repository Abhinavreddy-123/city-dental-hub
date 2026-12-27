import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createAdminAppointment } from "@/lib/admin.functions";
import { DOCTORS, SERVICES, TIME_SLOTS } from "@/lib/site";

const EMPTY = {
  name: "",
  phone: "",
  service: "",
  doctor: "Any Available",
  appointment_date: "",
  appointment_time: "",
  notes: "",
};

type Existing = { name: string; doctor: string; date: string; time: string };

export function NewAppointmentDialog({ onCreated }: { onCreated: () => void }) {
  const create = useServerFn(createAdminAppointment);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [existing, setExisting] = useState<Existing | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Overrides staff have confirmed for this booking; cleared whenever the form changes.
  const [overrides, setOverrides] = useState({ duplicate: false, unavailable: false });
  const [doctorOut, setDoctorOut] = useState(false);

  const mut = useMutation({
    mutationFn: (o: { duplicate: boolean; unavailable: boolean }) => {
      setOverrides(o);
      return create({
        data: { ...form, notes: form.notes || null, book_anyway: o.duplicate, book_anyway_unavailable: o.unavailable },
      });
    },
    onSuccess: (result) => {
      if (result.ok) {
        toast.success(`Appointment booked with ${result.doctor}`);
        setForm(EMPTY);
        setExisting(null);
        setDoctorOut(false);
        setOverrides({ duplicate: false, unavailable: false });
        setError(null);
        setOpen(false);
        onCreated();
        return;
      }
      if (result.reason === "already_has_upcoming") {
        setExisting(result.existing);
        setDoctorOut(false);
        setError(null);
        return;
      }
      setExisting(null);
      if (result.reason === "doctor_unavailable") {
        setDoctorOut(true);
        setError(null);
        return;
      }
      setDoctorOut(false);
      setError(result.message);
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : "Something went wrong"),
  });

  const set = (patch: Partial<typeof EMPTY>) => {
    setForm((f) => ({ ...f, ...patch }));
    setExisting(null);
    setDoctorOut(false);
    setOverrides({ duplicate: false, unavailable: false });
    setError(null);
  };
  const ready = form.service && form.appointment_date && form.appointment_time;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" /> New appointment
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New appointment</DialogTitle>
          <DialogDescription>Book a patient from the clinic. No message is sent to the patient.</DialogDescription>
        </DialogHeader>
        <form
          id="new-appointment-form"
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            mut.mutate({ duplicate: false, unavailable: false });
          }}
        >
          <div>
            <Label htmlFor="na-name">Patient name</Label>
            <Input id="na-name" required minLength={2} maxLength={100} value={form.name} onChange={(e) => set({ name: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="na-phone">Phone number</Label>
            <Input id="na-phone" required type="tel" inputMode="tel" pattern="[0-9+\s-]{7,}" maxLength={20} value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="na-service">Service</Label>
            <Select value={form.service} onValueChange={(v) => set({ service: v })}>
              <SelectTrigger id="na-service"><SelectValue placeholder="Select a service" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Not Sure / General Consultation">Not Sure / General Consultation</SelectItem>
                {SERVICES.map((s) => <SelectItem key={s.slug} value={s.title}>{s.title}</SelectItem>)}
                <SelectItem value="Emergency">Emergency Care</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="na-doctor">Doctor</Label>
            <Select value={form.doctor} onValueChange={(v) => set({ doctor: v })}>
              <SelectTrigger id="na-doctor"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Any Available">Any Available</SelectItem>
                {DOCTORS.map((d) => <SelectItem key={d.slug} value={d.name}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="na-date">Date</Label>
            <Input id="na-date" type="date" required value={form.appointment_date} onChange={(e) => set({ appointment_date: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="na-time">Time slot</Label>
            <Select value={form.appointment_time} onValueChange={(v) => set({ appointment_time: v })}>
              <SelectTrigger id="na-time"><SelectValue placeholder="Choose a time" /></SelectTrigger>
              <SelectContent>
                {TIME_SLOTS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="na-notes">Notes (optional)</Label>
            <Textarea id="na-notes" rows={3} maxLength={1000} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
          </div>
        </form>

        {error && (
          <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}
        {existing && (
          <div role="alert" className="rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
            <p className="font-semibold">This phone number already has an upcoming appointment.</p>
            <p className="mt-1 text-muted-foreground">
              {existing.name} · {existing.doctor} · {existing.date} at {existing.time}
            </p>
            <Button type="button" variant="outline" size="sm" className="mt-3" disabled={mut.isPending} onClick={() => mut.mutate({ ...overrides, duplicate: true })}>
              Book anyway
            </Button>
          </div>
        )}
        {doctorOut && (
          <div role="alert" className="rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
            <p className="font-semibold">The doctor is marked unavailable at this time.</p>
            <p className="mt-1 text-muted-foreground">Choose another time or doctor, or book anyway if the doctor has agreed.</p>
            <Button type="button" variant="outline" size="sm" className="mt-3" disabled={mut.isPending} onClick={() => mut.mutate({ ...overrides, unavailable: true })}>
              Book anyway
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button type="submit" form="new-appointment-form" disabled={mut.isPending || !ready}>
            {mut.isPending ? "Booking…" : "Book appointment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
