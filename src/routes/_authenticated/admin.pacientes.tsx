import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Cake, Phone, Mail } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/pacientes")({
  component: PacientesPage,
});

type Patient = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  birth_date: string | null;
  gender: "male" | "female" | "other" | null;
  notes: string | null;
  created_at: string;
};

const emptyForm = { name: "", email: "", phone: "", birth_date: "", gender: "" as "" | Patient["gender"], notes: "" };

function PacientesPage() {
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [form, setForm] = useState(emptyForm);
  const { data: rows = [], error, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["admin", "patients", "list"],
    queryFn: async (): Promise<Patient[]> => {
      const { data, error: loadError } = await supabase.from("patients").select("*").order("name");
      if (loadError) throw loadError;
      return (data ?? []) as Patient[];
    },
    refetchOnWindowFocus: true,
  });

  const openNew = () => { setEditing(null); setForm(emptyForm); setOpen(true); };
  const openEdit = (p: Patient) => {
    setEditing(p);
    setForm({
      name: p.name,
      email: p.email ?? "",
      phone: p.phone ?? "",
      birth_date: p.birth_date ?? "",
      gender: p.gender ?? "",
      notes: p.notes ?? "",
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) return toast.error("Nome é obrigatório");
    const payload = {
      name: form.name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      birth_date: form.birth_date || null,
      gender: form.gender || null,
      notes: form.notes.trim() || null,
    };
    const res = editing
      ? await supabase.from("patients").update(payload).eq("id", editing.id)
      : await supabase.from("patients").insert(payload);
    if (res.error) return toast.error(res.error.message);
    toast.success(editing ? "Paciente atualizado" : "Paciente criado");
    setOpen(false);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "patients"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "birthdays"] }),
    ]);
  };

  const filtered = rows.filter((r) => {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    return r.name.toLowerCase().includes(s) || (r.phone ?? "").includes(s) || (r.email ?? "").toLowerCase().includes(s);
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-primary">Pacientes</h1>
          <p className="text-sm text-muted-foreground">{rows.length} cadastrados</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNew} className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
              <Plus className="mr-2 h-4 w-4" /> Novo paciente
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card">
            <DialogHeader>
              <DialogTitle className="text-primary">{editing ? "Editar paciente" : "Novo paciente"}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-3">
              <div>
                <Label className="text-primary">Nome</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-primary">Telefone</Label>
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div>
                  <Label className="text-primary">Email</Label>
                  <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-primary">Nascimento</Label>
                  <Input type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
                </div>
                <div>
                  <Label className="text-primary">Gênero</Label>
                  <Select value={form.gender || undefined} onValueChange={(v) => setForm({ ...form, gender: v as Patient["gender"] })}>
                    <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="female">Feminino</SelectItem>
                      <SelectItem value="male">Masculino</SelectItem>
                      <SelectItem value="other">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-primary">Observações</Label>
                <Textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={save} className="bg-secondary text-secondary-foreground hover:bg-secondary/90">Salvar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-card p-4">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar por nome, telefone ou email" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {isFetching && !isLoading ? (
          <p className="mb-3 text-right text-xs text-muted-foreground">Atualizando lista…</p>
        ) : null}
        {isLoading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Carregando pacientes…</p>
        ) : error ? (
          <div className="py-8 text-center">
            <p className="text-sm text-destructive">Não foi possível carregar os pacientes.</p>
            <Button variant="outline" className="mt-3" onClick={() => void refetch()}>Tentar novamente</Button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Nenhum paciente encontrado.</p>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((p) => (
              <li key={p.id}>
                <button onClick={() => openEdit(p)} className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-muted/40 px-2 rounded">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-primary">{p.name}</p>
                    <div className="mt-0.5 flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {p.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{p.phone}</span>}
                      {p.email && <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" />{p.email}</span>}
                      {p.birth_date && <span className="inline-flex items-center gap-1"><Cake className="h-3 w-3" />{format(new Date(p.birth_date), "dd/MM/yyyy")}</span>}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}