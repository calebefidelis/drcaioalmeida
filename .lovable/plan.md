## Objetivo

Trazer a estrutura de agendamento do projeto "Francis Barber Suite" para a clínica odontológica do Dr. Caio Almeida, adaptando para o contexto de uma única clínica com um único profissional (não multi-loja, não multi-profissional).

## Stack / adaptações

O projeto da barbearia usa React Router + Supabase tradicional. Este projeto usa **TanStack Start + Lovable Cloud**. Vou reescrever os arquivos seguindo as convenções daqui (rotas em `src/routes/`, `createServerFn` quando precisar de service role, queries de leitura direto via cliente Supabase do browser para dados públicos).

Ativarei o **Lovable Cloud** (banco + auth) antes de começar.

## Banco de dados (simplificado)

```text
services           — serviços oferecidos (limpeza, restauração, etc.)
  id, name, description, duration_minutes, price, active, position

clinic_schedule    — horário padrão de atendimento por dia da semana
  id, weekday (0-6), start_time, end_time, active

appointments       — agendamentos
  id, service_id, patient_name, patient_phone, patient_email,
  notes, starts_at, ends_at, price_snapshot, status, created_at

user_roles         — controle de admin (padrão Lovable)
  id, user_id, role (enum: admin)
```

RLS:
- `services` e `clinic_schedule`: leitura pública (anon); escrita só admin.
- `appointments`: INSERT público (paciente cria); SELECT/UPDATE só admin. Horários ocupados expostos via VIEW pública só com `starts_at`/`ends_at` (sem PII).
- `user_roles`: leitura via função `has_role` (security definer).

Seed: 4 serviços base — Limpeza, Restauração, Clareamento, Avaliação — e horário padrão seg–sex 08:00–18:00, sáb 08:00–12:00.

## Rotas

**Públicas:**
- `/` — landing atual (já existe, mantém) + botão "Agende sua avaliação" passa a apontar para `/agendar`.
- `/agendar` — fluxo de agendamento em 4 passos: serviço → data → horário → dados do paciente → confirmação.
- `/agendamento/:id` — tela "Agendamento confirmado" com resumo + botão WhatsApp.
- `/auth` — login (email/senha) para o admin acessar o painel.

**Admin (protegidas, sob `_authenticated/`):**
- `/admin` — dashboard: próximos agendamentos do dia, total da semana.
- `/admin/agenda` — agenda completa com filtro por data, mudar status (confirmado / concluído / cancelado / falta).
- `/admin/servicos` — CRUD de serviços.
- `/admin/horarios` — editar horário padrão por dia da semana.

## Componentes / arquivos novos

```text
src/routes/
  agendar.tsx                    # fluxo público de booking (stepper)
  agendamento.$id.tsx            # tela de confirmação
  auth.tsx                       # login
  _authenticated/
    route.tsx                    # gate (integration-managed)
    admin.tsx                    # layout admin com sidebar
    admin.index.tsx              # dashboard
    admin.agenda.tsx
    admin.servicos.tsx
    admin.horarios.tsx

src/components/
  AdminSidebar.tsx
  BookingStepper.tsx             # indicador de passos

src/lib/
  booking.functions.ts           # createServerFn p/ ações privilegiadas
                                 # (criar agendamento, listar horários ocupados)
```

A landing atual (`src/routes/index.tsx`) não muda visualmente — só os CTAs "Agendar / Agende sua avaliação" passam a linkar para `/agendar` em vez do WhatsApp.

## Fluxo de agendamento (paciente)

1. **Serviço** — escolhe 1 serviço da lista.
2. **Data** — calendário, desabilita dias sem horário.
3. **Horário** — slots de 15 em 15 min dentro do horário do dia, removendo conflitos.
4. **Dados** — nome, WhatsApp, email opcional, observação. Validação Zod.
5. Confirma → grava → redireciona pra `/agendamento/:id` com resumo.

## Painel admin

- Login email/senha. Primeiro usuário cadastrado precisa receber role `admin` manualmente (instruirei como).
- Sidebar com 4 seções, layout dedicado.
- Agenda mostra cards por agendamento com ações: confirmar, marcar como concluído, cancelar, marcar falta.

## Detalhes técnicos

- Cliente Supabase do browser para leituras públicas (services, slots ocupados) e para `INSERT` em appointments — sem service role.
- `createServerFn` apenas pra operações que exigem service role (não previstas neste escopo — admin loga e usa o cliente normal com RLS de admin).
- Validação com Zod em todos os formulários.
- Datas em `date-fns` com `ptBR`.
- shadcn: Calendar, Card, Button, Input, Label, Textarea, Sidebar.

## O que NÃO vou portar

- Múltiplas lojas (`barbershops`) — clínica única.
- Múltiplos profissionais (`barbers`) — só Dr. Caio.
- Página "Minhas consultas" do paciente — paciente não precisa criar conta.
- Cadastro/signup público — só admin tem login.
