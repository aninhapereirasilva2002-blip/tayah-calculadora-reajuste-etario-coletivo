// ============================================================================
// API LEAD — Reajuste por Faixa Etária · Planos Coletivos
// Tema 1.016/STJ + RN ANS 63/2003 + Estatuto do Idoso + Lei 9.656/98 + CDC
// ============================================================================

import { NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import {
  formatBRL,
  formatNumero,
  formatPercent,
} from "@/lib/calculo-reajuste-coletivo";
import { type NivelDiagnostico } from "@/lib/diagnostico";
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
} from "@/lib/types";

// ----------------------------------------------------------------------------
// Schemas de validação
// ----------------------------------------------------------------------------

const sinalizacaoSchema = z.object({
  tipo: z.enum(["critico", "atencao", "positivo"]),
  texto: z.string(),
});

const respostasReajusteSchema = z.object({
  perfil: z.string().nullable(),
  vidas: z.string().nullable(),
  idade: z.string().nullable(),
  mensalidade: z.string().nullable(),
  grauReajuste: z.string().nullable(),
  composicaoEtaria: z.string().nullable(),
  tempoPlano: z.string().nullable(),
  documentos: z.array(z.string()),
  situacaoColetiva: z.string().nullable(),
});

const diagnosticoPayloadSchema = z.object({
  nivel: z.enum(["FORTE", "MEDIO", "FRACO"]),
  pontuacao: z.number(),
  sinalizacoes: z.array(sinalizacaoSchema),
  respostasOriginais: respostasReajusteSchema,
});

const calculoColetivoSchema = z.object({
  modo: z.literal("coletivo"),
  numVidas: z.number(),
  mensalidadeMedia: z.number(),
  mensalidadeTotalMensal: z.number(),
  mensalidadeTotalAnual: z.number(),
  fatorBruto: z.number(),
  multiplicadorComposicao: z.number(),
  fatorEfetivo: z.number(),
  diferencaPorVida: z.number(),
  diferencaMensalTotal: z.number(),
  diferencaAnualTotal: z.number(),
  restituicao5Anos: z.number(),
  economia5AnosFuturos: z.number(),
  totalPotencial: z.number(),
});

const calculoIndividualSchema = z.object({
  modo: z.literal("individual"),
  mensalidade: z.number(),
  fator: z.number(),
  diferencaMensal: z.number(),
  diferencaAnual: z.number(),
  restituicao5Anos: z.number(),
  economia5AnosFuturos: z.number(),
  totalPotencial: z.number(),
});

const calculoSchema = z.discriminatedUnion("modo", [
  calculoColetivoSchema,
  calculoIndividualSchema,
]);

const payloadSchema = z.object({
  nome: z.string().trim().min(3),
  email: z.string().trim().email(),
  whatsapp: z.string().regex(/^\(\d{2}\)\s\d{4,5}-\d{4}$/),
  crmOuEspecialidade: z.string().trim().optional(),
  aceiteLgpd: z.literal(true),
  diagnostico: diagnosticoPayloadSchema,
  calculo: calculoSchema,
});

type Payload = z.infer<typeof payloadSchema>;
type CalculoColetivo = z.infer<typeof calculoColetivoSchema>;
type CalculoIndividual = z.infer<typeof calculoIndividualSchema>;

const NIVEL_VISUAL: Record<
  NivelDiagnostico,
  { icon: string; label: string; cor: string }
> = {
  FORTE: { icon: "🟢", label: "FORTE", cor: "#16a34a" },
  MEDIO: { icon: "🟡", label: "MÉDIO", cor: "#d97706" },
  FRACO: { icon: "⚪", label: "FRACO", cor: "#6b7280" },
};

// Categoria resumida do grau do reajuste (para assunto e cabeçalho)
const CATEGORIA_REAJUSTE: Record<string, string> = {
  "ate-15": "Baixo",
  "16-25": "Baixo",
  "26-40": "Médio",
  "41-60": "Alto",
  "61-100": "Muito alto",
  "acima-100": "Extremo",
  "nao-identificado": "Não identificado",
  "sem-base-atuarial": "Sem base atuarial",
  "cumulado-sinistralidade": "Cumulado com sinistralidade",
};

const PERFIL_RESUMIDO: Record<string, string> = {
  empresa: "Empresa / RH / Jurídico",
  associacao: "Sindicato / Associação",
  "titular-individual": "Titular individual (coletivo por adesão)",
  "funcionario-individual": "Funcionário (uso individual)",
  outro: "Outro",
};

