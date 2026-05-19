import CalendarIcon from "@/components/icons/Calendar";
import {
  formatBRL,
  isColetivo,
  type ResultadoReajuste,
} from "@/lib/calculo-reajuste-coletivo";

interface Props {
  calculo: ResultadoReajuste;
}

export default function CardEconomiaPotencial({ calculo }: Props) {
  const label = isColetivo(calculo)
    ? "Valor potencial total do grupo (10 anos)"
    : "Valor potencial total (10 anos)";

  return (
    <section
      className="rounded-2xl p-8 md:p-10"
      style={{ backgroundColor: "#D8DEE8" }}
    >
      <div className="grid grid-cols-1 gap-8 md:grid-cols-5 md:gap-6">
        <div className="md:col-span-3">
          <div className="flex items-center gap-3">
            <CalendarIcon className="h-9 w-9 text-tayah-red" />
            <p className="font-sans text-[11px] font-semibold uppercase tracking-[1.5px] text-tayah-text-muted">
              {label}
            </p>
          </div>
          <p className="mt-3 font-serif text-[40px] font-bold leading-none text-tayah-red md:text-[48px]">
            {formatBRL(calculo.totalPotencial)}
          </p>
          <p className="mt-3 font-sans text-sm leading-relaxed text-tayah-text-muted md:text-base">
            Restituição de valores pagos a maior + economia futura com revisão
          </p>
          <p className="mt-1 font-sans text-xs leading-relaxed text-tayah-text-muted">
            Restituição 5 anos:{" "}
            <strong>{formatBRL(calculo.restituicao5Anos)}</strong>
            {" · "}Economia 5 anos futuros:{" "}
            <strong>{formatBRL(calculo.economia5AnosFuturos)}</strong>
          </p>
        </div>

        <div className="md:col-span-2 md:text-right">
          <p className="font-sans text-[13px] font-semibold text-tayah-text-strong">
            Fundamento jurídico
          </p>
          <p className="mt-2 font-sans text-xs leading-relaxed text-tayah-text-muted">
            Tema 1.016/STJ — REsp 1.715.798/RS
          </p>
          <p className="mt-1 font-sans text-xs leading-relaxed text-tayah-text-muted">
            RN ANS 63/2003 + Súmula 412/STJ
          </p>
          <p className="mt-1 font-sans text-xs leading-relaxed text-tayah-text-muted">
            Lei 9.656/1998 + CDC + Estatuto do Idoso
          </p>
        </div>
      </div>
    </section>
  );
}
