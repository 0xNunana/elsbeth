import { ImageResponse } from "next/og";
import { siteName } from "@/lib/site";

export const ogSize = { width: 1200, height: 630 };

// Shared look for social share images: site name, a label and a big title.
export function ogCard({ label, title }: { label: string; title: string }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#f2f4f7",
          color: "#2c313a",
          fontFamily: "serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 34, color: "#56698a" }}>
          {siteName}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              textTransform: "uppercase",
              letterSpacing: 4,
              color: "#56698a",
            }}
          >
            {label}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: title.length > 40 ? 64 : 84,
              fontWeight: 700,
              lineHeight: 1.1,
            }}
          >
            {title}
          </div>
        </div>
        <div style={{ display: "flex", height: 8, width: 160, background: "#56698a" }} />
      </div>
    ),
    ogSize
  );
}
