import { ReactNode } from "react";
import DollarIcon from "@/components/icons/Dollar";
import ScaleIcon from "@/components/icons/Scale";
import WarningIcon from "@/components/icons/Warning";
import {
  formatBRL,
  formatNumero,
  isColetivo,
  type ResultadoReajuste,
} from "@/lib/calculo-reajuste-coletivo";
import { type NivelDiagnostico } from "@/lib/diagnostico";

interface Props {
  calculo: ResultadoReajuste;
  nivel: NivelDiagnostico;
}

const NIVEL_LABEL: Record<NivelDiagnostico, string> = {
  FORTE: "Forte",
  MEDIO: "Médio",
  FRACO: "Fraco",
};

export default function CardsResumo({ calculo, nivel }: Props) {
  if (isColetivo(calculo)) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          label="Vidas no plano"
          icone={<ScaleIcon className="h-4 w-4" />}
          valor={formatNumero(calculo.numVidas)}
          sub="Ponto médio da faixa selecionada"
          valorClassName="text-tayah-text-strong"
        />
        <Card
          label="Mensalidade total anual"
          icone={<DollarIcon className="h-4 w-4" />}
          valor={formatBRL(calculo.mensalidadeTotalAnual)}
          sub={`${formatBRL(calculo.mensalidadeMedia)}/vida × ${formatNumero(
            calculo.numVidas
          )} × 12`}
          valorClassName="text-tayah-text-strong"
        />
        <Card
          label="Impacto anual estimado"
          icone={<WarningIcon className="h-4 w-4" />}
          valor={formatBRL(calculo.diferencaAnualTotal)}
          sub="Diferença total potencialmente cobrada a maior do grupo"
          valorClassName="text-tayah-text-value"
        />
        <Card
          label="Enquadramento"
          icone={<WarningIcon className="h-4 w-4" />}
          valor={NIVEL_LABEL[nivel]}
          sub="Diagnóstico geral do caso (Tema 1.016/STJ)"
          valorClassName="text-tayah-red"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card
        label="Mensalidade estimada"
        icone={<DollarIcon className="h-4 w-4" />}
        valor={formatBRL(calculo.mensalidade)}
        sub="Ponto médio da faixa selecionada"
        valorClassName="text-tayah-text-strong"
      />
      <Card
        label="Diferença mensal"
        icone={<DollarIcon className="h-4 w-4" />}
        valor={formatBRL(calculo.diferencaMensal)}
        sub="Valor potencialmente cobrado a maior"
        valorClassName="text-tayah-text-strong"
      />
      <Card
        label="Restituição 5 anos"
        icone={<ScaleIcon className="h-4 w-4" />}
        valor={formatBRL(calculo.restituicao5Anos)}
        sub="Soma do pretérito recuperável (Súmula 412/STJ)"
        valorClassName="text-tayah-text-value"
      />
      <Card
        label="Enquadramento"
        icone={<WarningIcon className="h-4 w-4" />}
        valor={NIVEL_LABEL[nivel]}
        sub="Diagnóstico geral do caso (Tema 1.016/STJ)"
        valorClassName="text-tayah-red"
      />
    </div>
  );
}

function Card({
  label,
  icone,
  valor,
  sub,
  valorClassName,
}: {
  label: string;
  icone: ReactNode;
  valor: string;
  sub: string;
  valorClassName: string;
}) {
  return (
    <article className="rounded-xl border border-tayah-border-card bg-tayah-white p-6 shadow-tayah-card-sm">
      <header className="flex items-center justify-between gap-2">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[1.5px] text-tayah-text-muted">
          {label}
        </p>
        <span className="text-tayah-text-muted">{icone}</span>
      </header>
      <p
        className={`mt-3 font-serif text-[26px] font-bold leading-tight md:text-[28px] ${valorClassName}`}
      >
        {valor}
      </p>
      <p className="mt-2 font-sans text-xs leading-relaxed text-tayah-text-muted">
        {sub}
      </p>
    </article>
  );
}
