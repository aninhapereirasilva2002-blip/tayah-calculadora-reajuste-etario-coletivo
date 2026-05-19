"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import CardEconomiaPotencial from "@/components/CardEconomiaPotencial";
import CardsResumo from "@/components/CardsResumo";
import LeadForm, { type LeadData } from "@/components/LeadForm";
import TabsResultado from "@/components/TabsResultado";
import WhatsAppIcon from "@/components/icons/WhatsApp";
import {
  gerarDiagnosticoReajuste,
  type DiagnosticoReajuste,
} from "@/lib/diagnostico";
import {
  calcularResultadoReajuste,
  isColetivo,
  type ResultadoReajuste,
} from "@/lib/calculo-reajuste-coletivo";
import {
  STORAGE_KEY_REAJUSTE,
  type RespostasReajuste,
} from "@/lib/types";

type Estado =
  | { status: "carregando" }
  | { status: "sem-dados" }
  | { status: "erro"; mensagem: string }
  | {
      status: "pronto";
      diagnostico: DiagnosticoReajuste;
      respostas: RespostasReajuste;
      calculo: ResultadoReajuste;
    };

const COR_SINALIZACAO = {
  critico: "border-tayah-red bg-tayah-cream-deep",
  atencao: "border-tayah-orange bg-tayah-cream",
  positivo: "border-tayah-green bg-tayah-cream",
} as const;

const ICONE_SINALIZACAO = {
  critico: "⚠️",
  atencao: "⚠",
  positivo: "✓",
} as const;

