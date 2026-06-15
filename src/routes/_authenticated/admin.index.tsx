import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CalendarDays, Users, TrendingUp } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: Dashboard,
});

type Appt = {
  id: string;
  service_name: string;
  patient_name: string;
  patient_phone: string;
  starts_at: string;
  status: string;
};

function Dashboard() {
  const [today, setToday] = useState<Appt[]>([]);
  const [weekCount, setWeekCount] = useState(0);

  useEffect(() => {
    const now = new Date();
    const dayStart = new Date(now); dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(now); dayEnd.setHours(23, 59, 59, 999);
    const weekEnd = new Date(dayStart); weekEnd.setDate(weekEnd.getDate() + 7);

    supabase.from("appointments")
      .select("id,service_name,patient_name,patient_phone,starts_at,status")
      .gte("starts_at", dayStart.toISOString())
      .lte("starts_at", dayEnd.toISOString())
      .neq("status", "cancelled")
      .order("starts_at")
      .then(({ data }) => setToday((data ?? []) as Appt[]));

    supabase.from("appointments")
      .select("id", { count: "exact", head: true })
      .gte("starts_at", dayStart.toISOString())
      .lt("starts_at", weekEnd.toISOString())
      .neq("status", "cancelled")
      .then(({ count }) => setWeekCount(count ?? 0));
  }, []);

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="font-serif text-3xl">Olá, Dr. Caio</h1>
        <p className="text-sm text-muted-foreground">Resumo da clínica hoje</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Consultas hoje</p>
            <CalendarDays className="h-4 w-4 text-secondary" />
          </div>
          <p className="mt-2 font-serif text-3xl">{today.length}</p>
        </Card>
        <Card className="bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Próximos 7 dias</p>
            <TrendingUp className="h-4 w-4 text-secondary" />
          </div>
          <p className="mt-2 font-serif text-3xl">{weekCount}</p>
        </Card>
        <Card className="bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Ver tudo</p>
            <Users className="h-4 w-4 text-secondary" />
          </div>
          <Button asChild variant="outline" size="sm" className="mt-3">
            <Link to="/admin/agenda">Abrir agenda</Link>
          </Button>
        </Card>
      </div>

      <Card className="bg-card p-5">
        <h2 className="mb-4 font-serif text-xl">Consultas de hoje</h2>
        {today.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma consulta agendada para hoje.</p>
        ) : (
          <ul className="divide-y divide-border">
            {today.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium">{a.patient_name}</p>
                  <p className="text-xs text-muted-foreground">{a.service_name} · {a.patient_phone}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{format(new Date(a.starts_at), "HH:mm", { locale: ptBR })}</p>
                  <p className="text-xs text-muted-foreground capitalize">{a.status}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
