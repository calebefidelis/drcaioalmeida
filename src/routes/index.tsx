import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, Heart, Stethoscope, Smile, MapPin, Phone, Instagram, Star, Users, CalendarCheck, ClipboardList, ShieldCheck, GraduationCap, Award, Clock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import BlurText from "@/components/BlurText";
import { FloatingNav, defaultNavItems } from "@/components/FloatingNav";
import { motion } from "motion/react";
import drCaio from "@/assets/dr-caio.jpg";
import logo from "@/assets/logo-caio.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dr. Caio Almeida — Sorriso confiante em Catende, sem dor nem julgamento" },
      {
        name: "description",
        content:
          "Odontologia humanizada em Catende para quem tem medo de dentista, adiou tratamento ou quer estética natural. Avaliação completa de 40 min com plano por escrito.",
      },
      { property: "og:title", content: "Dr. Caio Almeida — Sorriso confiante, sem dor nem julgamento" },
      {
        property: "og:description",
        content: "Avaliação de 40 min, plano por escrito e orçamento transparente. Mais que um dentista, um amigo.",
      },
    ],
  }),
  component: Index,
});

const WHATSAPP =
  "https://wa.me/5581993963949?text=Ol%C3%A1!%20Gostaria%20de%20marcar%20uma%20avalia%C3%A7%C3%A3o%20com%20o%20Dr.%20Caio%20Almeida.";

const services = [
  { icon: Smile, title: "Estética do sorriso", desc: "Lentes e clareamento com aparência natural — sorria em fotos sem retoque." },
  { icon: Sparkles, title: "Reabilitação oral", desc: "Volte a mastigar, falar e sorrir com segurança, mesmo após anos sem tratamento." },
  { icon: Heart, title: "Odontologia humanizada", desc: "Atendimento sem julgamento para quem tem medo ou vergonha do dentista." },
  { icon: Stethoscope, title: "Avaliação personalizada", desc: "40 minutos, plano por escrito e orçamento transparente na primeira consulta." },
];

const testimonials = [
  { quote: "Perdi o medo de dentista na primeira consulta. Dr. Caio explica tudo e nunca me apressou.", name: "Rafael M.", role: "Paciente há 2 anos" },
  { quote: "Atendi 3 gerações da minha família aqui. Cuidado de verdade, do começo ao fim.", name: "Ana P.", role: "Paciente há 5 anos" },
  { quote: "Fiz as lentes e ficou natural. Ninguém percebe — só notam que estou sorrindo mais.", name: "Juliana R.", role: "Estética do sorriso" },
];

const steps = [
  { icon: CalendarCheck, title: "1. Agende em 2 minutos", desc: "Escolha o horário online ou fale direto no WhatsApp." },
  { icon: ClipboardList, title: "2. Avaliação de 40 min", desc: "Exame completo, raio-x quando necessário e plano por escrito." },
  { icon: ShieldCheck, title: "3. Você decide, sem pressão", desc: "Orçamento transparente. Você começa quando (e se) quiser." },
];

