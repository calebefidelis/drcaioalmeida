import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import logo from "@/assets/logo-caio.png";

export const Route = createFileRoute("/agendamento/$id")({
  head: () => ({ meta: [{ title: "Agendamento confirmado — Dr. Caio Almeida" }] }),
  component: Confirmed,
});

function Confirmed() {
  const { id } = Route.useParams();
  const [appt, setAppt] = useState<{ service_name: string; patient_name: string; starts_at: string; ends_at: string } | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // RLS blocks public SELECT on appointments — we re-read what's in localStorage instead.
    // Fallback: just show generic success message if not available.
    try {
      const cached = sessionStorage.getItem(`appt:${id}`);
      if (cached) setAppt(JSON.parse(cached));
    } catch {}
    setLoaded(true);
  }, [id]);

  // Save on first arrival from booking flow via referrer pattern not used — use simpler approach: re-fetch via service role would expose data.
  // We rely on the booking flow caching minimal info before navigation; if missing, just show generic confirmation.

  return (
    <main className="min-h-screen bg-muted text-primary">
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center">
        <img src={logo} alt="" width={64} height={64} className="mb-6 h-16 w-16 rounded-full bg-primary p-1" />
        <CheckCircle2 className="mb-4 h-14 w-14 text-secondary" />
        <h1 className="font-serif text-3xl">Agendamento recebido!</h1>
        <p className="mt-3 text-muted-foreground">
          Em breve a clínica entrará em contato pelo WhatsApp para confirmar.
        </p>

        {loaded && appt && (
          <Card className="mt-8 w-full bg-card p-5 text-left text-sm">
            <p className="font-semibold">{appt.service_name}</p>
            <p className="mt-1 text-muted-foreground">
              {format(new Date(appt.starts_at), "PPP 'às' HH:mm", { locale: ptBR })}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">Em nome de {appt.patient_name}</p>
          </Card>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild variant="default">
            <a href="https://wa.me/5581993963949" target="_blank" rel="noreferrer">
              <MessageCircle className="mr-2 h-4 w-4" /> Falar no WhatsApp
            </a>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Voltar ao início</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
