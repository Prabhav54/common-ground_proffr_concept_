import { ImageResponse } from "next/og";

export const alt = "Common Ground: cold emails to startup founders, with a reason to reply";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social preview: the mark, the headline and the cream-and-orange palette. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#f6f5f0", color: "#1a1a17" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="64" height="64" viewBox="0 0 22 22">
            <rect width="22" height="22" rx="5" fill="#ff6600" />
            <circle cx="8.6" cy="11" r="4.6" fill="none" stroke="#fff" strokeWidth="1.6" />
            <circle cx="13.4" cy="11" r="4.6" fill="none" stroke="#fff" strokeWidth="1.6" />
          </svg>
          <span style={{ fontSize: 40, letterSpacing: -1 }}>Common Ground</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: 76, lineHeight: 1.05, letterSpacing: -2, maxWidth: 980 }}>
            <span>Cold emails to startup founders,</span>
            <span style={{ color: "#ff6600" }}>with a reason to reply.</span>
          </div>
          <div style={{ fontSize: 28, color: "#66655e" }}>Founders of recently funded Indian startups, ranked by what you share with them.</div>
        </div>
      </div>
    ),
    size,
  );
}
