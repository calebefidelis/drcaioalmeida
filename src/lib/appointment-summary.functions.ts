import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const processNextAppointmentSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ resume: z.boolean() }).strict().parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || !admin) throw new Error("Acesso restrito a administradores.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.resume) {
      const { error: resumeError } = await supabaseAdmin.from("appointment_summary_pipeline")
        .update({ paused: false, pause_reason: null, updated_at: new Date().toISOString() }).eq("id", "default");
      if (resumeError) throw new Error("Não foi possível retomar os resumos.");
    }
    const { data: jobs, error: queueError } = await supabaseAdmin.from("appointment_summary_jobs")
      .select("id,request_token").eq("status", "pending").order("created_at").limit(1);
    if (queueError) throw new Error("Não foi possível consultar a fila de resumos.");
    const job = jobs?.[0];
    if (!job) return { status: "empty" as const };
    const { processAppointmentSummary } = await import("./appointment-summary.server");
    return processAppointmentSummary(job.id, job.request_token);
  });