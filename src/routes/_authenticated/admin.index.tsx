import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import {
  CalendarDays, Users, DollarSign, TrendingUp, UserPlus, CalendarPlus,
  FileText, Wallet, Cake, Bell, Activity, User,
} from "lucide-react";
import { format, startOfDay, endOfDay, startOfMonth, endOfMonth, addDays, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, BarChart, Bar, Legend, CartesianGrid } from "recharts";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: Dashboard,
});

type Appt = {
  id: string;
  service_name: string;
  patient_name: string;
  patient_phone: string;
  starts_at: string;
  ends_at: string;
  status: string;
};
type Patient = { id: string; name: string; birth_date: string | null };
type Notif = { id: string; kind: string; title: string; body: string | null; severity: string; created_at: string; read_at: string | null };

const brl = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 1, notation: n >= 1000 ? "compact" : "standard" }).format(n);

function Dashboard() {
  const [today, setToday] = useState<Appt[]>([]);
  const [nextAppt, setNextAppt] = useState<Appt | null>(null);
  const [patientsCount, setPatientsCount] = useState(0);
  const [monthlyRevenue, setMonthlyRevenue] = useState(0);
  const [attendanceRate, setAttendanceRate] = useState(0);
  const [weekData, setWeekData] = useState<{ day: string; count: number }[]>([]);
  const [monthData, setMonthData] = useState<{ month: string; receita: number; despesa: number }[]>([]);
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [birthdays, setBirthdays] = useState<Patient[]>([]);

  useEffect(() => {
    const now = new Date();
    const dayStart = startOfDay(now);
    const dayEnd = endOfDay(now);
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const weekStart = subDays(dayStart, 6);

    // consultas hoje
    supabase.from("appointments")
      .select("id,service_name,patient_name,patient_phone,starts_at,ends_at,status")
      .gte("starts_at", dayStart.toISOString())
      .lte("starts_at", dayEnd.toISOString())
      .neq("status", "cancelled")
      .order("starts_at")
      .then(({ data }) => setToday((data ?? []) as Appt[]));

    // próximo paciente
    supabase.from("appointments")
      .select("id,service_name,patient_name,patient_phone,starts_at,ends_at,status")
      .gte("starts_at", now.toISOString())
      .neq("status", "cancelled")
      .order("starts_at")
      .limit(1)
      .then(({ data }) => setNextAppt(((data ?? [])[0] as Appt) ?? null));

    // pacientes ativos
    supabase.from("patients").select("id", { count: "exact", head: true })
      .then(({ count }) => setPatientsCount(count ?? 0));

    // faturamento mensal (receita paga no mês)
    supabase.from("transactions").select("amount")
      .eq("kind", "income").eq("status", "paid")
      .gte("paid_at", monthStart.toISOString()).lte("paid_at", monthEnd.toISOString())
      .then(({ data }) => {
        const total = (data ?? []).reduce((s, r) => s + Number((r as { amount: number }).amount), 0);
        setMonthlyRevenue(total);
      });

    // taxa de comparecimento no mês
    supabase.from("appointments")
      .select("status")
      .gte("starts_at", monthStart.toISOString()).lte("starts_at", monthEnd.toISOString())
      .then(({ data }) => {
        const rows = (data ?? []) as { status: string }[];
        const total = rows.filter((r) => r.status !== "cancelled").length;
        const attended = rows.filter((r) => r.status === "completed" || r.status === "confirmed").length;
        setAttendanceRate(total > 0 ? Math.round((attended / total) * 100) : 0);
      });

    // consultas da semana (7d)
    supabase.from("appointments")
      .select("starts_at,status")
      .gte("starts_at", weekStart.toISOString()).lte("starts_at", dayEnd.toISOString())
      .neq("status", "cancelled")
      .then(({ data }) => {
        const rows = (data ?? []) as { starts_at: string }[];
        const buckets: { day: string; count: number }[] = [];
        for (let i = 6; i >= 0; i--) {
          const d = subDays(dayStart, i);
          buckets.push({ day: format(d, "EEE", { locale: ptBR }), count: 0 });
        }
        rows.forEach((r) => {
          const d = new Date(r.starts_at);
          const diff = Math.floor((d.getTime() - weekStart.getTime()) / 86_400_000);
          if (diff >= 0 && diff < 7) buckets[diff].count += 1;
        });
        setWeekData(buckets);
      });

    // receita x despesa (últimos 6 meses)
    const sixStart = startOfMonth(subDays(now, 180));
    supabase.from("transactions")
      .select("kind,amount,paid_at,status")
      .eq("status", "paid")
      .gte("paid_at", sixStart.toISOString())
      .then(({ data }) => {
        const rows = (data ?? []) as { kind: string; amount: number; paid_at: string }[];
        const buckets = new Map<string, { receita: number; despesa: number }>();
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          buckets.set(format(d, "MMM", { locale: ptBR }), { receita: 0, despesa: 0 });
        }
        rows.forEach((r) => {
          const key = format(new Date(r.paid_at), "MMM", { locale: ptBR });
          const b = buckets.get(key);
          if (!b) return;
          if (r.kind === "income") b.receita += Number(r.amount);
          else b.despesa += Number(r.amount);
        });
        setMonthData(Array.from(buckets, ([month, v]) => ({ month, ...v })));
      });

    // notificações
    supabase.from("notifications")
      .select("*").is("read_at", null)
      .order("created_at", { ascending: false }).limit(5)
      .then(({ data }) => setNotifs((data ?? []) as Notif[]));

    // aniversariantes (próximos 30 dias)
    supabase.from("patients").select("id,name,birth_date").not("birth_date", "is", null)
      .then(({ data }) => {
        const rows = (data ?? []) as Patient[];
        const in30 = rows.filter((p) => {
          if (!p.birth_date) return false;
          const b = new Date(p.birth_date);
          const ny = new Date(now.getFullYear(), b.getMonth(), b.getDate());
          const target = ny < dayStart ? new Date(now.getFullYear() + 1, b.getMonth(), b.getDate()) : ny;
          return target <= addDays(dayStart, 30);
        }).slice(0, 5);
        setBirthdays(in30);
      });
  }, []);

  const sevBg = useMemo(() => ({
    danger: "bg-destructive/10 text-destructive",
    warning: "bg-secondary/20 text-primary",
    success: "bg-secondary/25 text-primary",
    info: "bg-muted text-primary",
  } as Record<string, string>), []);

  return (
    <div className="space-y-6 p-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:flex sm:flex-wrap sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate font-serif text-2xl text-primary sm:text-3xl">Olá, Dr. Caio</h1>
          <p className="text-sm text-muted-foreground">Aqui está o resumo do seu dia</p>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-4">
        {/* Coluna 1: Ações rápidas + Próximo paciente */}
        <div className="flex flex-col gap-4">
          <Card className="bg-card p-4">
            <div className="mb-3 flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-muted"><Activity className="h-4 w-4 text-secondary" /></div>
              <h3 className="font-serif text-lg text-primary">Ações Rápidas</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <QuickAction to="/admin/pacientes" icon={UserPlus} label="Novo Paciente" />
              <QuickAction to="/admin/agenda" icon={CalendarPlus} label="Agendar" />
              <QuickAction to="/admin/servicos" icon={FileText} label="Serviços" />
              <QuickAction to="/admin/financeiro" icon={Wallet} label="Financeiro" />
            </div>
          </Card>

          <Card className="bg-card p-4">
            <p className="text-center text-sm"><span className="font-serif text-secondary">Próximo</span> <span className="text-primary">Paciente</span></p>
            {nextAppt ? (
              <div className="mt-3 flex flex-col items-center gap-2">
                <div className="grid h-14 w-14 place-items-center rounded-full bg-muted">
                  <User className="h-7 w-7 text-primary" />
                </div>
                <p className="font-serif text-lg text-primary">{nextAppt.patient_name}</p>
                <span className="rounded-md bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
                  {format(new Date(nextAppt.starts_at), "HH:mm", { locale: ptBR })}
                </span>
                <p className="text-center text-xs text-muted-foreground">{nextAppt.service_name}</p>
                <p className="text-center text-[11px] text-muted-foreground">{format(new Date(nextAppt.starts_at), "dd/MM/yyyy", { locale: ptBR })}</p>
              </div>
            ) : (
              <p className="mt-4 text-center text-xs text-muted-foreground">Nenhuma consulta futura.</p>
            )}
          </Card>
        </div>

        {/* Coluna 2 (centro): KPIs + Gráficos */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="grid grid-cols-2 gap-4">
            <Kpi label="Consultas hoje" value={String(today.length)} icon={CalendarDays} />
            <Kpi label="Pacientes ativos" value={String(patientsCount)} icon={Users} />
            <Kpi label="Faturamento mensal" value={brl(monthlyRevenue)} icon={DollarSign} />
            <Kpi label="Taxa comparecimento" value={`${attendanceRate}%`} icon={TrendingUp} />
          </div>

          <Card className="bg-card p-4">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg text-primary">Consultas da Semana</h3>
                <p className="text-xs text-muted-foreground">Últimos 7 dias</p>
              </div>
              <div className="grid h-8 w-8 place-items-center rounded-full bg-muted"><Activity className="h-4 w-4 text-secondary" /></div>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer>
                <LineChart data={weekData}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="var(--muted-foreground)" fontSize={12} />
                  <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", color: "var(--primary)" }} />
                  <Line type="monotone" dataKey="count" stroke="var(--secondary)" strokeWidth={3} dot={{ r: 4, fill: "var(--secondary)" }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="bg-card p-4">
            <h3 className="mb-2 font-serif text-lg text-primary">Receita x Despesa</h3>
            <div className="h-56 w-full">
              <ResponsiveContainer>
                <BarChart data={monthData}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                  <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", color: "var(--primary)" }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: "var(--primary)" }} />
                  <Bar dataKey="receita" fill="var(--secondary)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="despesa" fill="var(--destructive)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Coluna 3 direita: Notificações + Aniversariantes */}
        <div className="flex flex-col gap-4">
          <Card className="bg-card p-4">
            <div className="mb-3 flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-muted"><Bell className="h-4 w-4 text-secondary" /></div>
              <h3 className="font-serif text-lg text-primary">Notificações</h3>
            </div>
            {notifs.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">Sem notificações pendentes.</p>
            ) : (
              <ul className="space-y-2">
                {notifs.map((n) => (
                  <li key={n.id} className={`rounded-lg px-3 py-2 text-sm ${sevBg[n.severity] ?? sevBg.info}`}>
                    <p className="font-semibold">{n.title}</p>
                    {n.body && <p className="text-xs opacity-80">{n.body}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="bg-card p-4">
            <div className="mb-3 flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-muted"><Cake className="h-4 w-4 text-secondary" /></div>
              <h3 className="font-serif text-lg text-primary">Aniversariantes</h3>
            </div>
            {birthdays.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">Nenhum nos próximos 30 dias.</p>
            ) : (
              <ul className="space-y-2">
                {birthdays.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-lg bg-muted/60 px-3 py-2">
                    <div className="grid h-9 w-9 place-items-center rounded-full bg-card"><Cake className="h-4 w-4 text-secondary" /></div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-primary">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.birth_date ? format(new Date(p.birth_date), "dd 'de' MMMM", { locale: ptBR }) : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* Agenda do Dia */}
      <Card className="bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-muted"><CalendarDays className="h-4 w-4 text-secondary" /></div>
            <h3 className="font-serif text-lg text-primary">Agenda do Dia</h3>
          </div>
          <span className="text-xs text-muted-foreground">{format(new Date(), "dd/MM", { locale: ptBR })}</span>
        </div>
        {today.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Sem consultas hoje.</p>
        ) : (
          <ul className="divide-y divide-border">
            {today.map((a) => (
              <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3">
                <span className="rounded-md bg-secondary/20 px-2 py-1 text-xs font-semibold text-primary">
                  {format(new Date(a.starts_at), "HH:mm", { locale: ptBR })}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-primary">{a.patient_name}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.service_name} · {a.patient_phone}</p>
                </div>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs capitalize text-primary">{a.status}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Kpi({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Users }) {
  return (
    <Card className="bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-serif text-2xl text-primary">{value}</p>
          <p className="mt-1 truncate text-xs text-muted-foreground">{label}</p>
        </div>
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted">
          <Icon className="h-4 w-4 text-secondary" />
        </div>
      </div>
    </Card>
  );
}

function QuickAction({ to, icon: Icon, label }: { to: string; icon: typeof Users; label: string }) {
  return (
    <Link to={to} className="flex flex-col items-center gap-1 rounded-lg border border-border bg-card px-3 py-3 text-center text-xs text-primary transition-colors hover:bg-muted">
      <div className="grid h-8 w-8 place-items-center rounded-full bg-muted"><Icon className="h-4 w-4 text-secondary" /></div>
      <span className="font-medium">{label}</span>
    </Link>
  );
}
