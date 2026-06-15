import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/horarios")({
  component: SchedulePage,
});

type Row = { id?: string; weekday: number; start_time: string; end_time: string; active: boolean };

const DAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

function SchedulePage() {
  const [rows, setRows] = useState<Row[]>([]);

  const load = async () => {
    const { data } = await supabase.from("clinic_schedule").select("*");
    const map = new Map<number, Row>();
    (data ?? []).forEach((r: any) => map.set(r.weekday, {
      id: r.id, weekday: r.weekday,
      start_time: r.start_time.slice(0, 5),
      end_time: r.end_time.slice(0, 5),
      active: r.active,
    }));
    const full: Row[] = [];
    for (let w = 0; w < 7; w++) {
      full.push(map.get(w) ?? { weekday: w, start_time: "08:00", end_time: "18:00", active: false });
    }
    setRows(full);
  };
  useEffect(() => { load(); }, []);

  const update = (w: number, patch: Partial<Row>) => {
    setRows((rs) => rs.map((r) => (r.weekday === w ? { ...r, ...patch } : r)));
  };

  const saveRow = async (row: Row) => {
    const payload = {
      weekday: row.weekday,
      start_time: row.start_time,
      end_time: row.end_time,
      active: row.active,
    };
    const { error } = row.id
      ? await supabase.from("clinic_schedule").update(payload).eq("id", row.id)
      : await supabase.from("clinic_schedule").insert(payload);
    if (error) { toast.error(error.message); return; }
    toast.success(`${DAYS[row.weekday]} salvo`);
    load();
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="font-serif text-3xl">Horários de atendimento</h1>
        <p className="text-sm text-muted-foreground">Configure o expediente padrão por dia da semana.</p>
      </div>
      <div className="space-y-3">
        {rows.map((r) => (
          <Card key={r.weekday} className="bg-card p-4">
            <div className="flex flex-wrap items-center gap-4">
              <p className="w-24 font-medium">{DAYS[r.weekday]}</p>
              <div className="flex items-center gap-2">
                <Switch checked={r.active} onCheckedChange={(v) => update(r.weekday, { active: v })} />
                <span className="text-xs text-muted-foreground">{r.active ? "Aberto" : "Fechado"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Input type="time" value={r.start_time} onChange={(e) => update(r.weekday, { start_time: e.target.value })} className="w-28" disabled={!r.active} />
                <span className="text-muted-foreground">até</span>
                <Input type="time" value={r.end_time} onChange={(e) => update(r.weekday, { end_time: e.target.value })} className="w-28" disabled={!r.active} />
              </div>
              <Button size="sm" className="ml-auto" onClick={() => saveRow(r)}>Salvar</Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
