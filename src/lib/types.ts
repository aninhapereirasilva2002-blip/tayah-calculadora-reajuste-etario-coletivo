// ============================================================================
// SCHEMA REAJUSTE FAIXA ETÁRIA · PLANOS COLETIVOS
// Lei 9.656/1998 + CDC + Estatuto do Idoso + RN ANS 63/2003 + Tema 1.016/STJ
// ============================================================================

export type Perfil =
  | "empresa"
  | "associacao"
  | "titular-individual"
  | "funcionario-individual"
  | "outro";

export type Vidas =
  | "ate-30"
  | "31-100"
  | "101-300"
  | "301-1000"
  | "1001-3000"
  | "acima-3000";

export type Idade =
  | "ate-48"
  | "49-53"
  | "54-58"
  | "59-mais"
  | "60-mais-plano-antigo";

export type Mensalidade =
  | "ate-300"
  | "301-600"
  | "601-1000"
  | "1001-2000"
  | "2001-4000"
  | "acima-4000";

export type GrauReajuste =
  | "ate-15"
  | "16-25"
  | "26-40"
  | "41-60"
  | "61-100"
  | "acima-100"
  | "nao-identificado"
  | "sem-base-atuarial"
  | "cumulado-sinistralidade";

export type ComposicaoEtaria =
  | "jovem"
  | "equilibrado"
  | "40-55"
  | "55-mais"
  | "sem-dados";

export type TempoPlano =
  | "menos-2-anos"
  | "2-5-anos"
  | "5-10-anos"
  | "10-20-anos"
  | "mais-20-anos";

export type DocumentoContrato =
  | "contrato-completo"
  | "clausula-clara"
  | "nota-tecnica-apresentada"
  | "negociacao-coletiva-documentada"
  | "operadora-recusou-nota-tecnica"
  | "sem-clareza"
  | "reajuste-sem-comunicacao";

export type SituacaoColetiva =
  | "plano-vigente"
  | "operadora-recusou"
  | "ja-mudou-operadora"
  | "acao-individual-em-curso"
  | "liminar-descumprida-coletivo"
  | "avaliando";

export type Modo = "coletivo" | "individual";

export function getModo(perfil: Perfil | null): Modo {
  if (perfil === "empresa" || perfil === "associacao") return "coletivo";
  return "individual";
}

export interface RespostasReajuste {
  perfil: Perfil | null;
  vidas: Vidas | null;
  idade: Idade | null;
  mensalidade: Mensalidade | null;
  grauReajuste: GrauReajuste | null;
  composicaoEtaria: ComposicaoEtaria | null;
  tempoPlano: TempoPlano | null;
  documentos: DocumentoContrato[];
  situacaoColetiva: SituacaoColetiva | null;
}

export const RESPOSTAS_REAJUSTE_VAZIAS: RespostasReajuste = {
  perfil: null,
  vidas: null,
  idade: null,
  mensalidade: null,
  grauReajuste: null,
  composicaoEtaria: null,
  tempoPlano: null,
  documentos: [],
  situacaoColetiva: null,
};

export const STORAGE_KEY_REAJUSTE = "tayah:reajuste-coletivo:respostas";

// ----------------------------------------------------------------------------
// CONSTANTES DE CÁLCULO (Parte 4)
// ----------------------------------------------------------------------------

export const PONTO_MEDIO_VIDAS: Record<Vidas, number> = {
  "ate-30": 20,
  "31-100": 65,
  "101-300": 200,
  "301-1000": 650,
  "1001-3000": 2_000,
  "acima-3000": 5_000,
};

export const PONTO_MEDIO_MENSALIDADE: Record<Mensalidade, number> = {
  "ate-300": 250,
  "301-600": 450,
  "601-1000": 800,
  "1001-2000": 1_500,
  "2001-4000": 3_000,
  "acima-4000": 5_500,
};

export const FATOR_GRAU_REAJUSTE: Record<GrauReajuste, number> = {
  "ate-15": 0,
  "16-25": 0.05,
  "26-40": 0.15,
  "41-60": 0.24,
  "61-100": 0.32,
  "acima-100": 0.42,
  "nao-identificado": 0.18,
  "sem-base-atuarial": 0.3,
  "cumulado-sinistralidade": 0.28,
};

export const MULTIPLICADOR_COMPOSICAO: Record<ComposicaoEtaria, number> = {
  jovem: 0.85,
  equilibrado: 1.0,
  "40-55": 1.05,
  "55-mais": 1.2,
  "sem-dados": 1.0,
};

// ----------------------------------------------------------------------------
// LABELS (Parte 3)
// ----------------------------------------------------------------------------

