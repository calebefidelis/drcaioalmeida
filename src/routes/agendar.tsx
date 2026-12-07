import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, Clock, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { z } from "zod";
import logo from "@/assets/logo-caio.png";

export const Route = createFileRoute("/agendar")({
  head: () => ({
    meta: [
      { title: "Agendar consulta — Dr. Caio Almeida" },
      { name: "description", content: "Escolha um serviço e horário para sua consulta no Consultório Dr. Caio Almeida." },
    ],
  }),
  component: Agendar,
});

type Service = { id: string; name: string; description: string | null; duration_minutes: number; price: number };
type Schedule = { weekday: number; start_time: string; end_time: string; active: boolean };
type Busy = { starts_at: string; ends_at: string };

const patientSchema = z.object({
  name: z.string().trim().min(3, "Nome muito curto").max(120),
  phone: z.string().trim().min(10, "WhatsApp inválido").max(20).regex(/^[\d\s()+-]+$/, "Use apenas números"),
  email: z.string().trim().max(255).email("Email inválido").optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

function Agendar() {
  const navigate = useNavigate();
  const [services, setServices] = useState<Service[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [busy, setBusy] = useState<Busy[]>([]);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [serviceId, setServiceId] = useState<string>();
  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState<string>();
  const [form, setForm] = useState({ name: "", phone: "", email: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const service = useMemo(() => services.find((s) => s.id === serviceId), [services, serviceId]);

  useEffect(() => {
    (async () => {
      const [{ data: svc }, { data: sch }] = await Promise.all([
        supabase.from("services").select("id,name,description,duration_minutes,price").eq("active", true).order("position"),
        supabase.from("clinic_schedule").select("weekday,start_time,end_time,active"),
      ]);
      setServices((svc ?? []) as Service[]);
      setSchedules((sch ?? []) as Schedule[]);
    })();
  }, []);

  useEffect(() => {
    if (!date) return;
    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const end = new Date(date); end.setHours(23, 59, 59, 999);
    supabase.rpc("get_busy_slots", { _from: start.toISOString(), _to: end.toISOString() })
      .then(({ data }) => setBusy((data ?? []) as Busy[]));
  }, [date]);

  const slots = useMemo(() => {
    if (!date || !service) return [] as string[];
    const sch = schedules.find((s) => s.weekday === date.getDay() && s.active);
    if (!sch) return [];
    const [sh, sm] = sch.start_time.split(":").map(Number);
    const [eh, em] = sch.end_time.split(":").map(Number);
    const startM = sh * 60 + sm;
    const endM = eh * 60 + em;
    const dur = service.duration_minutes;
    const out: string[] = [];
    for (let m = startM; m + dur <= endM; m += 15) {
      const slotStart = new Date(date); slotStart.setHours(0, 0, 0, 0); slotStart.setMinutes(m);
      const slotEnd = new Date(slotStart.getTime() + dur * 60000);
      if (slotStart.getTime() < Date.now()) continue;
      const overlap = busy.some((b) => {
        const bs = new Date(b.starts_at).getTime();
        const be = new Date(b.ends_at).getTime();
        return bs < slotEnd.getTime() && be > slotStart.getTime();
      });
      if (overlap) continue;
      out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
    }
    return out;
  }, [date, service, schedules, busy]);

  const handleConfirm = async () => {
    if (!service || !date || !time) return;
    const parsed = patientSchema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.errors.forEach((e) => { errs[e.path[0] as string] = e.message; });
      setErrors(errs);
      return;
    }
    setErrors({});
    setSubmitting(true);
    const [hh, mm] = time.split(":").map(Number);
    const starts = new Date(date); starts.setHours(hh, mm, 0, 0);
    const ends = new Date(starts.getTime() + service.duration_minutes * 60000);
    // Public users may create a booking but cannot read private appointment rows.
    const appointmentId = crypto.randomUUID();
    const { error } = await supabase.from("appointments").insert({
      id: appointmentId,
      service_id: service.id,
      service_name: service.name,
      patient_name: parsed.data.name,
      patient_phone: parsed.data.phone,
      patient_email: parsed.data.email || null,
      notes: parsed.data.notes || null,
      starts_at: starts.toISOString(),
      ends_at: ends.toISOString(),
      price_snapshot: service.price,
    });
    setSubmitting(false);
    if (error) {
      toast.error(error?.message ?? "Erro ao agendar");
      return;
    }
    try {
      sessionStorage.setItem(`appt:${appointmentId}`, JSON.stringify({
        service_name: service.name,
        patient_name: parsed.data.name,
        starts_at: starts.toISOString(),
        ends_at: ends.toISOString(),
      }));
    } catch {}
    navigate({ to: "/agendamento/$id", params: { id: appointmentId } });
  };

  const canNext =
    (step === 1 && !!serviceId) ||
    (step === 2 && !!date) ||
    (step === 3 && !!time);

  return (
    <main className="min-h-screen bg-muted text-primary">
      <header className="sticky top-0 z-10 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4">
          <Button asChild variant="ghost" size="sm">
            <Link to="/"><ChevronLeft className="h-4 w-4" /></Link>
          </Button>
          <img src={logo} alt="" width={32} height={32} className="h-8 w-8 rounded-full bg-primary p-0.5" />
          <span className="font-serif text-base">Agendar consulta</span>
        </div>
      </header>

      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className={cn("h-1.5 flex-1 rounded-full", n <= step ? "bg-secondary" : "bg-border")} />
          ))}
        </div>

        {step === 1 && (
          <section className="space-y-3">
            <h2 className="font-serif text-2xl">Escolha o serviço</h2>
            {services.length === 0 && <p className="text-sm text-muted-foreground">Carregando…</p>}
            {services.map((s) => (
              <Card
                key={s.id}
                className={cn(
                  "cursor-pointer border bg-card p-4 transition-colors hover:border-secondary",
                  serviceId === s.id && "border-secondary bg-secondary/5"
                )}
                onClick={() => setServiceId(s.id)}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium">{s.name}</p>
                    {s.description && <p className="mt-1 text-xs text-muted-foreground">{s.description}</p>}
                    <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3 w-3" /> {s.duration_minutes} min</p>
                  </div>
                  <p className="whitespace-nowrap font-semibold text-secondary">
                    {Number(s.price) > 0 ? `R$ ${Number(s.price).toFixed(2)}` : "Sob consulta"}
                  </p>
                </div>
              </Card>
            ))}
          </section>
        )}

        {step === 2 && (
          <section className="space-y-3">
            <h2 className="font-serif text-2xl">Escolha a data</h2>
            <Card className="flex justify-center bg-card p-3">
              <Calendar
                mode="single"
                locale={ptBR}
                selected={date}
                onSelect={(d) => { setDate(d); setTime(undefined); }}
                disabled={(d) => {
                  if (d < new Date(new Date().setHours(0, 0, 0, 0))) return true;
                  return !schedules.find((s) => s.weekday === d.getDay() && s.active);
                }}
                className="pointer-events-auto bg-card text-primary [&_button]:text-primary"
              />
            </Card>
          </section>
        )}

        {step === 3 && date && service && (
          <section className="space-y-3">
            <h2 className="font-serif text-2xl">Escolha o horário</h2>
            <p className="text-xs text-muted-foreground">
              {format(date, "PPP", { locale: ptBR })} · {service.duration_minutes} min
            </p>
            {slots.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sem horários disponíveis nesse dia.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {slots.map((t) => (
                  <Button
                    key={t}
                    variant={time === t ? "default" : "outline"}
                    size="sm"
                    onClick={() => setTime(t)}
                    className={cn(
                      time !== t && "bg-card text-primary border-border hover:bg-secondary/10 hover:text-primary",
                    )}
                  >
                    {t}
                  </Button>
                ))}
              </div>
            )}
          </section>
        )}

        {step === 4 && service && date && time && (
          <section className="space-y-4">
            <h2 className="font-serif text-2xl">Seus dados</h2>
            <div className="space-y-3">
              <div>
                <Label htmlFor="name">Nome completo *</Label>
                <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name}</p>}
              </div>
              <div>
                <Label htmlFor="phone">WhatsApp *</Label>
                <Input id="phone" inputMode="tel" placeholder="(81) 99999-9999" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                {errors.phone && <p className="mt-1 text-xs text-destructive">{errors.phone}</p>}
              </div>
              <div>
                <Label htmlFor="email">Email (opcional)</Label>
                <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email}</p>}
              </div>
              <div>
                <Label htmlFor="notes">Observação (opcional)</Label>
                <Textarea id="notes" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <Card className="space-y-1 bg-card p-4 text-sm">
              <p className="font-semibold">Resumo</p>
              <div className="flex justify-between text-muted-foreground"><span>{service.name}</span><span>{service.duration_minutes} min</span></div>
              <div className="flex justify-between text-muted-foreground"><span>{format(date, "PPP", { locale: ptBR })}</span><span>{time}</span></div>
              {service.price > 0 && <div className="flex justify-between border-t pt-2"><span>Valor</span><span className="font-semibold">R$ {Number(service.price).toFixed(2)}</span></div>}
            </Card>
          </section>
        )}

        <div className="flex justify-between gap-3 pt-4">
          {step > 1 ? (
            <Button variant="outline" onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}>Voltar</Button>
          ) : <span />}
          {step < 4 ? (
            <Button disabled={!canNext} onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}>Próximo</Button>
          ) : (
            <Button disabled={submitting} onClick={handleConfirm}>
              {submitting ? "Confirmando…" : "Confirmar agendamento"}
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
