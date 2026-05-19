"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import ProgressBar from "@/components/ProgressBar";
import StepCard from "@/components/StepCard";
import {
  LABEL_COMPOSICAO_ETARIA,
  LABEL_DOCUMENTOS,
  LABEL_GRAU_REAJUSTE,
  LABEL_IDADE,
  LABEL_MENSALIDADE_COLETIVA,
  LABEL_MENSALIDADE_INDIVIDUAL,
  LABEL_PERFIL,
  LABEL_SITUACAO_COLETIVA,
  LABEL_TEMPO_PLANO,
  LABEL_VIDAS,
  RESPOSTAS_REAJUSTE_VAZIAS,
  STORAGE_KEY_REAJUSTE,
  getModo,
  type ComposicaoEtaria,
  type DocumentoContrato,
  type GrauReajuste,
  type Idade,
  type Mensalidade,
  type Perfil,
  type RespostasReajuste,
  type SituacaoColetiva,
  type TempoPlano,
  type Vidas,
} from "@/lib/types";

const TOTAL_PASSOS = 7;

const toOptions = <T extends string>(record: Record<T, string>) =>
  (Object.keys(record) as T[]).map((value) => ({
    value,
    label: record[value],
  }));

export default function CalculadoraPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [respostas, setRespostas] = useState<RespostasReajuste>(
    RESPOSTAS_REAJUSTE_VAZIAS
  );

  const modo = getModo(respostas.perfil);

  const podeAvancar = useMemo(() => {
    switch (step) {
      case 1:
        return respostas.perfil !== null;
      case 2:
        return modo === "coletivo"
          ? respostas.vidas !== null
          : respostas.idade !== null;
      case 3:
        return respostas.mensalidade !== null;
      case 4:
        return respostas.grauReajuste !== null;
      case 5:
        return modo === "coletivo"
          ? respostas.composicaoEtaria !== null
          : respostas.tempoPlano !== null;
      case 6:
        return respostas.documentos.length > 0;
      case 7:
        return respostas.situacaoColetiva !== null;
      default:
        return false;
    }
  }, [step, respostas, modo]);

  const avancar = () => {
    if (!podeAvancar) return;
    if (step === TOTAL_PASSOS) {
      try {
        sessionStorage.setItem(
          STORAGE_KEY_REAJUSTE,
          JSON.stringify(respostas)
        );
      } catch {
        // sessionStorage indisponível — segue assim mesmo
      }
      router.push("/resultado");
      return;
    }
    setDirection(1);
    setStep((s) => s + 1);
  };

  const voltar = () => {
    if (step === 1) return;
    setDirection(-1);
    setStep((s) => s - 1);
  };

  const slideVariants = {
    enter: (dir: 1 | -1) => ({
      x: dir === 1 ? 60 : -60,
      opacity: 0,
    }),
    center: { x: 0, opacity: 1 },
    exit: (dir: 1 | -1) => ({
      x: dir === 1 ? -60 : 60,
      opacity: 0,
    }),
  };

  return (
    <main className="min-h-screen bg-tayah-cream">
      <div className="mx-auto w-full max-w-[720px] px-4 py-8 md:px-6 md:py-16">
        <div className="rounded-2xl bg-tayah-white p-6 shadow-tayah-card md:p-12">
          <ProgressBar current={step} total={TOTAL_PASSOS} />

          <div className="relative mt-8 overflow-hidden">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={step}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: "easeOut" }}
              >
                {step === 1 && (
                  <StepCard
                    eyebrow="Passo 1 de 7 · Perfil"
                    question="Quem está fazendo essa análise?"
                    helper="A resposta define se a calculadora opera no modo COLETIVO (impacto do grupo) ou INDIVIDUAL (impacto pessoal)."
                    type="single"
                    options={toOptions(LABEL_PERFIL)}
                    value={respostas.perfil}
                    onChange={(v) =>
                      setRespostas((r) => ({
                        ...r,
                        perfil: v as Perfil,
                      }))
                    }
                  />
                )}

                {step === 2 && modo === "coletivo" && (
                  <StepCard
                    eyebrow="Passo 2 de 7 · Dimensão do plano"
                    question="Quantos beneficiários (vidas) seu plano coletivo abrange?"
                    type="single"
                    options={toOptions(LABEL_VIDAS)}
                    value={respostas.vidas}
                    onChange={(v) =>
                      setRespostas((r) => ({
                        ...r,
                        vidas: v as Vidas,
                      }))
                    }
                  />
                )}

                {step === 2 && modo === "individual" && (
                  <StepCard
                    eyebrow="Passo 2 de 7 · Idade"
                    question="Qual sua idade atual?"
                    helper="A faixa etária define os parâmetros de proteção aplicáveis (Estatuto do Idoso para 60+ com plano há mais de 10 anos)."
                    type="single"
                    options={toOptions(LABEL_IDADE)}
                    value={respostas.idade}
                    onChange={(v) =>
                      setRespostas((r) => ({
                        ...r,
                        idade: v as Idade,
                      }))
                    }
                  />
                )}

                {step === 3 && (
                  <StepCard
                    eyebrow="Passo 3 de 7 · Mensalidade"
                    question={
                      modo === "coletivo"
                        ? "Qual a mensalidade MÉDIA por vida no seu plano coletivo?"
                        : "Qual a sua mensalidade atual?"
                    }
                    helper={
                      modo === "coletivo"
                        ? "Some o custo mensal total e divida pelo número de vidas. Se não souber exatamente, escolha a faixa."
                        : "Considere o valor pago hoje à operadora."
                    }
                    type="single"
                    options={toOptions(
                      modo === "coletivo"
                        ? LABEL_MENSALIDADE_COLETIVA
                        : LABEL_MENSALIDADE_INDIVIDUAL
                    )}
                    value={respostas.mensalidade}
                    onChange={(v) =>
                      setRespostas((r) => ({
                        ...r,
                        mensalidade: v as Mensalidade,
                      }))
                    }
                  />
                )}

                {step === 4 && (
                  <StepCard
                    eyebrow="Passo 4 de 7 · Grau do reajuste"
                    question="Qual foi o maior reajuste percentual aplicado nas faixas etárias do plano?"
                    helper="Considere o reajuste a mais que o plano aplica quando o beneficiário muda de faixa (não o reajuste anual). Se não souber, escolha pela percepção."
                    type="single"
                    options={toOptions(LABEL_GRAU_REAJUSTE)}
                    value={respostas.grauReajuste}
                    onChange={(v) =>
                      setRespostas((r) => ({
                        ...r,
                        grauReajuste: v as GrauReajuste,
                      }))
                    }
                  />
                )}

                {step === 5 && modo === "coletivo" && (
                  <StepCard
                    eyebrow="Passo 5 de 7 · Composição etária"
                    question="Como é a composição etária do plano coletivo?"
                    helper="Planos com maioria 55+ tendem a sofrer impacto desproporcional nas faixas finais."
                    type="single"
                    options={toOptions(LABEL_COMPOSICAO_ETARIA)}
                    value={respostas.composicaoEtaria}
                    onChange={(v) =>
                      setRespostas((r) => ({
                        ...r,
                        composicaoEtaria: v as ComposicaoEtaria,
                      }))
                    }
                  />
                )}

                {step === 5 && modo === "individual" && (
                  <StepCard
                    eyebrow="Passo 5 de 7 · Tempo de plano"
                    question="Há quanto tempo você tem esse plano coletivo?"
                    helper="A vigência prolongada (10+ anos) combinada com idade 60+ ativa a proteção do Estatuto do Idoso."
                    type="single"
                    options={toOptions(LABEL_TEMPO_PLANO)}
                    value={respostas.tempoPlano}
                    onChange={(v) =>
                      setRespostas((r) => ({
                        ...r,
                        tempoPlano: v as TempoPlano,
                      }))
                    }
                  />
                )}

                {step === 6 && (
                  <StepCard
                    eyebrow="Passo 6 de 7 · Documentação"
                    question="Sobre o contrato do plano:"
                    helper="Marque tudo que se aplica. A nota técnica atuarial é o documento-chave do Tema 1.016/STJ."
                    type="multi"
                    options={toOptions(LABEL_DOCUMENTOS)}
                    value={respostas.documentos}
                    onChange={(v) =>
                      setRespostas((r) => ({
                        ...r,
                        documentos: v as DocumentoContrato[],
                      }))
                    }
                  />
                )}

                {step === 7 && (
                  <StepCard
                    eyebrow="Passo 7 de 7 · Situação atual"
                    question="Qual sua situação hoje?"
                    type="single"
                    options={toOptions(LABEL_SITUACAO_COLETIVA)}
                    value={respostas.situacaoColetiva}
                    onChange={(v) =>
                      setRespostas((r) => ({
                        ...r,
                        situacaoColetiva: v as SituacaoColetiva,
                      }))
                    }
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-10 flex items-center justify-between gap-3 border-t border-tayah-border-soft pt-6">
            <button
              type="button"
              onClick={voltar}
              disabled={step === 1}
              className="inline-flex items-center gap-2 rounded-md border-2 border-tayah-border-card bg-tayah-white px-5 py-3 font-sans text-sm font-semibold text-tayah-text-muted transition-colors hover:border-tayah-text-muted hover:text-tayah-text-strong disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-tayah-border-card disabled:hover:text-tayah-text-muted"
            >
              <span aria-hidden>←</span> Voltar
            </button>
            <button
              type="button"
              onClick={avancar}
              disabled={!podeAvancar}
              className="inline-flex items-center gap-2 rounded-md bg-tayah-red px-6 py-3 font-sans text-sm font-semibold text-tayah-white transition-all duration-200 hover:scale-[1.02] hover:bg-tayah-red-dark disabled:cursor-not-allowed disabled:bg-tayah-border-card disabled:text-tayah-text-muted disabled:hover:scale-100 disabled:hover:bg-tayah-border-card"
            >
              {step === TOTAL_PASSOS ? "Ver diagnóstico" : "Próximo"}
              <span aria-hidden>→</span>
            </button>
          </div>
        </div>

        <p className="mt-6 text-center font-sans text-[11px] leading-relaxed text-tayah-text-muted">
          Suas respostas ficam armazenadas apenas no seu navegador até você
          enviar os dados no final. Estimativa preliminar — não constitui
          parecer jurídico.
        </p>
      </div>
    </main>
  );
}
