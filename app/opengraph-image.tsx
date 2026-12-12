import { ImageResponse } from "next/og";
import { markDataUri } from "@/lib/brand-mark";

export const alt = "Mizar Credit · Terrenos con financiamiento y propiedades en todo México";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "80px 88px",
          color: "#ffffff",
          background: "radial-gradient(circle at 80% 10%, #5560cc 0%, #2a3a9c 38%, #011f5b 78%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <img src={markDataUri("#ffffff")} width={92} height={92} alt="" />
          <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
            <span style={{ fontSize: 64, fontWeight: 700, letterSpacing: "-0.02em" }}>mizar</span>
            <span style={{ fontSize: 34, color: "#dc7437", fontWeight: 600 }}>Credit</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.08, maxWidth: 920 }}>
            Tu terreno desde 10% de enganche
          </div>
          <div style={{ marginTop: 22, fontSize: 32, color: "rgba(255,255,255,0.8)" }}>
            Hasta 120 meses sin intereses · Propiedades en todo México
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