// ----------------------------------------------------------------------------
// Handler
// ----------------------------------------------------------------------------

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Payload inválido (JSON malformado)." },
      { status: 400 }
    );
  }

  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: "Dados inválidos.",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const apiKey = process.env.RESEND_API_KEY;
  const destino = process.env.EMAIL_DESTINO;
  const naoConfigurado =
    !apiKey ||
    !destino ||
    apiKey.startsWith("PLACEHOLDER") ||
    destino.startsWith("PLACEHOLDER");

  if (naoConfigurado) {
    console.warn(
      "[/api/lead] Resend não configurado (RESEND_API_KEY / EMAIL_DESTINO ausentes)."
    );
    if (process.env.NODE_ENV !== "production") {
      console.log("[/api/lead] lead (não enviado, dev):", parsed.data);
      return NextResponse.json({ success: true, simulado: true });
    }
    return NextResponse.json(
      { success: false, error: "Serviço de email não configurado." },
      { status: 503 }
    );
  }

  try {
    const resend = new Resend(apiKey);
    const { html, assunto } = montarEmail(parsed.data);

    const result = await resend.emails.send({
      from: "Tayah Calculadora <onboarding@resend.dev>",
      to: [destino],
      replyTo: parsed.data.email,
      subject: assunto,
      html,
    });

    if (result.error) {
      console.error("[/api/lead] Resend error:", result.error);
      return NextResponse.json(
        { success: false, error: "Falha ao enviar email." },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[/api/lead] Erro inesperado:", err);
    return NextResponse.json(
      { success: false, error: "Erro inesperado ao enviar." },
      { status: 500 }
    );
  }
}

// ----------------------------------------------------------------------------
// Montagem do e-mail
// ----------------------------------------------------------------------------

function montarEmail(p: Payload): { html: string; assunto: string } {
  const niv = NIVEL_VISUAL[p.diagnostico.nivel];
  const isColetivo = p.calculo.modo === "coletivo";

  const assunto = isColetivo
    ? `🏢 Novo lead Reajuste Coletivo — ${p.nome} — ${formatNumero(
        (p.calculo as CalculoColetivo).numVidas
      )} vidas — ${niv.label}`
    : `📊 Novo lead Reajuste Coletivo Individual — ${p.nome} — ${niv.label}`;

  const dataHora = new Date().toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "long",
    timeStyle: "short",
  });

  const numeroWa = p.whatsapp.replace(/\D/g, "");
  const numeroWaIntl = numeroWa.length === 11 ? `55${numeroWa}` : numeroWa;
  const msgWa = encodeURIComponent(
    `Olá, ${p.nome.split(" ")[0]}! Aqui é da equipe Tayah Advogados — recebemos o diagnóstico da calculadora de Reajuste por Faixa Etária em Plano Coletivo (modo ${
      isColetivo ? "coletivo" : "individual"
    } · resultado ${niv.label}) e gostaríamos de conversar sobre os próximos passos.`
  );
  const linkWa = `https://wa.me/${numeroWaIntl}?text=${msgWa}`;

  const linhasRespostas = montarRespostas(p);
  const linhasContato = montarContato(p, linkWa);
  const blocoEstimativa = montarBlocoEstimativa(p);

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Novo lead — Tayah Calculadora Reajuste Coletivo</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f5f5;font-family:'Helvetica Neue',Arial,sans-serif;color:#1A1A1A;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:24px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e5e5e5;max-width:600px;width:100%;">

          <tr>
            <td style="background:#8A2A2B;padding:28px 32px;color:#ffffff;">
              <div style="font-family:Georgia,'Cormorant Garamond',serif;font-size:26px;letter-spacing:0.05em;">
                TAYAH<span style="opacity:0.65;">.</span>
              </div>
              <div style="font-size:11px;letter-spacing:0.22em;text-transform:uppercase;opacity:0.85;margin-top:4px;">
                Advogados · Calculadora Reajuste Coletivo
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:22px 32px 4px;color:#666666;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;">
              Novo lead · ${escapeHtml(dataHora)} · modo ${
                isColetivo ? "coletivo" : "individual"
              }
            </td>
          </tr>

          <tr>
            <td style="padding:12px 32px 8px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F6F9;border:1px solid #8A2A2B33;">
                <tr>
                  <td style="padding:22px 24px;">
                    <div style="font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:${niv.cor};font-weight:700;">
                      ${niv.icon} Diagnóstico ${niv.label} · pontuação ${p.diagnostico.pontuacao}/100
                    </div>
                    <div style="font-family:Georgia,'Cormorant Garamond',serif;font-size:34px;color:#8A2A2B;margin-top:8px;line-height:1.1;">
                      ${formatBRL(p.calculo.totalPotencial)}
                    </div>
                    <div style="font-size:13px;color:#666666;margin-top:4px;">
                      Valor potencial total ${
                        isColetivo ? "do grupo" : ""
                      } (10 anos) · restituição + economia futura
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:8px 32px 8px;">
              ${blocoEstimativa}
            </td>
          </tr>

          <tr>
            <td style="padding:24px 32px 8px;">
              <h2 style="font-family:Georgia,serif;font-size:18px;color:#1A1A1A;margin:0 0 14px;font-weight:600;">Dados de contato</h2>
              <table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;">
                ${linhasContato
                  .map(
                    (l) => `
                <tr>
                  <td style="padding:5px 18px 5px 0;color:#666666;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;vertical-align:top;width:140px;">${escapeHtml(
                    l.label
                  )}</td>
                  <td style="padding:5px 0;font-size:14px;vertical-align:top;">${
                    l.valorHtml
                  }</td>
                </tr>`
                  )
                  .join("")}
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:12px 32px 24px;">
              <a href="${linkWa}" style="display:inline-block;background:#16a34a;color:#ffffff;padding:14px 26px;text-decoration:none;font-weight:700;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;">
                💬 Falar com o cliente no WhatsApp
              </a>
            </td>
          </tr>

          <tr>
            <td style="padding:0 32px 8px;">
              <h2 style="font-family:Georgia,serif;font-size:18px;color:#1A1A1A;margin:24px 0 12px;border-top:1px solid #e5e5e5;padding-top:24px;font-weight:600;">Respostas da calculadora</h2>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
                ${linhasRespostas
                  .map(
                    (l) => `
                <tr>
                  <td style="padding:8px 18px 8px 0;color:#666666;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;vertical-align:top;width:170px;">${escapeHtml(
                    l.label
                  )}</td>
                  <td style="padding:8px 0;font-size:14px;vertical-align:top;color:#1A1A1A;">${escapeHtml(
                    l.valor
                  )}</td>
                </tr>`
                  )
                  .join("")}
              </table>
            </td>
          </tr>

          ${
            p.diagnostico.sinalizacoes.length > 0
              ? `
          <tr>
            <td style="padding:0 32px 24px;">
              <h2 style="font-family:Georgia,serif;font-size:18px;color:#1A1A1A;margin:24px 0 12px;border-top:1px solid #e5e5e5;padding-top:24px;font-weight:600;">Sinalizações detectadas</h2>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
                ${p.diagnostico.sinalizacoes
                  .map(
                    (s) => `
                <tr>
                  <td style="padding:7px 0;vertical-align:top;">
                    <span style="display:inline-block;background:${corPorTipo(
                      s.tipo
                    )};color:#ffffff;padding:2px 8px;font-size:10px;letter-spacing:0.15em;text-transform:uppercase;font-weight:700;margin-right:8px;">${escapeHtml(
                      labelTipoSinalizacao(s.tipo)
                    )}</span>
                    <span style="color:#1A1A1A;line-height:1.6;">${escapeHtml(
                      s.texto
                    )}</span>
                  </td>
                </tr>`
                  )
                  .join("")}
              </table>
            </td>
          </tr>`
              : ""
          }

          <tr>
            <td style="padding:28px 32px;background:#1A1A1A;color:#ffffff;">
              <div style="font-family:Georgia,serif;font-size:16px;letter-spacing:0.05em;">
                TAYAH<span style="color:#8A2A2B">.</span>
              </div>
              <div style="font-size:10px;letter-spacing:0.22em;text-transform:uppercase;opacity:0.5;margin-top:6px;">
                Calculadora Reajuste Coletivo · ${new Date().getFullYear()}
              </div>
              <div style="font-size:11px;color:#888888;margin-top:14px;line-height:1.6;">
                Email automático gerado pela calculadora de Reajuste por Faixa Etária em Planos Coletivos (Tema 1.016/STJ + RN ANS 63/2003 + Estatuto do Idoso + Lei 9.656/98 c/c CDC). Os dados informados pelo lead são declaratórios — a análise definitiva exige perícia atuarial e auditoria do contrato coletivo, nota técnica e histórico de reajustes.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { html, assunto };
}

