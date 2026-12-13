import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { bookingSummaryData, summaryInstructions, summaryOutputSchema } from "./appointment-summary";
import type { Json } from "@/integrations/supabase/types";

export async function processAppointmentSummary(id: string, token: string) {
  const lease = crypto.randomUUID();
  const { data: jobs, error: claimError } = await supabaseAdmin.rpc("claim_appointment_summary", {
    _id: id, _token: token, _lease: lease,
  });
  if (claimError) throw new Error("Não foi possível reservar o resumo.");
  const job = jobs?.[0];
  if (!job) return { status: "skipped" as const };
  let status: "completed" | "failed" | "unknown" | "refused" = "failed";
  let summary: string | null = null;
  let message: string | null = null;
  let pause: string | null = null;
  let ids: Json = {};
  let inferenceStarted = false;
  try {
    const { data: booking, error } = await supabaseAdmin.from("appointments")
      .select("patient_name,patient_phone,patient_email,notes,service_name,starts_at,ends_at")
      .eq("id", job.appointment_id).single();
    if (error || !booking) throw new Error("Agendamento não encontrado.");
    inferenceStarted = true;
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: summaryInstructions,
      input: [{ role: "user", content: bookingSummaryData(booking) }],
      reasoning: { effort: "low" },
      store: false,
      text: { format: { type: "json_schema", name: "resumo_agendamento", strict: true,
        schema: { type: "object", properties: { resumo: { type: "string" } }, required: ["resumo"], additionalProperties: false },
      } },
    }, { runId: job.id });
    ids = { runId: stream.runId ?? job.id };
    let text = "";
    let refused = false;
    let completed = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      if (event.type === "response.refusal.delta" || event.type === "response.refusal.done") refused = true;
      if (event.type === "response.completed") completed = true;
    }
    if (refused) {
      status = "refused";
      message = "A IA recusou este resumo. O agendamento foi preservado.";
      pause = message;
    } else if (!completed) {
      status = "unknown";
      message = "A geração não confirmou a conclusão. Verifique o resultado antes de tentar novamente.";
    } else {
      summary = summaryOutputSchema.parse(JSON.parse(text)).resumo;
      status = "completed";
    }
  } catch (error) {
    message = "Não foi possível gerar o resumo. O agendamento foi preservado.";
    status = inferenceStarted ? "unknown" : "failed";
    if (error instanceof GatewayError) {
      ids = { ...ids as Record<string, Json>, ...error.ids };
      status = error.outcome === "unknown" ? "unknown" : "failed";
      if (error.httpStatus === 402) pause = message = "Resumos pausados: adicione créditos de IA antes de retomar.";
      else if (error.httpStatus === 403) pause = message = "Resumos pausados: o acesso à IA foi negado. Regularize o acesso antes de retomar.";
      else if (error.httpStatus === 429) pause = message = "Resumos pausados por limite de uso. Aguarde antes de retomar.";
      else if (error.code === "configuration_error" || error.code === "authentication_error") pause = message = "Resumos pausados: verifique a configuração do AI Gateway antes de retomar.";
      console.error("Falha no resumo de agendamento", { code: error.code, httpStatus: error.httpStatus, outcome: error.outcome, ids: error.ids });
    }
  }
  // Persist output and release the lease together; unknown outcomes are never replayed automatically.
  const { data: saved, error: saveError } = await supabaseAdmin.rpc("finish_appointment_summary", {
    _id: job.id, _lease: lease, _status: status, _summary: summary,
    _error: message, _pause: pause, _ids: ids,
  });
  if (saveError || !saved) throw new Error("Não foi possível salvar o resultado do resumo.");
  return { status };
}