import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { MessageSquare } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/mensagens")({
  component: MensagensPage,
});

function MensagensPage() {
  return (
    <div className="p-6">
      <h1 className="mb-4 font-serif text-3xl text-primary">Mensagens</h1>
      <Card className="flex flex-col items-center justify-center gap-3 bg-card p-16 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-muted">
          <MessageSquare className="h-6 w-6 text-secondary" />
        </div>
        <p className="font-serif text-xl text-primary">Em breve</p>
        <p className="max-w-md text-sm text-muted-foreground">
          Central de mensagens com pacientes (WhatsApp / e-mail) estará disponível em breve.
        </p>
      </Card>
    </div>
  );
}