export default function ResultadoPage() {
  const [estado, setEstado] = useState<Estado>({ status: "carregando" });
  const [enviado, setEnviado] = useState<LeadData | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY_REAJUSTE);
      if (!raw) {
        setEstado({ status: "sem-dados" });
        return;
      }
      const respostas = JSON.parse(raw) as RespostasReajuste;
      const diagnostico = gerarDiagnosticoReajuste(respostas);
      const calculo = calcularResultadoReajuste(respostas);
      setEstado({ status: "pronto", diagnostico, respostas, calculo });
    } catch (err) {
      setEstado({
        status: "erro",
        mensagem:
          err instanceof Error
            ? err.message
            : "Erro ao processar suas respostas.",
      });
    }
  }, []);

  return (
    <main className="min-h-screen bg-tayah-cream">
      <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6 md:py-12">
        {estado.status === "carregando" && (
          <p className="font-sans text-sm text-tayah-text-muted">Carregando…</p>
        )}

        {estado.status === "sem-dados" && <SemDados />}
        {estado.status === "erro" && <ErroEstado mensagem={estado.mensagem} />}

        {estado.status === "pronto" && (
          <>
            <BarraAcoes />

            <div className="mt-6">
              <CardsResumo
                calculo={estado.calculo}
                nivel={estado.diagnostico.nivel}
              />
            </div>

            <div className="mt-6">
              <CardEconomiaPotencial calculo={estado.calculo} />
            </div>

            <div className="mt-6">
              <DiagnosticoPainel diagnostico={estado.diagnostico} />
            </div>

            <div className="mt-6">
              <TabsResultado calculo={estado.calculo} />
            </div>

            <div className="mt-8 print:hidden">
              {enviado ? (
                <PainelPosEnvio
                  lead={enviado}
                  diagnostico={estado.diagnostico}
                  calculo={estado.calculo}
                />
              ) : (
                <GateLead
                  diagnostico={estado.diagnostico}
                  respostas={estado.respostas}
                  calculo={estado.calculo}
                  onSuccess={(data) => setEnviado(data)}
                />
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function BarraAcoes() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
      <div className="flex flex-wrap gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-md border-2 border-tayah-border-card bg-tayah-white px-4 py-2 font-sans text-sm font-semibold text-tayah-text-muted transition-colors hover:border-tayah-text-muted hover:text-tayah-text-strong"
        >
          <span aria-hidden>←</span> Voltar
        </Link>
        <Link
          href="/calculadora"
          className="inline-flex items-center gap-2 rounded-md border-2 border-tayah-border-card bg-tayah-white px-4 py-2 font-sans text-sm font-semibold text-tayah-text-muted transition-colors hover:border-tayah-text-muted hover:text-tayah-text-strong"
        >
          <span aria-hidden>↻</span> Novo cálculo
        </Link>
      </div>
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-2 rounded-md bg-tayah-red px-4 py-2 font-sans text-sm font-semibold text-tayah-white transition-all hover:scale-[1.02] hover:bg-tayah-red-dark"
      >
        <span aria-hidden>📄</span> Gerar relatório PDF
      </button>
    </div>
  );
}

function DiagnosticoPainel({
  diagnostico,
}: {
  diagnostico: DiagnosticoReajuste;
}) {
  const corNivel =
    diagnostico.nivel === "FORTE"
      ? "text-tayah-green"
      : diagnostico.nivel === "MEDIO"
        ? "text-tayah-orange"
        : "text-tayah-red";

  return (
    <section className="rounded-2xl bg-tayah-white p-6 shadow-tayah-card md:p-10">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[1.5px] text-tayah-text-muted">
          Diagnóstico jurídico
        </p>
        <p className={`font-serif text-2xl font-bold ${corNivel}`}>
          {diagnostico.nivel}
          <span className="ml-2 font-sans text-xs font-normal text-tayah-text-muted">
            · pontuação {diagnostico.pontuacao}/100
          </span>
        </p>
      </header>

      <p className="mt-4 font-sans text-sm leading-relaxed text-tayah-text-strong md:text-base">
        {diagnostico.mensagemPrincipal}
      </p>

      {diagnostico.sinalizacoes.length > 0 && (
        <div className="mt-6 space-y-3">
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[1.5px] text-tayah-text-muted">
            Sinalizações específicas do caso
          </p>
          {diagnostico.sinalizacoes.map((s, i) => (
            <div
              key={i}
              className={`rounded-md border-l-4 p-4 ${COR_SINALIZACAO[s.tipo]}`}
            >
              <p className="font-sans text-sm leading-relaxed text-tayah-text-strong">
                <span aria-hidden className="mr-2">
                  {ICONE_SINALIZACAO[s.tipo]}
                </span>
                {s.texto}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Mini label="Perfil" valor={`${diagnostico.detalhes.pontosPerfil}/15`} />
        <Mini
          label="Grau do reajuste"
          valor={`${diagnostico.detalhes.pontosReajuste}/35`}
        />
        <Mini
          label="Dimensão"
          valor={`${diagnostico.detalhes.pontosDimensao}/20`}
        />
        <Mini
          label="Documentação"
          valor={`${diagnostico.detalhes.pontosDocumentacao}/30`}
        />
      </div>
    </section>
  );
}

function Mini({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="rounded-md border border-tayah-border-card bg-tayah-cream px-3 py-2">
      <p className="font-sans text-[10px] uppercase tracking-widest text-tayah-text-muted">
        {label}
      </p>
      <p className="mt-1 font-mono text-sm font-bold text-tayah-text-strong">
        {valor}
      </p>
    </div>
  );
}

function GateLead({
  diagnostico,
  respostas,
  calculo,
  onSuccess,
}: {
  diagnostico: DiagnosticoReajuste;
  respostas: RespostasReajuste;
  calculo: ResultadoReajuste;
  onSuccess: (data: LeadData) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl bg-tayah-white p-6 shadow-tayah-card md:p-10"
    >
      <h2 className="font-serif text-3xl text-tayah-text-strong md:text-4xl">
        Receba a análise completa por e-mail e fale com nossa equipe
      </h2>
      <p className="mt-3 max-w-2xl font-sans text-sm leading-relaxed text-tayah-text-muted md:text-base">
        Em até <strong className="text-tayah-text-strong">1 dia útil</strong>{" "}
        um advogado da equipe Tayah te retorna para avaliar o caso
        {isColetivo(calculo) ? " do grupo" : ""} e indicar os próximos passos.
      </p>

      <div className="mt-8">
        <LeadForm
          onSuccess={onSuccess}
          payloadAdicional={{
            diagnostico: {
              nivel: diagnostico.nivel,
              pontuacao: diagnostico.pontuacao,
              sinalizacoes: diagnostico.sinalizacoes,
              respostasOriginais: respostas,
            },
            calculo,
          }}
        />
      </div>
    </motion.div>
  );
}

function PainelPosEnvio({
  lead,
  diagnostico,
  calculo,
}: {
  lead: LeadData;
  diagnostico: DiagnosticoReajuste;
  calculo: ResultadoReajuste;
}) {
  const coletivo = isColetivo(calculo);
  const numero = process.env.NEXT_PUBLIC_WHATSAPP_NUMERO || "5521998917757";
  const mensagem = encodeURIComponent(
    `Olá, Tayah! Sou ${lead.nome} e acabei de usar a calculadora de Reajuste por Faixa Etária em Plano Coletivo (modo ${coletivo ? "coletivo" : "individual"} · diagnóstico ${diagnostico.nivel}). Gostaria de avançar com a análise.`
  );
  const linkWa = `https://wa.me/${numero}?text=${mensagem}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl border-2 border-tayah-red bg-tayah-cream-deep p-6 md:p-10"
    >
      <p className="font-sans text-[11px] font-semibold uppercase tracking-[2px] text-tayah-red">
        Recebido com sucesso
      </p>
      <h2 className="mt-3 font-serif text-3xl text-tayah-text-strong md:text-4xl">
        Obrigado, {lead.nome.split(" ")[0]}.
      </h2>
      <p className="mt-3 max-w-xl font-sans text-sm leading-relaxed text-tayah-text-muted md:text-base">
        Em até <strong className="text-tayah-text-strong">1 dia útil</strong>{" "}
        um advogado da Tayah vai te retornar pelo WhatsApp ou e-mail para
        apresentar os próximos passos.
      </p>

      <div className="mt-8 border-t border-tayah-red/20 pt-6">
        <p className="font-sans text-xs uppercase tracking-widest text-tayah-text-muted">
          Próximo passo recomendado
        </p>
        <p className="mt-2 font-serif text-xl text-tayah-text-strong">
          {coletivo
            ? "Auditoria do contrato coletivo e da nota técnica atuarial"
            : "Análise do contrato e do histórico de reajustes"}
        </p>
        <p className="mt-2 font-sans text-sm leading-relaxed text-tayah-text-muted">
          {coletivo
            ? "Análise do contrato coletivo, da nota técnica atuarial apresentada pela operadora (se houver) e do histórico de reajustes por faixa etária aplicados ao grupo. Em seguida, abertura de processo administrativo de revisão e, persistindo a recusa, ajuizamento com fundamento no Tema 1.016/STJ — com pedidos de revisão dos percentuais, suspensão dos reajustes futuros e restituição de valores pagos a maior (Súmula 412/STJ)."
            : "Análise do contrato do plano coletivo por adesão, da cláusula de reajuste por faixa etária e do histórico individual de reajustes. Em seguida, requerimento administrativo à operadora para revisão e, persistindo a recusa, ajuizamento com fundamento no Tema 1.016/STJ — com pedidos de revisão dos percentuais aplicados, restituição em dobro do indevido (CDC, art. 42) e suspensão dos reajustes futuros."}
        </p>
      </div>

      <a
        href={linkWa}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-8 inline-flex items-center gap-2 rounded-md bg-tayah-green px-6 py-4 font-sans text-sm font-semibold text-tayah-white transition-all duration-300 hover:translate-y-[-1px] hover:opacity-90"
      >
        <WhatsAppIcon className="h-4 w-4" />
        Falar com a equipe Tayah agora
      </a>
    </motion.div>
  );
}

function SemDados() {
  return (
    <div className="rounded-2xl border border-tayah-border-card bg-tayah-white p-8 shadow-tayah-card-sm">
      <h1 className="font-serif text-3xl text-tayah-text-strong md:text-4xl">
        Nenhuma análise encontrada
      </h1>
      <p className="mt-3 font-sans text-sm text-tayah-text-muted">
        Para ver o diagnóstico do reajuste do plano, primeiro responda às 7
        perguntas da calculadora.
      </p>
      <Link
        href="/calculadora"
        className="mt-6 inline-flex items-center gap-2 rounded-md bg-tayah-red px-6 py-3 font-sans text-sm font-semibold text-tayah-white transition-colors hover:bg-tayah-red-dark"
      >
        Ir para a calculadora <span aria-hidden>→</span>
      </Link>
    </div>
  );
}

function ErroEstado({ mensagem }: { mensagem: string }) {
  return (
    <div className="rounded-2xl border-2 border-tayah-red bg-tayah-cream-deep p-8">
      <h1 className="font-serif text-3xl text-tayah-text-strong md:text-4xl">
        Não foi possível gerar o diagnóstico
      </h1>
      <p className="mt-3 font-sans text-sm text-tayah-text-muted">{mensagem}</p>
      <Link
        href="/calculadora"
        className="mt-6 inline-flex items-center gap-2 rounded-md bg-tayah-red px-6 py-3 font-sans text-sm font-semibold text-tayah-white transition-colors hover:bg-tayah-red-dark"
      >
        Refazer calculadora <span aria-hidden>→</span>
      </Link>
    </div>
  );
}
