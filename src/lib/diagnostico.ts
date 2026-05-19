// ============================================================================
// DIAGNÓSTICO — Reajuste por Faixa Etária · Planos Coletivos · 0–100
// Lei 9.656/1998 + Estatuto do Idoso + RN ANS 63/2003 + Tema 1.016/STJ
// ============================================================================

import {
  getModo,
  type DocumentoContrato,
  type GrauReajuste,
  type Idade,
  type Perfil,
  type RespostasReajuste,
  type Vidas,
} from "./types";

export type NivelDiagnostico = "FORTE" | "MEDIO" | "FRACO";

export type TipoSinalizacao = "critico" | "atencao" | "positivo";

export interface Sinalizacao {
  tipo: TipoSinalizacao;
  texto: string;
}

export interface DiagnosticoReajuste {
  pontuacao: number;
  nivel: NivelDiagnostico;
  mensagemPrincipal: string;
  sinalizacoes: Sinalizacao[];
  detalhes: {
    pontosPerfil: number;
    pontosReajuste: number;
    pontosDimensao: number;
    pontosDocumentacao: number;
    pontuacaoBruta: number;
  };
}

// ----------------------------------------------------------------------------
// REQUISITO 1 — Perfil (peso 15)
// ----------------------------------------------------------------------------

const PONTOS_PERFIL: Record<Perfil, number> = {
  empresa: 15,
  associacao: 15,
  "titular-individual": 12,
  "funcionario-individual": 8,
  outro: 8,
};

// ----------------------------------------------------------------------------
// REQUISITO 2 — Grau do reajuste (peso 35)
// ----------------------------------------------------------------------------

const PONTOS_REAJUSTE: Record<GrauReajuste, number> = {
  "ate-15": 0,
  "16-25": 8,
  "26-40": 18,
  "41-60": 26,
  "61-100": 32,
  "acima-100": 35,
  "nao-identificado": 18,
  "sem-base-atuarial": 35,
  "cumulado-sinistralidade": 30,
};

// ----------------------------------------------------------------------------
// REQUISITO 3 — Dimensão (peso 20) — diferente para coletivo e individual
// ----------------------------------------------------------------------------

const PONTOS_VIDAS: Record<Vidas, number> = {
  "ate-30": 6,
  "31-100": 10,
  "101-300": 14,
  "301-1000": 18,
  "1001-3000": 20,
  "acima-3000": 20,
};

const PONTOS_IDADE: Record<Idade, number> = {
  "ate-48": 4,
  "49-53": 8,
  "54-58": 12,
  "59-mais": 17,
  "60-mais-plano-antigo": 20,
};

// ----------------------------------------------------------------------------
// REQUISITO 4 — Documentação contratual (peso 30, com penalidades possíveis)
// ----------------------------------------------------------------------------

const PONTOS_DOCUMENTO: Record<DocumentoContrato, number> = {
  "contrato-completo": 8,
  "clausula-clara": 3,
  "nota-tecnica-apresentada": -5,
  "negociacao-coletiva-documentada": -3,
  "operadora-recusou-nota-tecnica": 10,
  "sem-clareza": 5,
  "reajuste-sem-comunicacao": 7,
};

// Bônus condicional: ausência de nota técnica é o cenário típico do Tema 1.016
const BONUS_AUSENCIA_NOTA_TECNICA = 12;
const DOC_MAX = 30;
const DOC_MIN = -8; // teto inferior — penalidades não derrubam o caso sozinhas

// ----------------------------------------------------------------------------
// Pontuação por requisito
// ----------------------------------------------------------------------------

function pontuarPerfil(p: Perfil | null): number {
  if (!p) return 0;
  return PONTOS_PERFIL[p];
}

function pontuarReajuste(g: GrauReajuste | null): number {
  if (!g) return 0;
  return PONTOS_REAJUSTE[g];
}

function pontuarDimensao(r: RespostasReajuste): number {
  const modo = getModo(r.perfil);
  if (modo === "coletivo") {
    return r.vidas ? PONTOS_VIDAS[r.vidas] : 0;
  }
  return r.idade ? PONTOS_IDADE[r.idade] : 0;
}