// ----------------------------------------------------------------------------
// Bloco principal — Estimativa calculada (adapta-se ao modo)
// ----------------------------------------------------------------------------

function montarBlocoEstimativa(p: Payload): string {
  const r = p.diagnostico.respostasOriginais;
  const grauCategoria =
    r.grauReajuste && CATEGORIA_REAJUSTE[r.grauReajuste]
      ? CATEGORIA_REAJUSTE[r.grauReajuste]
      : "—";
  const perfil =
    r.perfil && PERFIL_RESUMIDO[r.perfil] ? PERFIL_RESUMIDO[r.perfil] : "—";

  const docs = r.documentos
    .map((d) => (LABEL_DOCUMENTOS as Record<string, string>)[d] || d)
    .join(" · ");

  if (p.calculo.modo === "coletivo") {
    const c = p.calculo as CalculoColetivo;
    return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F5F5;border:1px solid #e5e5e5;">
        <tr>
          <td style="padding:20px 24px;">
            <div style="font-family:Georgia,serif;font-size:16px;color:#1A1A1A;font-weight:600;margin-bottom:14px;">
              📊 Estimativa calculada · grupo
            </div>

            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
              <tr>
                <td style="padding:3px 12px 3px 0;color:#666666;">Perfil:</td>
                <td style="padding:3px 0;text-align:right;font-weight:600;color:#1A1A1A;">${escapeHtml(perfil)}</td>
              </tr>
              <tr>
                <td style="padding:3px 12px 3px 0;color:#666666;">Número de vidas:</td>
                <td style="padding:3px 0;text-align:right;font-weight:600;color:#1A1A1A;">${formatNumero(c.numVidas)}</td>
              </tr>
              <tr>
                <td style="padding:3px 12px 3px 0;color:#666666;">Mensalidade média por vida:</td>
                <td style="padding:3px 0;text-align:right;font-weight:600;color:#1A1A1A;">${formatBRL(c.mensalidadeMedia)}</td>
              </tr>
              <tr>
                <td style="padding:3px 12px 3px 0;color:#666666;">Mensalidade total mensal:</td>
                <td style="padding:3px 0;text-align:right;font-weight:600;color:#1A1A1A;">${formatBRL(c.mensalidadeTotalMensal)}</td>
              </tr>
              <tr>
                <td style="padding:3px 12px 3px 0;color:#666666;">Grau do reajuste relatado:</td>
                <td style="padding:3px 0;text-align:right;font-weight:600;color:#1A1A1A;">${escapeHtml(grauCategoria)}</td>
              </tr>
              <tr>
                <td style="padding:3px 12px 3px 0;color:#666666;">Fator efetivo aplicado:</td>
                <td style="padding:3px 0;text-align:right;font-weight:600;color:#1A1A1A;">${formatPercent(c.fatorBruto)} × ${c.multiplicadorComposicao.toFixed(2)} = ${formatPercent(c.fatorEfetivo)}</td>
              </tr>
              ${
                docs
                  ? `<tr>
                <td style="padding:8px 12px 3px 0;color:#666666;vertical-align:top;">Documentação:</td>
                <td style="padding:8px 0 3px;color:#1A1A1A;font-size:12px;line-height:1.6;">${escapeHtml(docs)}</td>
              </tr>`
                  : ""
              }
            </table>

            <div style="margin-top:16px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#1E40AF;font-weight:700;">▼ Diferença estimada</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;margin-top:4px;">
              <tr>
                <td style="padding:3px 12px 3px 18px;color:#666666;">Por vida (mensal):</td>
                <td style="padding:3px 0;text-align:right;color:#1A1A1A;">${formatBRL(c.diferencaPorVida)}</td>
              </tr>
              <tr>
                <td style="padding:3px 12px 3px 18px;color:#666666;">Total mensal (× vidas):</td>
                <td style="padding:3px 0;text-align:right;color:#1A1A1A;font-weight:700;">${formatBRL(c.diferencaMensalTotal)}</td>
              </tr>
              <tr>
                <td style="padding:3px 12px 3px 18px;color:#666666;">Total anual:</td>
                <td style="padding:3px 0;text-align:right;color:#1E40AF;font-weight:700;">${formatBRL(c.diferencaAnualTotal)}</td>
              </tr>
            </table>

            <div style="margin-top:16px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#8A2A2B;font-weight:700;">▼ Potencial total (10 anos)</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;margin-top:4px;">
              <tr>
                <td style="padding:3px 12px 3px 18px;color:#666666;">Restituição 5 anos (Súmula 412/STJ):</td>
                <td style="padding:3px 0;text-align:right;color:#1A1A1A;">${formatBRL(c.restituicao5Anos)}</td>
              </tr>
              <tr>
                <td style="padding:3px 12px 3px 18px;color:#666666;">Economia 5 anos futuros:</td>
                <td style="padding:3px 0;text-align:right;color:#1A1A1A;">${formatBRL(c.economia5AnosFuturos)}</td>
              </tr>
            </table>

            <div style="margin-top:16px;border-top:2px solid #8A2A2B;padding-top:12px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
                <tr>
                  <td style="padding:0;color:#1A1A1A;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Total potencial:</td>
                  <td style="padding:0;text-align:right;color:#8A2A2B;font-weight:700;font-size:16px;">${formatBRL(c.totalPotencial)}</td>
                </tr>
              </table>
            </div>
          </td>
        </tr>
      </table>`;
  }

  const c = p.calculo as CalculoIndividual;
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F5F5;border:1px solid #e5e5e5;">
      <tr>
        <td style="padding:20px 24px;">
          <div style="font-family:Georgia,serif;font-size:16px;color:#1A1A1A;font-weight:600;margin-bottom:14px;">
            📊 Estimativa calculada · beneficiário individual
          </div>

          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
            <tr>
              <td style="padding:3px 12px 3px 0;color:#666666;">Perfil:</td>
              <td style="padding:3px 0;text-align:right;font-weight:600;color:#1A1A1A;">${escapeHtml(perfil)}</td>
            </tr>
            <tr>
              <td style="padding:3px 12px 3px 0;color:#666666;">Mensalidade estimada:</td>
              <td style="padding:3px 0;text-align:right;font-weight:600;color:#1A1A1A;">${formatBRL(c.mensalidade)}</td>
            </tr>
            <tr>
              <td style="padding:3px 12px 3px 0;color:#666666;">Grau do reajuste relatado:</td>
              <td style="padding:3px 0;text-align:right;font-weight:600;color:#1A1A1A;">${escapeHtml(grauCategoria)}</td>
            </tr>
            <tr>
              <td style="padding:3px 12px 3px 0;color:#666666;">Fator aplicado:</td>
              <td style="padding:3px 0;text-align:right;font-weight:600;color:#1A1A1A;">${formatPercent(c.fator)}</td>
            </tr>
            ${
              docs
                ? `<tr>
              <td style="padding:8px 12px 3px 0;color:#666666;vertical-align:top;">Documentação:</td>
              <td style="padding:8px 0 3px;color:#1A1A1A;font-size:12px;line-height:1.6;">${escapeHtml(docs)}</td>
            </tr>`
                : ""
            }
          </table>

          <div style="margin-top:16px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#1E40AF;font-weight:700;">▼ Diferença estimada</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;margin-top:4px;">
            <tr>
              <td style="padding:3px 12px 3px 18px;color:#666666;">Mensal:</td>
              <td style="padding:3px 0;text-align:right;color:#1A1A1A;font-weight:700;">${formatBRL(c.diferencaMensal)}</td>
            </tr>
            <tr>
              <td style="padding:3px 12px 3px 18px;color:#666666;">Anual:</td>
              <td style="padding:3px 0;text-align:right;color:#1E40AF;font-weight:700;">${formatBRL(c.diferencaAnual)}</td>
            </tr>
          </table>

          <div style="margin-top:16px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#8A2A2B;font-weight:700;">▼ Potencial total (10 anos)</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;margin-top:4px;">
            <tr>
              <td style="padding:3px 12px 3px 18px;color:#666666;">Restituição 5 anos (Súmula 412/STJ):</td>
              <td style="padding:3px 0;text-align:right;color:#1A1A1A;">${formatBRL(c.restituicao5Anos)}</td>
            </tr>
            <tr>
              <td style="padding:3px 12px 3px 18px;color:#666666;">Economia 5 anos futuros:</td>
              <td style="padding:3px 0;text-align:right;color:#1A1A1A;">${formatBRL(c.economia5AnosFuturos)}</td>
            </tr>
          </table>

          <div style="margin-top:16px;border-top:2px solid #8A2A2B;padding-top:12px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
              <tr>
                <td style="padding:0;color:#1A1A1A;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Total potencial:</td>
                <td style="padding:0;text-align:right;color:#8A2A2B;font-weight:700;font-size:16px;">${formatBRL(c.totalPotencial)}</td>
              </tr>
            </table>
          </div>
        </td>
      </tr>
    </table>`;
}

// ----------------------------------------------------------------------------
// Respostas da calculadora — adaptadas ao modo
// ----------------------------------------------------------------------------

function montarRespostas(p: Payload): Array<{ label: string; valor: string }> {
  const r = p.diagnostico.respostasOriginais;
  const isColetivo = p.calculo.modo === "coletivo";

  const linhas: Array<{ label: string; valor: string }> = [
    {
      label: "Perfil",
      valor: lookupLabel(r.perfil, LABEL_PERFIL as Record<string, string>),
    },
  ];

  if (isColetivo) {
    linhas.push({
      label: "Número de vidas",
      valor: lookupLabel(r.vidas, LABEL_VIDAS as Record<string, string>),
    });
  } else {
    linhas.push({
      label: "Idade do beneficiário",
      valor: lookupLabel(r.idade, LABEL_IDADE as Record<string, string>),
    });
  }

  linhas.push({
    label: "Mensalidade",
    valor: lookupLabel(
      r.mensalidade,
      (isColetivo
        ? LABEL_MENSALIDADE_COLETIVA
        : LABEL_MENSALIDADE_INDIVIDUAL) as Record<string, string>
    ),
  });

  linhas.push({
    label: "Grau do reajuste",
    valor: lookupLabel(
      r.grauReajuste,
      LABEL_GRAU_REAJUSTE as Record<string, string>
    ),
  });

  if (isColetivo) {
    linhas.push({
      label: "Composição etária",
      valor: lookupLabel(
        r.composicaoEtaria,
        LABEL_COMPOSICAO_ETARIA as Record<string, string>
      ),
    });
  } else {
    linhas.push({
      label: "Tempo de plano",
      valor: lookupLabel(
        r.tempoPlano,
        LABEL_TEMPO_PLANO as Record<string, string>
      ),
    });
  }

  linhas.push({
    label: "Documentação",
    valor: r.documentos.length
      ? r.documentos
          .map(
            (d) =>
              (LABEL_DOCUMENTOS as Record<string, string>)[d] || d
          )
          .join(" · ")
      : "—",
  });

  linhas.push({
    label: "Situação atual",
    valor: lookupLabel(
      r.situacaoColetiva,
      LABEL_SITUACAO_COLETIVA as Record<string, string>
    ),
  });

  return linhas;
}

// ----------------------------------------------------------------------------
// Contato
// ----------------------------------------------------------------------------

function montarContato(
  p: Payload,
  linkWa: string
): Array<{ label: string; valorHtml: string }> {
  const linhasContato: Array<{ label: string; valorHtml: string }> = [
    { label: "Nome", valorHtml: `<strong>${escapeHtml(p.nome)}</strong>` },
    {
      label: "Email",
      valorHtml: `<a href="mailto:${escapeHtml(
        p.email
      )}" style="color:#8A2A2B;text-decoration:underline;">${escapeHtml(
        p.email
      )}</a>`,
    },
    {
      label: "WhatsApp",
      valorHtml: `<a href="${linkWa}" style="color:#8A2A2B;text-decoration:underline;">${escapeHtml(
        p.whatsapp
      )}</a>`,
    },
  ];
  if (p.crmOuEspecialidade) {
    linhasContato.push({
      label: "Empresa / observações",
      valorHtml: escapeHtml(p.crmOuEspecialidade),
    });
  }
  return linhasContato;
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

function lookupLabel(
  valor: string | null,
  map: Record<string, string>
): string {
  if (!valor) return "—";
  return map[valor] ?? valor;
}

function corPorTipo(tipo: "critico" | "atencao" | "positivo"): string {
  return tipo === "critico"
    ? "#8A2A2B"
    : tipo === "atencao"
      ? "#d97706"
      : "#16a34a";
}

function labelTipoSinalizacao(
  tipo: "critico" | "atencao" | "positivo"
): string {
  return tipo === "critico"
    ? "Crítico"
    : tipo === "atencao"
      ? "Atenção"
      : "Positivo";
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
