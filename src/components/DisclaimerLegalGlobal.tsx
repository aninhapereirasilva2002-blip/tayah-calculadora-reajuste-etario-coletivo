"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export default function DisclaimerLegalGlobal() {
  const [open, setOpen] = useState(false);

  return (
    <section className="border-t border-tayah-white/10 bg-tayah-black">
      <div className="container-tayah py-5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="aviso-legal-conteudo"
          className="inline-flex items-center gap-2 font-sans text-[11px] font-semibold uppercase tracking-widest text-tayah-white/60 transition-colors hover:text-tayah-white"
        >
          <span
            aria-hidden
            className="inline-block leading-none transition-transform duration-200"
            style={{ transform: open ? "rotate(90deg)" : "rotate(0deg)" }}
          >
            ▶
          </span>
          Ler aviso legal completo
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id="aviso-legal-conteudo"
              key="content"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              style={{ overflow: "hidden" }}
            >
              <p className="mt-4 max-w-3xl font-sans text-[11px] leading-relaxed text-tayah-white/55">
                Esta calculadora é estimativa preliminar baseada nas respostas
                informadas. Para planos coletivos, os valores assumem
                mensalidade média por vida e composição etária genérica do
                grupo, sem cálculo atuarial individualizado por faixa nem
                auditoria do contrato coletivo.{" "}
                <strong className="text-tayah-white/80">NÃO</strong>{" "}
                constituem parecer jurídico nem garantia de êxito perante o
                Poder Judiciário. O direito à revisão de reajuste por faixa
                etária em planos coletivos depende do cumprimento dos
                parâmetros fixados pelo STJ no Tema 1.016 (REsp
                1.715.798/RS): (i) cláusula contratual clara, ainda que em
                contrato coletivo; (ii) respeito aos limites da RN ANS
                63/2003; (iii) base atuarial concreta justificando os
                percentuais (ônus probatório da operadora); (iv) ausência de
                onerosidade excessiva. Para beneficiários com 60+ anos
                contratantes há mais de 10 anos, aplica-se o art. 15, §3º do
                Estatuto do Idoso (Lei 10.741/2003 — jurisprudência aplica
                também a planos coletivos). A análise definitiva exige
                perícia atuarial e exame do contrato coletivo, nota técnica e
                histórico de reajustes. O prazo prescricional é de 5 anos
                (Súmula 412/STJ).
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