function pontuarDocumentacao(docs: DocumentoContrato[]): number {
  const somaItens = docs.reduce(
    (acc, d) => acc + (PONTOS_DOCUMENTO[d] ?? 0),
    0
  );
  const bonusAusencia = docs.includes("nota-tecnica-apresentada")
    ? 0
    : BONUS_AUSENCIA_NOTA_TECNICA;
  const total = somaItens + bonusAusencia;
  return Math.max(DOC_MIN, Math.min(DOC_MAX, total));
}

// ----------------------------------------------------------------------------
// Mensagem principal por nível
// ----------------------------------------------------------------------------

function mensagemPorNivel(
  nivel: NivelDiagnostico,
  modo: "coletivo" | "individual"
): string {
  const sujeito = modo === "coletivo" ? "do grupo" : "do beneficiário";
  switch (nivel) {
    case "FORTE":
      return `Os indicadores apontam alta probabilidade de êxito na revisão do reajuste por faixa etária ${sujeito} (Tema 1.016/STJ + RN ANS 63/2003). Há fortes indícios de descumprimento dos requisitos cumulativos fixados pelo STJ — recomenda-se auditoria contratual e atuarial, com pedido de revisão administrativa e, persistindo a recusa, ajuizamento com pedido de restituição em dobro do indevidamente cobrado e suspensão dos reajustes futuros.`;
    case "MEDIO":
      return `Há indícios consistentes de abusividade no reajuste, mas com pontos de atenção — geralmente envolvem a robustez da base atuarial apresentada pela operadora ou a clareza contratual. Recomenda-se perícia atuarial e auditoria do contrato coletivo antes de qualquer medida judicial.`;
    case "FRACO":
      return `Os indicadores apontam baixa probabilidade de êxito no momento. Em regra, o caso é defensável pela operadora — porque a operadora apresentou nota técnica atuarial, há negociação coletiva documentada ou o percentual aplicado está dentro de parâmetros usualmente aceitos. Ainda assim, análise individualizada pode revelar pontos atacáveis.`;
  }
}

// ----------------------------------------------------------------------------
// Sinalizações contextuais
// ----------------------------------------------------------------------------

