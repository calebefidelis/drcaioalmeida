# Redesign Painel Admin — Estilo Dentzo

Refazer o painel administrativo do Dr. Caio com o layout e funções do Dentzo, mantendo a paleta atual (navy/azul/ciano). Trabalho grande: novas tabelas, novas rotas e redesenho completo do dashboard.

## 1. Novas tabelas no backend

- **patients** — id, name, email, phone, birth_date, gender, notes, timestamps. RLS: só admin.
- **transactions** (financeiro) — id, patient_id (opcional), appointment_id (opcional), kind (`income` | `expense`), status (`pending` | `paid` | `overdue`), amount, due_date, paid_at, description, timestamps. RLS: só admin.
- **notifications** — id, kind (`payment_pending` | `payment_receivable` | `budget_pending` | `appointments_today` | `custom`), title, body, severity, read_at, meta jsonb, created_at. RLS: só admin.
- Adicionar coluna `patient_id uuid` (nullable, FK) em `appointments` para ligar consultas a pacientes existentes (mantém patient_name/phone para compatibilidade).

Cada tabela: GRANT para authenticated + service_role, RLS habilitado, policies via `has_role(auth.uid(), 'admin')`, trigger `set_updated_at` onde aplicável.

## 2. Novo sidebar

Substituir itens atuais por: **Dashboard**, **Pacientes**, **Agenda**, **Financeiro**, **Estoque** (placeholder), **Mensagens** (placeholder), **Serviços**, **Horários**. Ícones do lucide. Manter cores navy/ciano.

## 3. Novas rotas

- `/admin` — Dashboard novo (ver seção 4)
- `/admin/pacientes` — lista + criar/editar paciente
- `/admin/financeiro` — lista de transações (income/expense) + criar
- `/admin/estoque` — placeholder "Em breve"
- `/admin/mensagens` — placeholder "Em breve"
- (mantém `/admin/agenda`, `/admin/servicos`, `/admin/horarios`)

## 4. Novo Dashboard (`/admin`)

Layout em grid 3-col no desktop, 1-col no mobile, replicando Dentzo:

```text
┌──────────────────────────────────────────────────────────┐
│ Header: "Olá, Dr. Caio" + subtítulo                       │
├────────────┬───────────────────────────┬─────────────────┤
│ Ações      │ KPIs (2×2):               │ Notificações    │
│ Rápidas    │  Consultas hoje | Pac.    │  - pendentes    │
│ 2×2 grid   │  ativos | Faturamento |   │  - a receber    │
│            │  Taxa comparecimento      │  - orçamentos   │
│            ├───────────────────────────┤  - hoje         │
│ Próximo    │ Consultas da Semana       ├─────────────────┤
│ Paciente   │ (line chart, últimos 7d)  │ Aniversariantes │
│ card       │                           │                 │
├────────────┼───────────────────────────┴─────────────────┤
│ Agenda do  │ Receita x Despesa (chart)                   │
│ Dia lista  │                                             │
└────────────┴─────────────────────────────────────────────┘
```

Componentes: cards com `bg-card`, ícones em círculos com `bg-muted`, gráficos com `recharts` (line + bar), badges/pills coloridos para severidade das notificações usando as cores da paleta (secondary/primary/destructive) — sem introduzir cores novas.

Dados:
- **Consultas hoje** — count de appointments where `starts_at::date = today` e status != cancelled
- **Pacientes ativos** — count de patients
- **Faturamento mensal** — sum de transactions where kind=income, paid_at no mês corrente
- **Taxa comparecimento** — appointments completed / total do mês
- **Consultas da Semana** — group by dia (últimos 7d)
- **Próximo Paciente** — próximo appointment upcoming
- **Notificações** — top 4 de `notifications` não lidas
- **Aniversariantes** — patients com birth_date nos próximos 30 dias
- **Agenda do Dia** — lista de appointments de hoje
- **Receita x Despesa** — soma por mês (últimos 6 meses)

## 5. Páginas de suporte

- **Pacientes** — tabela com nome/telefone/aniversário/última consulta, dialog para criar/editar.
- **Financeiro** — tabela de transactions com filtros por kind/status, dialog para criar.
- **Estoque** e **Mensagens** — placeholder simples "Em breve".

## Detalhes técnicos

- Estado via `useState`/`useEffect` + client `supabase` direto (consistente com o padrão atual do projeto).
- Charts com `recharts` (já usado em `src/components/ui/chart.tsx`).
- Tokens semânticos apenas (`bg-card`, `text-primary`, `text-secondary`, `bg-muted`).
- Sem `bg-blue-500` ou hex hardcoded em componentes.
- Placeholders visuais: se uma tabela ainda estiver vazia (ex.: pacientes), os cards mostram 0/lista vazia com mensagem — nada quebra.

## Ordem de execução

1. Migration única com as 3 tabelas novas + coluna `patient_id` em appointments + policies + grants + triggers.
2. Após aprovação: novo `AdminSidebar`, novas rotas placeholders/CRUDs.
3. Redesenho de `/admin` (dashboard).
