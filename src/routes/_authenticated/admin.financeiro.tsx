import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/financeiro")({
  component: FinanceiroPage,
});

type Tx = {
  id: string;
  kind: "income" | "expense";
  status: "pending" | "paid" | "overdue" | "cancelled";
  amount: number;
  description: string | null;
  due_date: string | null;
  paid_at: string | null;
  created_at: string;
};

const brl = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);

function FinanceiroPage() {
  const [rows, setRows] = useState<Tx[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    kind: "income" as Tx["kind"],
    status: "pending" as Tx["status"],
    amount: "",
    description: "",
    due_date: "",
    paid_at: "",
  });

  const load = async () => {
    const { data, error } = await supabase.from("transactions").select("*").order("created_at", { ascending: false }).limit(200);
    if (error) return toast.error(error.message);
    setRows((data ?? []) as Tx[]);
  };
  useEffect(() => { void load(); }, []);

  const totals = useMemo(() => {
    const income = rows.filter((r) => r.kind === "income" && r.status === "paid").reduce((s, r) => s + Number(r.amount), 0);
    const expense = rows.filter((r) => r.kind === "expense" && r.status === "paid").reduce((s, r) => s + Number(r.amount), 0);
    const pending = rows.filter((r) => r.status === "pending").reduce((s, r) => s + Number(r.amount), 0);
    return { income, expense, pending };
  }, [rows]);

  const save = async () => {
    const amount = Number(form.amount);
    if (!amount || amount <= 0) return toast.error("Valor inválido");
    const { error } = await supabase.from("transactions").insert({
      kind: form.kind,
      status: form.status,
      amount,
      description: form.description || null,
      due_date: form.due_date || null,
      paid_at: form.status === "paid" ? (form.paid_at || new Date().toISOString()) : null,
    });
    if (error) return toast.error(error.message);
    toast.success("Transação criada");
    setOpen(false);
    setForm({ kind: "income", status: "pending", amount: "", description: "", due_date: "", paid_at: "" });
    void load();
  };

  const badgeFor = (s: Tx["status"]) => {
    const map: Record<Tx["status"], string> = {
      paid: "bg-secondary/20 text-primary",
      pending: "bg-muted text-primary",
      overdue: "bg-destructive/15 text-destructive",
      cancelled: "bg-muted text-muted-foreground",
    };
    const label: Record<Tx["status"], string> = { paid: "Pago", pending: "Pendente", overdue: "Atrasado", cancelled: "Cancelado" };
    return <span className={`rounded-full px-2 py-0.5 text-xs ${map[s]}`}>{label[s]}</span>;
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-primary">Financeiro</h1>
          <p className="text-sm text-muted-foreground">Receitas, despesas e pendências</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
              <Plus className="mr-2 h-4 w-4" /> Nova transação
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card">
            <DialogHeader><DialogTitle className="text-primary">Nova transação</DialogTitle></DialogHeader>
            <div className="grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-primary">Tipo</Label>
                  <Select value={form.kind} onValueChange={(v) => setForm({ ...form, kind: v as Tx["kind"] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="income">Receita</SelectItem>
                      <SelectItem value="expense">Despesa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-primary">Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as Tx["status"] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pendente</SelectItem>
                      <SelectItem value="paid">Pago</SelectItem>
                      <SelectItem value="overdue">Atrasado</SelectItem>
                      <SelectItem value="cancelled">Cancelado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-primary">Valor (R$)</Label>
                <Input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div>
                <Label className="text-primary">Descrição</Label>
                <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <Label className="text-primary">Vencimento</Label>
                <Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={save} className="bg-secondary text-secondary-foreground hover:bg-secondary/90">Salvar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Receitas</p>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-muted"><TrendingUp className="h-4 w-4 text-secondary" /></div>
          </div>
          <p className="mt-2 font-serif text-2xl text-primary">{brl(totals.income)}</p>
        </Card>
        <Card className="bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Despesas</p>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-muted"><TrendingDown className="h-4 w-4 text-destructive" /></div>
          </div>
          <p className="mt-2 font-serif text-2xl text-primary">{brl(totals.expense)}</p>
        </Card>
        <Card className="bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Pendentes</p>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-muted"><Wallet className="h-4 w-4 text-secondary" /></div>
          </div>
          <p className="mt-2 font-serif text-2xl text-primary">{brl(totals.pending)}</p>
        </Card>
      </div>

      <Card className="bg-card p-4">
        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma transação registrada.</p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-primary">{t.description || (t.kind === "income" ? "Receita" : "Despesa")}</p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline" className="text-primary">{t.kind === "income" ? "Receita" : "Despesa"}</Badge>
                    {badgeFor(t.status)}
                    {t.due_date && <span>Venc. {format(new Date(t.due_date), "dd/MM/yyyy")}</span>}
                  </div>
                </div>
                <p className={`shrink-0 font-serif text-lg ${t.kind === "income" ? "text-secondary" : "text-destructive"}`}>
                  {t.kind === "income" ? "+" : "-"} {brl(Number(t.amount))}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}