function Index() {
  return (
    <div className="min-h-screen bg-background text-accent">
      <FloatingNav navItems={defaultNavItems} ctaLabel="Agendar avaliação" ctaTo="/agendar" />
      {/* Nav */}
      <header className="absolute top-0 left-0 right-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
          <a href="#top" className="flex items-center gap-3 text-accent">
            <img src={logo} alt="Dr. Caio Almeida" width={44} height={44} className="h-11 w-11 rounded-full bg-accent p-1" />
            <span className="font-serif text-xl tracking-wide">
              Dr. Caio <span className="text-secondary">Almeida</span>
            </span>
          </a>
          <nav className="hidden items-center gap-8 text-sm text-accent/80 md:flex">
            <a href="#sobre" className="transition-colors hover:text-accent">Sobre</a>
            <a href="#servicos" className="transition-colors hover:text-accent">Serviços</a>
            <a href="#contato" className="transition-colors hover:text-accent">Contato</a>
          </nav>
          <Button asChild variant="secondary" className="rounded-full">
            <Link to="/agendar">Agendar avaliação</Link>
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="relative overflow-hidden">
        <div
          className="absolute inset-0 -z-10"
          style={{ background: "var(--gradient-hero)" }}
          aria-hidden
        />
        <div
          className="absolute -top-40 -right-32 -z-10 h-[480px] w-[480px] rounded-full opacity-50 blur-3xl"
          style={{ background: "var(--gradient-accent)" }}
          aria-hidden
        />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-24 pt-40 md:grid-cols-2 md:pt-48">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-4 py-1.5 text-xs uppercase tracking-[0.2em] text-accent backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" /> Mais que um dentista, um amigo
            </span>
            <h1 className="mt-6 font-sans text-4xl font-bold leading-[1.05] tracking-tight text-accent sm:text-5xl md:text-6xl lg:text-7xl">
              <BlurText as="span" text="Seu sorriso confiante" className="block" />
              <BlurText as="span" text="em Catende —" className="block" delay={120} />
              <BlurText as="span" text="sem dor, sem julgamento." className="block text-secondary" delay={160} />
            </h1>
            <BlurText
              as="p"
              text="Odontologia humanizada para quem tem medo de dentista, adiou tratamento ou quer resultado estético natural. Avaliação completa em 40 minutos, com plano por escrito."
              className="mt-6 block max-w-lg text-base font-light leading-relaxed text-accent/85 sm:text-lg"
              delay={40}
            />
            <div className="mt-10 flex flex-wrap gap-4">
              <Button asChild size="lg" variant="secondary" className="rounded-full px-8 shadow-[var(--shadow-glow)]">
                <Link to="/agendar">Agendar avaliação (40 min)</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full border-accent/40 bg-transparent px-8 text-accent hover:bg-accent hover:text-primary">
                <a href={WHATSAPP} target="_blank" rel="noreferrer">Falar no WhatsApp</a>
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-accent/80 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-secondary text-secondary" /> 4,9 no Google
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-secondary" /> +1.200 pacientes atendidos
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-secondary" /> 8 anos em Catende
              </span>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] opacity-70 blur-2xl" style={{ background: "var(--gradient-accent)" }} aria-hidden />
            <img
              src={drCaio}
              alt="Dr. Caio Almeida, dentista"
              width={1024}
              height={1280}
              className="relative aspect-[4/5] w-full rounded-[2rem] object-cover shadow-[var(--shadow-soft)]"
            />
          </div>
        </div>
        <div className="wave-divider" aria-hidden>
          <svg className="elementor-shape shape-light-blue" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 100" preserveAspectRatio="none">
            <path d="M421.9,6.5c22.6-2.5,51.5,0.4,75.5,5.3c23.6,4.9,70.9,23.5,100.5,35.7c75.8,32.2,133.7,44.5,192.6,49.7 c23.6,2.1,48.7,3.5,103.4-2.5c75.8-8.5,86.1-11.5,86.1-11.5V0H0v30.3c0,0,72,32.6,158.4,20.1c39.2-5.7,64.1-16,116.6-30.6 C328.5,5.4,378.5,10.5,421.9,6.5z" fill="#bfdbfe"/>
          </svg>
          <svg className="elementor-shape shape-white" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 100" preserveAspectRatio="none">
            <path d="M421.9,6.5c22.6-2.5,51.5,0.4,75.5,5.3c23.6,4.9,70.9,23.5,100.5,35.7c75.8,32.2,133.7,44.5,192.6,49.7 c23.6,2.1,48.7,3.5,103.4-2.5c75.8-8.5,86.1-11.5,86.1-11.5V100H0V30.3c0,0,72,32.6,158.4,20.1c39.2-5.7,64.1-16,116.6-30.6 C328.5,5.4,378.5,10.5,421.9,6.5z" fill="#ffffff"/>
          </svg>
        </div>
      </section>

      {/* Prova social */}
      <section className="relative z-10 -mt-8 rounded-t-[2.5rem] bg-accent text-primary md:-mt-12 md:rounded-t-[3rem]">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-secondary sm:text-sm">Quem já sentou na cadeira</p>
              <h2 className="mt-3 font-sans text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
                <BlurText as="span" text="Confiança construída paciente por paciente" />
              </h2>
            </div>
            <div className="flex items-center gap-6 text-sm text-primary/70">
              <div className="flex items-center gap-1">
                {[0, 1, 2, 3, 4].map((i) => <Star key={i} className="h-4 w-4 fill-secondary text-secondary" />)}
                <span className="ml-2 font-semibold text-primary">4,9</span>
              </div>
              <span className="hidden sm:inline">+1.200 pacientes · 8 anos</span>
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={t.name} className="rounded-2xl border border-primary/10 bg-muted p-6">
                <div className="mb-3 flex gap-0.5">
                  {[0, 1, 2, 3, 4].map((i) => <Star key={i} className="h-4 w-4 fill-secondary text-secondary" />)}
                </div>
                <blockquote className="text-sm leading-relaxed text-primary/85 sm:text-base">"{t.quote}"</blockquote>
                <figcaption className="mt-4 text-xs text-primary/60">
                  <span className="font-semibold text-primary">{t.name}</span> · {t.role}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Sobre */}
      <section id="sobre" className="relative z-10 bg-accent text-primary">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 md:grid-cols-5">
          <div className="md:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-secondary sm:text-sm">Sobre</p>
            <h2 className="mt-3 font-sans text-3xl font-bold leading-tight tracking-tight sm:text-4xl md:text-5xl">
              <BlurText as="span" text="Conheça o Dr. Caio Almeida" />
            </h2>
          </div>
          <div className="space-y-5 text-base font-light leading-relaxed text-primary/80 sm:text-lg md:col-span-3">
            <BlurText as="p" text="Dr. Caio Almeida construiu um consultório onde cada detalhe existe para o bem-estar do paciente — do primeiro contato ao acompanhamento contínuo." delay={25} />
            <BlurText as="p" text="Une experiência clínica, tecnologia atual e escuta atenta para entender a história de cada pessoa que passa pela cadeira." delay={25} />
            <ul className="grid gap-3 pt-2 text-sm sm:text-base">
              <li className="flex items-start gap-3"><GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-secondary" /><span>Formado em Odontologia pela UPE, com atualização contínua em estética e reabilitação.</span></li>
              <li className="flex items-start gap-3"><Award className="mt-0.5 h-5 w-5 shrink-0 text-secondary" /><span>Especialização em odontologia estética e reabilitação oral.</span></li>
              <li className="flex items-start gap-3"><Clock className="mt-0.5 h-5 w-5 shrink-0 text-secondary" /><span>+8 anos de atuação em Catende — PE, com mais de 1.200 pacientes atendidos.</span></li>
            </ul>
            <BlurText as="p" text="Mais que um dentista, um amigo. É assim que ele acredita que se cuida de um sorriso: com técnica, confiança e proximidade." className="font-semibold text-primary" delay={25} />
            <div className="pt-2">
              <Button asChild variant="default" className="rounded-full">
                <Link to="/agendar">Agendar minha avaliação</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Serviços */}
      <section id="servicos" className="relative z-10 -mt-8 overflow-hidden rounded-t-[2.5rem] md:-mt-12 md:rounded-t-[3rem]" style={{ background: "var(--gradient-hero)" }}>
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -z-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
          style={{ background: "var(--gradient-accent)" }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-6xl px-6 py-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-secondary sm:text-sm">
                <span className="h-px w-8 bg-secondary/60" /> Atendimento
              </p>
              <h2 className="mt-4 font-sans text-3xl font-bold leading-[1.1] tracking-tight text-accent sm:text-4xl md:text-5xl lg:text-6xl">
                <BlurText as="span" text="Cuidado completo" className="block" />
                <BlurText as="span" text="para o seu sorriso." className="block text-secondary" delay={140} />
              </h2>
              <BlurText
                as="p"
                text="Cada especialidade pensada para devolver conforto, saúde e autoestima — do primeiro sorriso ao acompanhamento contínuo."
                className="mt-5 block max-w-xl text-base font-light leading-relaxed text-accent/75 sm:text-lg"
                delay={25}
              />
            </div>
            <Link
              to="/agendar"
              className="group hidden items-center gap-2 rounded-full border border-accent/25 bg-accent/5 px-5 py-2.5 text-sm font-medium text-accent transition-colors hover:border-secondary hover:bg-accent/10 md:inline-flex"
            >
              Ver todos os serviços
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services.map(({ icon: Icon, title, desc }, idx) => (
              <article
                key={title}
                className="group relative overflow-hidden rounded-3xl border border-accent/10 bg-accent/[0.04] p-7 backdrop-blur-xl transition-all duration-500 hover:-translate-y-1.5 hover:border-secondary/50 hover:bg-accent/[0.08] hover:shadow-[var(--shadow-glow)]"
              >
                <span
                  className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-70"
                  style={{ background: "var(--gradient-accent)" }}
                  aria-hidden
                />
                <div className="relative flex items-start justify-between">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-2xl text-accent shadow-[var(--shadow-glow)] transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3"
                    style={{ background: "var(--gradient-accent)" }}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="text-xs font-mono text-accent/40">0{idx + 1}</span>
                </div>
                <h3 className="relative mt-6 font-sans text-lg font-semibold leading-tight text-accent sm:text-xl">
                  {title}
                </h3>
                <p className="relative mt-3 text-sm font-light leading-relaxed text-accent/70">
                  {desc}
                </p>
                <div className="relative mt-6 flex items-center gap-2 text-xs font-medium text-secondary opacity-0 transition-all duration-500 group-hover:opacity-100">
                  Saiba mais <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section className="relative z-10 -mt-8 overflow-hidden rounded-t-[2.5rem] bg-accent text-primary md:-mt-12 md:rounded-t-[3rem]">
        <div
          className="pointer-events-none absolute -top-24 right-0 -z-0 h-[420px] w-[520px] rounded-full opacity-20 blur-3xl"
          style={{ background: "var(--gradient-accent)" }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-6xl px-6 py-24">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-secondary sm:text-sm">
              <span className="h-px w-8 bg-secondary/60" /> Como funciona
            </p>
            <h2 className="mt-4 font-sans text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl md:text-5xl lg:text-6xl">
              <BlurText as="span" text="Do primeiro clique" className="block" />
              <BlurText as="span" text="até seu sorriso pronto." className="block text-secondary" delay={140} />
            </h2>
            <BlurText as="p" text="Um processo simples, transparente e sem pressão — feito para quem quer entender antes de decidir." className="mt-5 block max-w-xl text-base font-light leading-relaxed text-primary/70 sm:text-lg" delay={25} />
          </div>
          <ol className="relative mt-16 grid gap-6 md:grid-cols-3">
            <div className="pointer-events-none absolute left-0 right-0 top-16 hidden h-px bg-gradient-to-r from-transparent via-secondary/30 to-transparent md:block" aria-hidden />
            {steps.map(({ icon: Icon, title, desc }, idx) => (
              <motion.li
                key={title}
                initial={{ opacity: 0, y: 40, filter: "blur(14px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.7, delay: idx * 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="group relative overflow-hidden rounded-3xl border border-primary/10 bg-muted p-8 transition-all duration-500 hover:-translate-y-1 hover:border-secondary/40 hover:shadow-[var(--shadow-soft)]"
              >
                <span
                  className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-40"
                  style={{ background: "var(--gradient-accent)" }}
                  aria-hidden
                />
                <div className="relative flex items-start justify-between">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl text-accent shadow-[var(--shadow-glow)] transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3" style={{ background: "var(--gradient-accent)" }}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="font-serif text-4xl font-bold leading-none text-primary/10 transition-colors duration-500 group-hover:text-secondary/30">
                    0{idx + 1}
                  </span>
                </div>
                <h3 className="relative mt-6 font-sans text-lg font-semibold leading-tight text-primary sm:text-xl">{title}</h3>
                <p className="relative mt-3 text-sm font-light leading-relaxed text-primary/70">{desc}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA / Contato */}
      <section id="contato" className="relative z-10 -mt-8 rounded-t-[2.5rem] rounded-b-[2.5rem] bg-accent text-primary md:-mt-12 md:rounded-t-[3rem] md:rounded-b-[3rem]">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="premium-cta shadow-[var(--shadow-soft)]">
            <div className="border-animation-container" aria-hidden />
            <div className="rotating-border" aria-hidden />
            <div className="premium-cta-inner px-8 py-14 text-accent md:px-14 md:py-20">
            <div className="grid gap-10 md:grid-cols-2 md:items-center">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-accent">
                  <Clock className="h-3.5 w-3.5" /> Vagas limitadas esta semana
                </span>
                <h2 className="font-sans text-3xl font-bold leading-tight tracking-tight sm:text-4xl md:text-5xl">
                  <BlurText as="span" text="Agende sua avaliação" />{" "}
                  <BlurText as="span" text="esta semana." className="text-secondary" delay={140} />
                </h2>
                <BlurText
                  as="p"
                  text="Atendemos poucos pacientes novos por semana para manter a qualidade do cuidado. Reserve sua janela agora — leva menos de 2 minutos."
                  className="mt-4 block max-w-md font-light text-accent/80"
                  delay={30}
                />
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link to="/agendar" className="aura-button">
                    <span className="shimmer-container"><span className="shimmer-gradient" /></span>
                    <span className="fundo-white" />
                    <span className="shimmer-onda" />
                    <span className="wrapper-icones">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                    <span className="texto-principal">Ver horários disponíveis</span>
                    <span className="texto-hover">Vamos começar?</span>
                    <span className="bottom-glow" />
                  </Link>
                  <Button asChild size="lg" variant="outline" className="rounded-full border-accent/40 bg-transparent px-8 text-accent hover:bg-accent hover:text-primary">
                    <a href={WHATSAPP} target="_blank" rel="noreferrer">Chamar no WhatsApp</a>
                  </Button>
                </div>
              </div>
              <ul className="space-y-4 text-accent/90">
                <li className="flex items-start gap-3">
                  <Phone className="mt-1 h-5 w-5 text-secondary" />
                  <span>(81) 99396-3949</span>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin className="mt-1 h-5 w-5 text-secondary" />
                  <span>Centro, Catende - PE, 55400-000</span>
                </li>
                <li className="flex items-start gap-3">
                  <Instagram className="mt-1 h-5 w-5 text-secondary" />
                  <span>@drcaioalmeida</span>
                </li>
              </ul>
            </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative bg-primary text-accent/80">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-3">
              <img src={logo} alt="Dr. Caio Almeida" width={44} height={44} className="h-11 w-11 rounded-full bg-accent p-1" />
              <span className="font-serif text-lg text-accent">
                Dr. Caio <span className="text-secondary">Almeida</span>
              </span>
            </div>
            <p className="mt-4 max-w-xs text-sm text-accent/70">
              Mais que um dentista, um amigo. Odontologia humanizada em Catende — PE.
            </p>
          </div>
          <div className="text-sm">
            <h3 className="font-serif text-base text-accent">Contato</h3>
            <ul className="mt-4 space-y-2 text-accent/70">
              <li>(81) 99396-3949</li>
              <li>Centro, Catende - PE, 55400-000</li>
              <li>@drcaioalmeida</li>
            </ul>
          </div>
          <div>
            <h3 className="font-serif text-base text-accent">Como chegar</h3>
            <a
              href="https://www.google.com/maps/place/Clinica+Odontologico+Dr+Caio/data=!4m2!3m1!1s0x0:0xaf7c6dd10d3d10c3?sa=X&ved=1t:2428&ictx=111"
              target="_blank"
              rel="noreferrer"
              className="mt-4 block overflow-hidden rounded-2xl border border-accent/15 shadow-[var(--shadow-soft)] transition-[var(--transition-smooth)] hover:border-secondary/60"
            >
              <iframe
                title="Clínica Odontológica Dr. Caio — Google Maps"
                src="https://www.google.com/maps?q=Clinica+Odontologico+Dr+Caio+Catende+PE&output=embed"
                width="100%"
                height="180"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="block h-44 w-full border-0"
              />
              <span className="flex items-center justify-between gap-2 bg-accent/5 px-4 py-2 text-xs text-accent/80">
                Abrir no Google Maps
                <MapPin className="h-3.5 w-3.5 text-secondary" />
              </span>
            </a>
          </div>
        </div>
        <div className="border-t border-accent/10 py-5 text-center text-xs text-accent/60">
          © {new Date().getFullYear()} Consultório Dr. Caio Almeida · Mais que um dentista, um amigo
        </div>
      </footer>
    </div>
  );
}
