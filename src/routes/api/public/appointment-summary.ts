import { createFileRoute } from "@tanstack/react-router";
import { summaryRequestSchema, summaryTokenSchema } from "@/lib/appointment-summary";

export const Route = createFileRoute("/api/public/appointment-summary")({
  server: { handlers: { POST: async ({ request }) => {
    const token = summaryTokenSchema.safeParse(request.headers.get("Authorization")?.replace(/^Bearer /, ""));
    if (!token.success) return new Response(null, { status: 401 });
    if (Number(request.headers.get("content-length")) > 1024) return new Response(null, { status: 413 });
    let input: unknown;
    try { input = JSON.parse(await request.text()); } catch { return new Response(null, { status: 400 }); }
    const parsed = summaryRequestSchema.safeParse(input);
    if (!parsed.success) return new Response(null, { status: 400 });
    // The DB atomically verifies this job's secret capability before any private data or inference is accessed.
    const { processAppointmentSummary } = await import("@/lib/appointment-summary.server");
    try {
      const result = await processAppointmentSummary(parsed.data.id, token.data);
      return Response.json(result, { headers: { "Cache-Control": "no-store" } });
    } catch {
      return Response.json({ error: "Não foi possível processar o resumo." }, { status: 500 });
    }
  } } },
});