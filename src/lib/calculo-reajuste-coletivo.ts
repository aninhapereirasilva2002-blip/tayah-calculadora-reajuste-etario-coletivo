// ============================================================================
// CÁLCULO DE IMPACTO — Reajuste por Faixa Etária · Planos Coletivos
// Lei 9.656/1998 + Estatuto do Idoso + RN ANS 63/2003 + Tema 1.016/STJ
// ============================================================================

import {
  FATOR_GRAU_REAJUSTE,
  MULTIPLICADOR_COMPOSICAO,
  PONTO_MEDIO_MENSALIDADE,
  PONTO_MEDIO_VIDAS,
  getModo,
  type ComposicaoEtaria,
  type RespostasReajuste,
} from "./types";

export const MESES_RESTITUICAO = 60; // 5 anos (Súmula 412/STJ)
export const MESES_ECONOMIA_FUTURA = 60; // 5 anos projetados
export const MESES_POR_ANO = 12;

// ----------------------------------------------------------------------------
// Tipos de resultado
// ----------------------------------------------------------------------------

export interface ResultadoColetivo {
  modo: "coletivo";

  // Dimensão do grupo
  numVidas: number;
  mensalidadeMedia: number;
  mensalidadeTotalMensal: number;
  mensalidadeTotalAnual: number;

  // Fator
  fatorBruto: number;
  multiplicadorComposicao: number;
  fatorEfetivo: number;

  // Diferenças
  diferencaPorVida: number;
  diferencaMensalTotal: number;
  diferencaAnualTotal: number;

  // Projeções
  restituicao5Anos: number;
  economia5AnosFuturos: number;
  totalPotencial: number;
}

export interface ResultadoIndividual {
  modo: "individual";

  mensalidade: number;
  fator: number;

  diferencaMensal: number;
  diferencaAnual: number;

  restituicao5Anos: number;
  economia5AnosFuturos: number;
  totalPotencial: number;
}

export type ResultadoReajuste = ResultadoColetivo | ResultadoIndividual;

// ----------------------------------------------------------------------------
// Funções centrais
// ----------------------------------------------------------------------------

export function calcularImpactoColetivo(args: {
  numVidas: number;
  mensalidadeMedia: number;
  fatorBruto: number;
  composicao: ComposicaoEtaria | null;
}): ResultadoColetivo {
  const multiplicador = args.composicao
    ? MULTIPLICADOR_COMPOSICAO[args.composicao]
    : 1;
  const fatorEfetivo = args.fatorBruto * multiplicador;

  const diferencaPorVida = args.mensalidadeMedia * fatorEfetivo;
  const diferencaMensalTotal = diferencaPorVida * args.numVidas;
  const diferencaAnualTotal = diferencaMensalTotal * MESES_POR_ANO;

  const restituicao5Anos = diferencaMensalTotal * MESES_RESTITUICAO;
  const economia5AnosFuturos = diferencaMensalTotal * MESES_ECONOMIA_FUTURA;
  const totalPotencial = restituicao5Anos + economia5AnosFuturos;

  const mensalidadeTotalMensal = args.mensalidadeMedia * args.numVidas;
  const mensalidadeTotalAnual = mensalidadeTotalMensal * MESES_POR_ANO;

  return {
    modo: "coletivo",
    numVidas: args.numVidas,
    mensalidadeMedia: args.mensalidadeMedia,
    mensalidadeTotalMensal,
    mensalidadeTotalAnual,
    fatorBruto: args.fatorBruto,
    multiplicadorComposicao: multiplicador,
    fatorEfetivo,
    diferencaPorVida,
    diferencaMensalTotal,
    diferencaAnualTotal,
    restituicao5Anos,
    economia5AnosFuturos,
    totalPotencial,
  };
}

export function calcularImpactoIndividual(args: {
  mensalidade: number;
  fator: number;
}): ResultadoIndividual {
  const diferencaMensal = args.mensalidade * args.fator;
  const diferencaAnual = diferencaMensal * MESES_POR_ANO;

  const restituicao5Anos = diferencaMensal * MESES_RESTITUICAO;
  const economia5AnosFuturos = diferencaMensal * MESES_ECONOMIA_FUTURA;
  const totalPotencial = restituicao5Anos + economia5AnosFuturos;

  return {
    modo: "individual",
    mensalidade: args.mensalidade,
    fator: args.fator,
    diferencaMensal,
    diferencaAnual,
    restituicao5Anos,
    economia5AnosFuturos,
    totalPotencial,
  };
}

// ----------------------------------------------------------------------------
// Orquestrador: aplica respostas → resultado
// ----------------------------------------------------------------------------

const RESULTADO_COLETIVO_ZERO: ResultadoColetivo = {
  modo: "coletivo",
  numVidas: 0,
  mensalidadeMedia: 0,
  mensalidadeTotalMensal: 0,
  mensalidadeTotalAnual: 0,
  fatorBruto: 0,
  multiplicadorComposicao: 1,
  fatorEfetivo: 0,
  diferencaPorVida: 0,
  diferencaMensalTotal: 0,
  diferencaAnualTotal: 0,
  restituicao5Anos: 0,
  economia5AnosFuturos: 0,
  totalPotencial: 0,
};

const RESULTADO_INDIVIDUAL_ZERO: ResultadoIndividual = {
  modo: "individual",
  mensalidade: 0,
  fator: 0,
  diferencaMensal: 0,
  diferencaAnual: 0,
  restituicao5Anos: 0,
  economia5AnosFuturos: 0,
  totalPotencial: 0,
};

export function calcularResultadoReajuste(
  respostas: RespostasReajuste
): ResultadoReajuste {
  const modo = getModo(respostas.perfil);

  if (!respostas.mensalidade || !respostas.grauReajuste) {
    return modo === "coletivo"
      ? RESULTADO_COLETIVO_ZERO
      : RESULTADO_INDIVIDUAL_ZERO;
  }

  const mensalidade = PONTO_MEDIO_MENSALIDADE[respostas.mensalidade];
  const fatorBruto = FATOR_GRAU_REAJUSTE[respostas.grauReajuste];

  if (modo === "coletivo") {
    if (!respostas.vidas) return RESULTADO_COLETIVO_ZERO;
    return calcularImpactoColetivo({
      numVidas: PONTO_MEDIO_VIDAS[respostas.vidas],
      mensalidadeMedia: mensalidade,
      fatorBruto,
      composicao: respostas.composicaoEtaria,
    });
  }

  return calcularImpactoIndividual({
    mensalidade,
    fator: fatorBruto,
  });
}

// ----------------------------------------------------------------------------
// Type guards (úteis nas telas de resultado)
// ----------------------------------------------------------------------------

export function isColetivo(
  resultado: ResultadoReajuste
): resultado is ResultadoColetivo {
  return resultado.modo === "coletivo";
}

export function isIndividual(
  resultado: ResultadoReajuste
): resultado is ResultadoIndividual {
  return resultado.modo === "individual";
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

export const formatBRL = (v: number): string =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const formatNumero = (v: number): string =>
  v.toLocaleString("pt-BR");

export const formatPercent = (v: number): string =>
  `${(v * 100).toFixed(0)}%`;