function gerarSinalizacoes(r: RespostasReajuste): Sinalizacao[] {
  const sin: Sinalizacao[] = [];

  // Perfil — funcionário individual de plano empresarial
  if (r.perfil === "funcionario-individual") {
    sin.push({
      tipo: "atencao",
      texto:
        "Funcionário individual de plano empresarial — o caso pode ser pessoal (Tema 952/STJ aplica supletivamente em coletivos pequenos), não necessariamente coletivo. Vale conferir se há prerrogativa contratual ou interesse coletivo do grupo.",
    });
  }

  // Reajuste sem base atuarial
  if (r.grauReajuste === "sem-base-atuarial") {
    sin.push({
      tipo: "critico",
      texto:
        "Operadora aplicou reajuste sem base atuarial demonstrada — caso típico de violação do Tema 1.016/STJ, que exige justificativa técnica concreta como ônus probatório da operadora.",
    });
  }

  // Reajuste cumulado com sinistralidade
  if (r.grauReajuste === "cumulado-sinistralidade") {
    sin.push({
      tipo: "atencao",
      texto:
        "Reajuste cumulado com “sinistralidade” no mesmo ciclo — análise crítica recomendada. Cumulação no mesmo período de competência tende a ser questionável e pode mascarar reajuste por faixa indevido.",
    });
  }

  // Documentação — operadora apresentou ou não nota técnica
  const apresentouNotaTecnica = r.documentos.includes(
    "nota-tecnica-apresentada"
  );
  if (apresentouNotaTecnica) {
    sin.push({
      tipo: "atencao",
      texto:
        "Operadora apresentou nota técnica — a defesa atuarial é forte; é preciso contrapor com perícia técnica independente para evidenciar eventuais inconsistências (faixas concentradas, premissas atuariais desviadas, fator de envelhecimento etário desproporcional).",
    });
  } else if (r.documentos.length > 0) {
    sin.push({
      tipo: "positivo",
      texto:
        "Operadora NÃO apresentou nota técnica atuarial — caso típico de violação do Tema 1.016/STJ. A ausência de prova técnica concreta dos percentuais aplicados é o vetor mais forte de abusividade.",
    });
  }

  // Operadora recusou/demorou nota técnica
  if (r.documentos.includes("operadora-recusou-nota-tecnica")) {
    sin.push({
      tipo: "positivo",
      texto:
        "Operadora recusou ou demorou para apresentar detalhamento técnico — comportamento suspeito que reforça a presunção de abusividade e a inversão do ônus da prova (CDC, art. 6º, VIII).",
    });
  }

  // Negociação coletiva documentada
  if (r.documentos.includes("negociacao-coletiva-documentada")) {
    sin.push({
      tipo: "atencao",
      texto:
        "Negociação coletiva documentada — a paridade negocial entre estipulante e operadora pode dificultar a revisão; o foco da tese deve recair sobre a base atuarial e a onerosidade excessiva sobre o beneficiário final.",
    });
  }

  // Composição etária 55+
  if (r.composicaoEtaria === "55-mais") {
    sin.push({
      tipo: "positivo",
      texto:
        "Composição etária envelhecida (55+) — impacto desproporcional sobre as faixas finais, suspeito de abuso (Estatuto do Idoso aplica-se supletivamente também a planos coletivos — Súmula 100/TJSP).",
    });
  }

  // Idade 60+ com plano antigo
  if (r.idade === "60-mais-plano-antigo") {
    sin.push({
      tipo: "positivo",
      texto:
        "Beneficiário 60+ com plano há mais de 10 anos — incide a proteção do art. 15, §3º do Estatuto do Idoso (Lei 10.741/2003), com vedação a reajustes em razão da idade. Jurisprudência aplica também a planos coletivos.",
    });
  }

  // Reajuste sem comunicação prévia
  if (r.documentos.includes("reajuste-sem-comunicacao")) {
    sin.push({
      tipo: "critico",
      texto:
        "Reajustes não comunicados previamente — violação do dever de informação (CDC, art. 6º, III). A falta de comunicação prévia formal pode invalidar o reajuste em si.",
    });
  }

  // Liminar descumprida
  if (r.situacaoColetiva === "liminar-descumprida-coletivo") {
    sin.push({
      tipo: "positivo",
      texto:
        "Liminar/decisão favorável descumprida — possível pleitear majoração das astreintes (CPC, art. 537) e, conforme o caso, bloqueio de valores junto à operadora.",
    });
  }

  // Já mudou de operadora
  if (r.situacaoColetiva === "ja-mudou-operadora") {
    sin.push({
      tipo: "atencao",
      texto:
        "Plano já migrou de operadora — a pretensão de restituição persiste dentro do prazo prescricional de 5 anos (Súmula 412/STJ), contado de cada parcela paga a maior.",
    });
  }

  return sin;
}

// ----------------------------------------------------------------------------
// Função pública
// ----------------------------------------------------------------------------

export function gerarDiagnosticoReajuste(
  r: RespostasReajuste
): DiagnosticoReajuste {
  if (
    !r.perfil ||
    !r.mensalidade ||
    !r.grauReajuste ||
    !r.situacaoColetiva
  ) {
    throw new Error("Respostas incompletas — não é possível gerar diagnóstico.");
  }

  const modo = getModo(r.perfil);

  const pontosPerfil = pontuarPerfil(r.perfil);
  const pontosReajuste = pontuarReajuste(r.grauReajuste);
  const pontosDimensao = pontuarDimensao(r);
  const pontosDocumentacao = pontuarDocumentacao(r.documentos);

  const pontuacaoBruta =
    pontosPerfil + pontosReajuste + pontosDimensao + pontosDocumentacao;
  const pontuacao = Math.max(0, Math.min(100, pontuacaoBruta));

  const nivel: NivelDiagnostico =
    pontuacao >= 70 ? "FORTE" : pontuacao >= 40 ? "MEDIO" : "FRACO";

  const mensagemPrincipal = mensagemPorNivel(nivel, modo);
  const sinalizacoes = gerarSinalizacoes(r);

  return {
    pontuacao,
    nivel,
    mensagemPrincipal,
    sinalizacoes,
    detalhes: {
      pontosPerfil,
      pontosReajuste,
      pontosDimensao,
      pontosDocumentacao,
      pontuacaoBruta,
    },
  };
}
