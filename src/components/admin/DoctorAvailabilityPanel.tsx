import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { getDoctorAvailability, updateDoctorWhatsapp } from "@/lib/admin.functions";

type Doctor = { id: string; name: string; whatsapp_number: string | null; active: boolean };
type TimeOff = {
  id: string; doctor_id: string; date: string; all_day: boolean;
  start_time: string | null; end_time: string | null; internal_note: string | null;
};

/** "17:30:00" -> "5:30 PM" */
function clock(value: string | null) {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  return `${(h! % 12) || 12}:${String(m).padStart(2, "0")} ${h! >= 12 ? "PM" : "AM"}`;
}

function NumberForm({ doctor }: { doctor: Doctor }) {
  const qc = useQueryClient();
  const save = useServerFn(updateDoctorWhatsapp);
  const [value, setValue] = useState(doctor.whatsapp_number ?? "");
  const mut = useMutation({
    mutationFn: () => save({ data: { doctor_id: doctor.id, whatsapp_number: value } }),
    onSuccess: (result) => {
      if (!result.ok) return toast.error(result.message);
      setValue(result.whatsapp_number ?? "");
      toast.success(result.whatsapp_number ? "WhatsApp number saved" : "WhatsApp number removed");
      void qc.invalidateQueries({ queryKey: ["doctor-availability"] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Something went wrong"),
  });
  const inputId = `wa-${doctor.id}`;
  return (
    <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
      <div className="min-w-[200px] flex-1">
        <Label htmlFor={inputId}>WhatsApp number</Label>
        <Input id={inputId} type="tel" inputMode="tel" maxLength={20} placeholder="+91 98765 43210" value={value} onChange={(e) => setValue(e.target.value)} />
      </div>
      <Button type="submit" variant="outline" disabled={mut.isPending || value.trim() === (doctor.whatsapp_number ?? "")}>
        {mut.isPending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}

export function DoctorAvailabilityPanel() {
  const load = useServerFn(getDoctorAvailability);
  const query = useQuery({ queryKey: ["doctor-availability"], queryFn: () => load() });

  if (query.isPending) return <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>;
  if (query.isError) return <p role="alert" className="py-8 text-center text-sm text-destructive">Could not load doctor availability.</p>;

  const doctors: Doctor[] = query.data.doctors;
  const windows: TimeOff[] = query.data.windows;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Doctors mark their time off over WhatsApp. This view covers the next 30 days and cannot be edited here.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        {doctors.map((doctor) => {
          const mine = windows.filter((w) => w.doctor_id === doctor.id);
          return (
            <Card key={doctor.id} className="border-border/60">
              <CardContent className="p-6">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold">{doctor.name}</h2>
                  {!doctor.active && <Badge variant="secondary">Inactive</Badge>}
                </div>
                <NumberForm doctor={doctor} />
                <h3 className="mt-6 text-xs font-semibold uppercase text-muted-foreground">Time off</h3>
                {mine.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">Available on every clinic day.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-border/60 text-sm">
                    {mine.map((w) => (
                      <li key={w.id} className="py-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium">{format(new Date(`${w.date}T12:00:00`), "EEE, d MMM yyyy")}</span>
                          {w.all_day ? <Badge variant="destructive">Out all day</Badge> : <Badge variant="secondary">{clock(w.start_time)} – {clock(w.end_time)}</Badge>}
                        </div>
                        {w.internal_note && <p className="mt-1 text-xs text-muted-foreground">Note: {w.internal_note}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
