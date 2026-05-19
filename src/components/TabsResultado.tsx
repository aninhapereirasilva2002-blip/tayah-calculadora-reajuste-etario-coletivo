"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  formatBRL,
  formatNumero,
  formatPercent,
  isColetivo,
  type ResultadoColetivo,
  type ResultadoIndividual,
  type ResultadoReajuste,
} from "@/lib/calculo-reajuste-coletivo";

interface Props {
  calculo: ResultadoReajuste;
}

type Tab = "composicao" | "memoria";

interface LinhaComposicao {
  rotulo: string;
  valor: string;
  destaque?: boolean;
}

export default function TabsResultado({ calculo }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("composicao");

  return (
    <section className="overflow-hidden rounded-2xl bg-tayah-white shadow-tayah-card">
      <div className="flex">
        <TabButton
          label="Composição do Valor"
          active={activeTab === "composicao"}
          onClick={() => setActiveTab("composicao")}
        />
        <TabButton
          label="Memória de Cálculo"
          active={activeTab === "memoria"}
          onClick={() => setActiveTab("memoria")}
        />
      </div>

      <div className="p-5 md:p-8">
        <AnimatePresence mode="wait">
          {activeTab === "composicao" ? (
            <motion.div
              key="composicao"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <ComposicaoContent calculo={calculo} />
            </motion.div>
          ) : (
            <motion.div
              key="memoria"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <MemoriaContent calculo={calculo} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

function TabButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex-1 border-b-[3px] px-3 py-4 font-sans text-xs transition-colors md:text-sm ${
        active
          ? "border-tayah-red bg-tayah-white font-semibold text-tayah-text-strong"
          : "border-transparent bg-tayah-cream text-tayah-text-muted hover:bg-tayah-cream-deep"
      }`}
    >
      {label}
    </button>
  );
}

// ----------------------------------------------------------------------------
// Composição
// ----------------------------------------------------------------------------

function ComposicaoContent({ calculo }: { calculo: ResultadoReajuste }) {
  if (isColetivo(calculo)) {
    return <ComposicaoColetivo calculo={calculo} />;
  }
  return <ComposicaoIndividual calculo={calculo} />;
}

function ComposicaoColetivo({ calculo }: { calculo: ResultadoColetivo }) {
  const linhas: LinhaComposicao[] = [
    {
      rotulo: "Mensalidade média por vida",
      valor: formatBRL(calculo.mensalidadeMedia),
    },
    {
      rotulo: "Número de vidas estimado",
      valor: formatNumero(calculo.numVidas),
    },
    {
      rotulo: "Fator de abusividade (bruto × composição)",
      valor: `${formatPercent(calculo.fatorBruto)} × ${calculo.multiplicadorComposicao.toFixed(
        2
      )} = ${formatPercent(calculo.fatorEfetivo)}`,
    },
    {
      rotulo: "Diferença mensal por vida",
      valor: formatBRL(calculo.diferencaPorVida),
    },
    {
      rotulo: "Diferença mensal TOTAL (× vidas)",
      valor: formatBRL(calculo.diferencaMensalTotal),
    },
    {
      rotulo: "Diferença anual TOTAL",
      valor: formatBRL(calculo.diferencaAnualTotal),
    },
    {
      rotulo: "Restituição 5 anos (Súmula 412/STJ)",
      valor: formatBRL(calculo.restituicao5Anos),
    },
    {
      rotulo: "Economia 5 anos futuros",
      valor: formatBRL(calculo.economia5AnosFuturos),
    },
    {
      rotulo: "TOTAL POTENCIAL DO GRUPO (10 anos)",
      valor: formatBRL(calculo.totalPotencial),
      destaque: true,
    },
  ];

  return (
    <TabelaComposicao
      titulo="Composição do Valor — Grupo"
      subtitulo="Diferença por vida × número de vidas · projeção 10 anos"
      linhas={linhas}
      total={calculo.totalPotencial}
    />
  );
}

function ComposicaoIndividual({ calculo }: { calculo: ResultadoIndividual }) {
  const linhas: LinhaComposicao[] = [
    {
      rotulo: "Mensalidade estimada",
      valor: formatBRL(calculo.mensalidade),
    },
    {
      rotulo: "Fator de abusividade aplicado",
      valor: formatPercent(calculo.fator),
    },
    {
      rotulo: "Diferença mensal",
      valor: formatBRL(calculo.diferencaMensal),
    },
    {
      rotulo: "Diferença anual",
      valor: formatBRL(calculo.diferencaAnual),
    },
    {
      rotulo: "Restituição 5 anos (Súmula 412/STJ)",
      valor: formatBRL(calculo.restituicao5Anos),
    },
    {
      rotulo: "Economia 5 anos futuros",
      valor: formatBRL(calculo.economia5AnosFuturos),
    },
    {
      rotulo: "TOTAL POTENCIAL (10 anos)",
      valor: formatBRL(calculo.totalPotencial),
      destaque: true,
    },
  ];

  return (
    <TabelaComposicao
      titulo="Composição do Valor — Beneficiário"
      subtitulo="Diferença mensal × projeção 10 anos (Súmula 412/STJ)"
      linhas={linhas}
      total={calculo.totalPotencial}
    />
  );
}

function TabelaComposicao({
  titulo,
  subtitulo,
  linhas,
  total,
}: {
  titulo: string;
  subtitulo: string;
  linhas: LinhaComposicao[];
  total: number;
}) {
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-2xl text-tayah-text-strong">
            {titulo}
          </h3>
          <p className="mt-1 font-sans text-[13px] text-tayah-text-muted">
            {subtitulo}
          </p>
        </div>
        <span className="inline-flex items-center rounded-md bg-tayah-red px-3.5 py-2 font-sans text-[11px] font-bold uppercase tracking-wider text-tayah-white">
          Total potencial: {formatBRL(total)}
        </span>
      </div>

      <p className="mb-2 font-sans text-[11px] italic text-tayah-text-muted md:hidden">
        Deslize horizontalmente para ver toda a tabela →
      </p>

      <div className="overflow-x-auto rounded-lg border border-tayah-border-soft">
        <table className="w-full min-w-[520px] border-collapse text-left font-sans text-[13px]">
          <thead>
            <tr style={{ backgroundColor: "#8A2A2B" }}>
              <Th>Componente</Th>
              <Th align="right">Valor</Th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l, i) =>
              l.destaque ? (
                <tr
                  key={l.rotulo}
                  className="border-t border-tayah-border-soft"
                  style={{ backgroundColor: "#D8DEE8" }}
                >
                  <td className="px-3.5 py-4 font-bold uppercase tracking-widest text-[11px] text-tayah-red">
                    {l.rotulo}
                  </td>
                  <td className="px-3.5 py-4 text-right font-mono font-bold text-tayah-red">
                    {l.valor}
                  </td>
                </tr>
              ) : (
                <tr
                  key={l.rotulo}
                  className="border-t border-tayah-border-soft"
                  style={{
                    backgroundColor: i % 2 === 0 ? "#FFFFFF" : "#EBEEF3",
                  }}
                >
                  <td className="px-3.5 py-3.5 font-semibold text-tayah-text-strong">
                    {l.rotulo}
                  </td>
                  <td className="px-3.5 py-3.5 text-right font-mono text-tayah-text-strong">
                    {l.valor}
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-3 font-sans text-xs italic text-tayah-text-muted">
        Os valores assumem mensalidade média estável no período, sem cálculo
        atuarial individualizado por faixa nem auditoria do contrato. Não
        consideram índices oficiais de correção monetária, juros legais nem
        eventual restituição em dobro (CDC, art. 42, parágrafo único).
      </p>
    </div>
  );
}

function Th({
  children,
  align,
}: {
  children: React.ReactNode;
  align?: "left" | "right" | "center";
}) {
  const alignClass =
    align === "right"
      ? "text-right"
      : align === "center"
        ? "text-center"
        : "text-left";
  return (
    <th
      className={`px-3.5 py-3 font-semibold uppercase tracking-wider text-[11px] text-tayah-white ${alignClass}`}
    >
      {children}
    </th>
  );
}

// ----------------------------------------------------------------------------
// Memória de cálculo
// ----------------------------------------------------------------------------

function MemoriaContent({ calculo }: { calculo: ResultadoReajuste }) {
  if (isColetivo(calculo)) {
    return <MemoriaColetivo calculo={calculo} />;
  }
  return <MemoriaIndividual calculo={calculo} />;
}

function MemoriaColetivo({ calculo: c }: { calculo: ResultadoColetivo }) {
  return (
    <div className="space-y-4">
      <PassoCard titulo="Passo 1 — Identificação do perfil e dimensão do plano">
        {`Modo de cálculo:              COLETIVO (grupo)
Número de vidas estimado:     ${formatNumero(c.numVidas)} beneficiários
Mensalidade média por vida:   ${formatBRL(c.mensalidadeMedia)}

Mensalidade total mensal:     ${formatBRL(c.mensalidadeTotalMensal)}
  (${formatBRL(c.mensalidadeMedia)} × ${formatNumero(c.numVidas)} vidas)
Mensalidade total anual:      ${formatBRL(c.mensalidadeTotalAnual)}

(Ponto médio das faixas selecionadas nos passos 2 e 3.)`}
      </PassoCard>

      <PassoCard titulo="Passo 2 — Análise do grau de abusividade do reajuste">
        {`Fator bruto (Passo 4):          ${formatPercent(c.fatorBruto)}
Multiplicador composição:       × ${c.multiplicadorComposicao.toFixed(2)}
                                ─────────
Fator efetivo aplicado:         ${formatPercent(c.fatorEfetivo)}

Critério: Tema 1.016/STJ — reajuste por faixa etária em planos
coletivos só é válido com (i) cláusula clara, (ii) limites da
RN ANS 63/2003, (iii) base atuarial concreta justificando os
percentuais (ônus probatório da operadora) e (iv) ausência de
onerosidade excessiva.

Composição etária impacta o fator porque planos com maioria 55+
sofrem peso desproporcional nas faixas finais — vetor clássico
de abuso reconhecido pela jurisprudência.`}
      </PassoCard>

      <PassoCard titulo="Passo 3 — Cálculo do impacto (por vida e total)">
        {`Diferença por vida:           ${formatBRL(c.diferencaPorVida)}
  = ${formatBRL(c.mensalidadeMedia)} × ${formatPercent(c.fatorEfetivo)}

Diferença mensal TOTAL:       ${formatBRL(c.diferencaMensalTotal)}
  = ${formatBRL(c.diferencaPorVida)} × ${formatNumero(c.numVidas)} vidas

Diferença anual TOTAL:        ${formatBRL(c.diferencaAnualTotal)}
  = ${formatBRL(c.diferencaMensalTotal)} × 12 meses

Esta é a estimativa do valor pago a maior pelo grupo, ano a ano,
com base nos parâmetros informados.`}
      </PassoCard>

      <PassoCard titulo="Passo 4 — Projeção de restituição + economia futura">
        {`RESTITUIÇÃO PRETÉRITA (5 anos · Súmula 412/STJ):
  ${formatBRL(c.diferencaMensalTotal)} × 60 meses
  = ${formatBRL(c.restituicao5Anos)}

ECONOMIA FUTURA (5 anos projetados):
  ${formatBRL(c.diferencaMensalTotal)} × 60 meses
  = ${formatBRL(c.economia5AnosFuturos)}

TOTAL POTENCIAL (janela de 10 anos):
  ${formatBRL(c.restituicao5Anos)} + ${formatBRL(c.economia5AnosFuturos)}
  = ${formatBRL(c.totalPotencial)}

Fundamento: prazo prescricional de 5 anos (Súmula 412/STJ) para
restituição de cobranças indevidas; projeção futura assume
manutenção do contrato pelos próximos 5 anos sem revisão.`}
      </PassoCard>

      <NotaTecnica />
    </div>
  );
}

function MemoriaIndividual({ calculo: c }: { calculo: ResultadoIndividual }) {
  return (
    <div className="space-y-4">
      <PassoCard titulo="Passo 1 — Identificação do perfil e dimensão do caso">
        {`Modo de cálculo:              INDIVIDUAL (beneficiário)
Mensalidade estimada:         ${formatBRL(c.mensalidade)}

(Ponto médio da faixa de mensalidade selecionada no Passo 3
da calculadora.)`}
      </PassoCard>

      <PassoCard titulo="Passo 2 — Análise do grau de abusividade do reajuste">
        {`Fator de abusividade aplicado:  ${formatPercent(c.fator)}

Critério: Tema 1.016/STJ — reajuste por faixa etária em planos
coletivos só é válido com (i) cláusula clara, (ii) limites da
RN ANS 63/2003, (iii) base atuarial concreta justificando os
percentuais e (iv) ausência de onerosidade excessiva.

Em planos coletivos, presume-se paridade negocial entre
estipulante e operadora — por isso os fatores aplicados ao
beneficiário individual são levemente menores que os do
reajuste em planos pessoa-física, mas ainda assim mantêm
proteção contra abusividade desproporcional.`}
      </PassoCard>

      <PassoCard titulo="Passo 3 — Cálculo do impacto mensal e anual">
        {`Diferença mensal:             ${formatBRL(c.diferencaMensal)}
  = ${formatBRL(c.mensalidade)} × ${formatPercent(c.fator)}

Diferença anual:              ${formatBRL(c.diferencaAnual)}
  = ${formatBRL(c.diferencaMensal)} × 12 meses

Esta é a estimativa do valor pago a maior pelo beneficiário,
ano a ano, com base nos parâmetros informados.`}
      </PassoCard>

      <PassoCard titulo="Passo 4 — Projeção de restituição + economia futura">
        {`RESTITUIÇÃO PRETÉRITA (5 anos · Súmula 412/STJ):
  ${formatBRL(c.diferencaMensal)} × 60 meses
  = ${formatBRL(c.restituicao5Anos)}

ECONOMIA FUTURA (5 anos projetados):
  ${formatBRL(c.diferencaMensal)} × 60 meses
  = ${formatBRL(c.economia5AnosFuturos)}

TOTAL POTENCIAL (janela de 10 anos):
  ${formatBRL(c.restituicao5Anos)} + ${formatBRL(c.economia5AnosFuturos)}
  = ${formatBRL(c.totalPotencial)}

Fundamento: prazo prescricional de 5 anos (Súmula 412/STJ) para
restituição de cobranças indevidas; projeção futura assume
manutenção do contrato pelos próximos 5 anos sem revisão.`}
      </PassoCard>

      <NotaTecnica />
    </div>
  );
}

function PassoCard({
  titulo,
  children,
}: {
  titulo: string;
  children: string;
}) {
  return (
    <div className="rounded-lg border-l-4 border-tayah-red bg-tayah-white p-6 shadow-tayah-card-sm">
      <h4 className="font-serif text-xl font-medium text-tayah-text-strong">
        {titulo}
      </h4>
      <div
        className="mt-4 overflow-x-auto rounded-md p-4"
        style={{ backgroundColor: "#F4F6F9" }}
      >
        <pre className="whitespace-pre font-mono text-[12px] leading-relaxed text-tayah-text-strong md:text-[13px]">
          {children}
        </pre>
      </div>
    </div>
  );
}

function NotaTecnica() {
  return (
    <p className="mt-2 font-sans text-[12px] italic leading-relaxed text-tayah-text-muted">
      <strong className="not-italic">Nota técnica:</strong> Cálculos não
      consideram: (i) índices oficiais de correção monetária aplicáveis a
      planos de saúde nem juros legais a contar da citação ou de cada
      parcela; (ii) eventual restituição em dobro (CDC, art. 42, parágrafo
      único) quando comprovada má-fé; (iii) variações de mensalidade ao
      longo do tempo; (iv) cálculo atuarial individualizado por faixa, que
      requer auditoria do contrato coletivo e da nota técnica da operadora.
    </p>
  );
}
