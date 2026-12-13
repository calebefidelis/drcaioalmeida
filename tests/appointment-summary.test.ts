import { describe, expect, it } from "bun:test";
import { bookingSummaryData, summaryOutputSchema, summaryRequestSchema } from "../src/lib/appointment-summary";

describe("appointment summary", () => {
  it("includes the patient's submitted contact and observation, with Recife time", () => {
    const data = JSON.parse(bookingSummaryData({
      patient_name: "Paciente Teste", patient_phone: "81999990000", patient_email: "teste@example.com",
      notes: "Tenho receio do atendimento", service_name: "Avaliação",
      starts_at: "2027-01-05T12:00:00Z", ends_at: "2027-01-05T12:30:00Z",
    }));
    expect(data.paciente).toBe("Paciente Teste");
    expect(data.whatsapp).toBe("81999990000");
    expect(data.email).toBe("teste@example.com");
    expect(data.observacao_do_paciente).toBe("Tenho receio do atendimento");
    expect(data.inicio).toContain("09:00");
  });
  it("marks absent observations without inventing clinical information", () => {
    const data = JSON.parse(bookingSummaryData({ patient_name: "Teste", patient_phone: "81999990000",
      patient_email: null, notes: null, service_name: "Avaliação",
      starts_at: "2027-01-05T12:00:00Z", ends_at: "2027-01-05T12:30:00Z" }));
    expect(data.observacao_do_paciente).toBe("Não informada");
    expect(data.email).toBe("Não informado");
  });
  it("rejects external prompts in the worker request", () => {
    expect(summaryRequestSchema.safeParse({ id: crypto.randomUUID(), prompt: "external prompt" }).success).toBe(false);
  });
  it("rejects an empty AI result", () => {
    expect(summaryOutputSchema.safeParse({ resumo: "   " }).success).toBe(false);
  });
});