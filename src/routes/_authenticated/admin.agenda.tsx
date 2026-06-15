import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/agenda")({
  component: AgendaPage,
});

type Appt = {
  id: string;
  service_name: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string | null;
  notes: string | null;
  starts_at: string;
  ends_at: string;
  price_snapshot: number;
  status: "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
};

const STATUS_LABEL: Record<Appt["status"], string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  completed: "Concluído",
  cancelled: "Cancelado",
  no_show: "Faltou",
};
const STATUS_VARIANT: Record<Appt["status"], "default" | "secondary" | "destructive" | "outline"> = {
  pending: "outline",
  confirmed: "default",
  completed: "secondary",
  cancelled: "destructive",
  no_show: "destructive",
};

function AgendaPage() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState<Appt[]>([]);

  const load = async () => {
    const d = new Date(date);
    const start = new Date(d); start.setHours(0, 0, 0, 0);
    const end = new Date(d); end.setHours(23, 59, 59, 999);
    const { data, error } = await supabase.from("appointments")
      .select("*")
      .gte("starts_at", start.toISOString())
      .lte("starts_at", end.toISOString())
      .order("starts_at");
    if (error) { toast.error(error.message); return; }
    setItems((data ?? []) as Appt[]);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [date]);

  const updateStatus = async (id: string, status: Appt["status"]) => {
    const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Status atualizado");
    load();
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl">Agenda</h1>
          <p className="text-sm text-muted-foreground">Gerencie as consultas do dia.</p>
        </div>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-auto" />
      </div>

      {items.length === 0 ? (
        <Card className="bg-card p-8 text-center text-sm text-muted-foreground">
          Nenhum agendamento nesta data.
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((a) => (
            <Card key={a.id} className="bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">{a.patient_name}</p>
                    <Badge variant={STATUS_VARIANT[a.status]}>{STATUS_LABEL[a.status]}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {a.service_name} · {format(new Date(a.starts_at), "HH:mm", { locale: ptBR })}–{format(new Date(a.ends_at), "HH:mm", { locale: ptBR })}
                  </p>
                  <p className="text-xs text-muted-foreground">{a.patient_phone}{a.patient_email ? ` · ${a.patient_email}` : ""}</p>
                  {a.notes && <p className="mt-2 text-xs italic text-muted-foreground">"{a.notes}"</p>}
                </div>
                <div className="flex items-center gap-2">
                  <Select value={a.status} onValueChange={(v) => updateStatus(a.id, v as Appt["status"])}>
                    <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(Object.keys(STATUS_LABEL) as Appt["status"][]).map((k) => (
                        <SelectItem key={k} value={k}>{STATUS_LABEL[k]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button asChild variant="outline" size="sm">
                    <a href={`https://wa.me/55${a.patient_phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a>
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
