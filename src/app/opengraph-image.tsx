import { ImageResponse } from "next/og";

export const runtime = "edge";

export const alt =
  "Calculadora de Reajuste por Faixa Etária · Planos Coletivos · Tayah Advogados";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#D8DEE8",
          padding: "80px 100px",
          position: "relative",
          fontFamily: "serif",
        }}
      >
        {/* Acento vermelho vertical à esquerda */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 8,
            height: "100%",
            backgroundColor: "#8A2A2B",
          }}
        />

        {/* Brilho sutil no canto */}
        <div
          style={{
            position: "absolute",
            top: -200,
            right: -200,
            width: 600,
            height: 600,
            borderRadius: 9999,
            backgroundColor: "#8A2A2B",
            opacity: 0.12,
            filter: "blur(60px)",
          }}
        />

        {/* Eyebrow */}
        <div
          style={{
            display: "flex",
            color: "#8A2A2B",
            fontSize: 22,
            letterSpacing: 6,
            textTransform: "uppercase",
            fontWeight: 800,
            marginBottom: 48,
            fontFamily: "sans-serif",
          }}
        >
          Tayah Advogados · Direito Empresarial da Saúde
        </div>

        {/* Título principal */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            color: "#1A1A1A",
            fontSize: 72,
            lineHeight: 1.04,
            fontWeight: 700,
            letterSpacing: -2,
          }}
        >
          <div style={{ display: "flex" }}>Reajuste por faixa etária</div>
          <div style={{ display: "flex", marginTop: 8 }}>
            em plano coletivo?
            <span style={{ color: "#8A2A2B", marginLeft: 22 }}>REVEJA.</span>
          </div>
        </div>

        {/* Subtítulo (alinhado ao rodapé) */}
        <div
          style={{
            display: "flex",
            marginTop: "auto",
            color: "rgba(26,26,26,0.78)",
            fontSize: 28,
            lineHeight: 1.35,
            maxWidth: 920,
            fontWeight: 400,
            fontFamily: "sans-serif",
          }}
        >
          <span>
            Tema 1.016/STJ · RN ANS 63/2003 ·{" "}
            <span style={{ color: "#1A1A1A", fontWeight: 700 }}>
              base atuarial obrigatória
            </span>{" "}
            em planos empresariais e por adesão.
          </span>
        </div>

        {/* Brand mark inferior direito */}
        <div
          style={{
            position: "absolute",
            right: 100,
            bottom: 60,
            display: "flex",
            color: "#1A1A1A",
            fontSize: 38,
            fontWeight: 700,
            letterSpacing: 3,
          }}
        >
          TAYAH
          <span style={{ color: "#8A2A2B" }}>.</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
