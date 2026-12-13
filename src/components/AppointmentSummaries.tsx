import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { processNextAppointmentSummary } from "@/lib/appointment-summary.functions";
import { toast } from "sonner";

const labels: Record<string, string> = {
  pending: "Aguardando resumo", processing: "Gerando resumo…", completed: "Resumo IA",
  failed: "Resumo indisponível", unknown: "Resultado a verificar", refused: "Resumo recusado",
};

export function AppointmentSummaries() {
  const client = useQueryClient();
  const process = useServerFn(processNextAppointmentSummary);
  const query = useQuery({
    queryKey: ["admin", "appointment-summaries"],
    staleTime: 15_000, refetchInterval: 15_000,
    queryFn: async () => {
      const [jobs, pipeline] = await Promise.all([
        supabase.from("appointment_summary_jobs")
          .select("id,status,summary,error_message,created_at,appointments(patient_name,service_name,starts_at)")
          .order("created_at", { ascending: false }).limit(10),
        supabase.from("appointment_summary_pipeline").select("paused,pause_reason").eq("id", "default").single(),
      ]);
      if (jobs.error || pipeline.error) throw new Error("Não foi possível carregar os resumos.");
      return { jobs: jobs.data, pipeline: pipeline.data };
    },
  });
  const mutation = useMutation({
    mutationFn: (resume: boolean) => process({ data: { resume } }),
    onSuccess: async (result) => {
      await client.invalidateQueries({ queryKey: ["admin", "appointment-summaries"] });
      if (result.status === "empty") toast.info("Nenhum resumo pendente.");
      else if (result.status === "completed") toast.success("Resumo salvo.");
      else if (result.status === "skipped") toast.info("A fila está pausada ou já está processando um resumo.");
      else toast.error("O resumo não foi concluído. Consulte o estado no painel.");
    },
    onError: () => toast.error("Não foi possível processar o resumo. Seu agendamento continua salvo."),
  });
  const paused = query.data?.pipeline.paused ?? false;
  return (
    <section className="border-t border-border pt-6" aria-labelledby="appointment-summaries-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="appointment-summaries-heading" className="flex items-center gap-2 text-xl font-semibold text-primary">
          <Sparkles className="h-5 w-5 text-secondary" /> Novos agendamentos
        </h2>
        <Button variant="outline" className="bg-card text-primary hover:bg-secondary/10 hover:text-primary" disabled={mutation.isPending || query.isPending || query.isError}
          onClick={() => mutation.mutate(paused)}>
          {mutation.isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {mutation.isPending ? "Gerando resumo…" : paused ? "Retomar resumos" : "Gerar próximo resumo"}
        </Button>
      </div>
      {paused && <p role="alert" className="mb-4 text-sm text-destructive">{query.data?.pipeline.pause_reason}</p>}
      {query.isPending && <p role="status" className="text-sm text-muted-foreground">Carregando resumos…</p>}
      {query.isError && <div role="alert" className="text-sm text-destructive">Não foi possível carregar os resumos. <Button variant="ghost" onClick={() => query.refetch()}>Tentar novamente</Button></div>}
      {query.data?.jobs.length === 0 && <p className="text-sm text-muted-foreground">Os próximos agendamentos aparecerão aqui.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {query.data?.jobs.map((job) => (
          <article key={job.id} className="min-w-0 rounded-lg border border-border bg-card p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-primary">{job.appointments?.patient_name ?? "Agendamento"}</h3>
              <span className="text-xs font-medium text-muted-foreground">{labels[job.status] ?? job.status}</span>
            </div>
            <p className="mb-3 text-xs text-muted-foreground">{job.appointments?.service_name} · {job.appointments && new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Recife", dateStyle: "short", timeStyle: "short" }).format(new Date(job.appointments.starts_at))}</p>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-primary">{job.summary ?? job.error_message ?? (job.status === "processing" ? "Preparando o resumo dos dados enviados pelo paciente…" : "Resumo na fila de processamento.")}</p>
          </article>
        ))}
      </div>
    </section>
  );
}