export const LABEL_PERFIL: Record<Perfil, string> = {
  empresa:
    "Sou representante de empresa (RH, jurídico, financeiro) — plano empresarial",
  associacao:
    "Sou representante de associação/sindicato — plano coletivo por adesão",
  "titular-individual":
    "Sou titular individual de um plano coletivo por adesão (CNPJ via associação)",
  "funcionario-individual":
    "Sou funcionário de uma empresa e quero entender o caso (uso individual)",
  outro: "Outro perfil",
};

export const LABEL_VIDAS: Record<Vidas, string> = {
  "ate-30": "Até 30 vidas (plano coletivo pequeno)",
  "31-100": "31 a 100 vidas",
  "101-300": "101 a 300 vidas",
  "301-1000": "301 a 1.000 vidas",
  "1001-3000": "1.001 a 3.000 vidas",
  "acima-3000": "Mais de 3.000 vidas",
};

export const LABEL_IDADE: Record<Idade, string> = {
  "ate-48": "Até 48 anos",
  "49-53": "49 a 53 anos",
  "54-58": "54 a 58 anos",
  "59-mais": "59 anos ou mais",
  "60-mais-plano-antigo":
    "60 anos ou mais E plano há mais de 10 anos",
};

export const LABEL_MENSALIDADE_COLETIVA: Record<Mensalidade, string> = {
  "ate-300": "Até R$ 300/vida",
  "301-600": "R$ 301 a R$ 600/vida",
  "601-1000": "R$ 601 a R$ 1.000/vida",
  "1001-2000": "R$ 1.001 a R$ 2.000/vida",
  "2001-4000": "R$ 2.001 a R$ 4.000/vida",
  "acima-4000": "Acima de R$ 4.000/vida",
};

export const LABEL_MENSALIDADE_INDIVIDUAL: Record<Mensalidade, string> = {
  "ate-300": "Até R$ 300/mês",
  "301-600": "R$ 301 a R$ 600/mês",
  "601-1000": "R$ 601 a R$ 1.000/mês",
  "1001-2000": "R$ 1.001 a R$ 2.000/mês",
  "2001-4000": "R$ 2.001 a R$ 4.000/mês",
  "acima-4000": "Acima de R$ 4.000/mês",
};

export const LABEL_GRAU_REAJUSTE: Record<GrauReajuste, string> = {
  "ate-15": "Até 15%",
  "16-25": "16% a 25%",
  "26-40": "26% a 40%",
  "41-60": "41% a 60%",
  "61-100": "61% a 100%",
  "acima-100": "Acima de 100%",
  "nao-identificado": "Não soubemos identificar reajuste por faixa",
  "sem-base-atuarial":
    "Operadora aplicou reajuste sem base atuarial demonstrada",
  "cumulado-sinistralidade":
    "Reajuste cumulado com “sinistralidade” no mesmo ciclo",
};

export const LABEL_COMPOSICAO_ETARIA: Record<ComposicaoEtaria, string> = {
  jovem: "Maioria jovem (até 40 anos)",
  equilibrado: "Equilibrado (mix de idades)",
  "40-55": "Maioria 40-55 anos",
  "55-mais": "Maioria 55+ anos (envelhecimento avançado)",
  "sem-dados": "Não temos dados precisos",
};

export const LABEL_TEMPO_PLANO: Record<TempoPlano, string> = {
  "menos-2-anos": "Menos de 2 anos",
  "2-5-anos": "2 a 5 anos",
  "5-10-anos": "5 a 10 anos",
  "10-20-anos": "10 a 20 anos",
  "mais-20-anos": "Mais de 20 anos",
};

export const LABEL_DOCUMENTOS: Record<DocumentoContrato, string> = {
  "contrato-completo": "Temos o contrato coletivo completo em mãos",
  "clausula-clara":
    "A cláusula de reajuste por faixa está expressa e clara no contrato",
  "nota-tecnica-apresentada":
    "A operadora apresentou nota técnica atuarial justificando os percentuais",
  "negociacao-coletiva-documentada":
    "Houve negociação coletiva (estipulante x operadora) documentada",
  "operadora-recusou-nota-tecnica":
    "Já solicitamos à operadora detalhamento técnico e ela negou/demorou",
  "sem-clareza": "Não temos clareza sobre as cláusulas",
  "reajuste-sem-comunicacao": "Houve reajustes não comunicados previamente",
};

export const LABEL_SITUACAO_COLETIVA: Record<SituacaoColetiva, string> = {
  "plano-vigente": "Plano vigente, queremos avaliar revisão",
  "operadora-recusou":
    "Já questionamos a operadora e ela se recusou a rever",
  "ja-mudou-operadora":
    "Já mudamos de operadora, queremos recuperar valores pagos",
  "acao-individual-em-curso":
    "Há funcionário/beneficiário com ação individual em curso",
  "liminar-descumprida-coletivo":
    "Já temos liminar/decisão favorável e plano descumpre",
  avaliando: "Estamos avaliando antes de qualquer ação",
};

