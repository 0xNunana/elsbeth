import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { siteName } from "@/lib/site";

// The rose version of the mark: burgundy would vanish on these dark cards.
const markSrc = readFile(join(process.cwd(), "public/brand/logo-mark-dark.svg"))
  .then((svg) => `data:image/svg+xml;base64,${svg.toString("base64")}`)
  .catch(() => null);

const brandRow = (src: string | null, fontSize: number, markHeight: number) => (
  <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize, color: "#E3B25B" }}>
    {src && (
      // eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by ImageResponse
      <img src={src} alt="" height={markHeight} width={Math.round(markHeight * 0.648)} />
    )}
    {siteName}
  </div>
);

export const ogSize = { width: 1200, height: 630 };

// Shared look for social share images: site name, a label and a big title.
export async function ogCard({ label, title }: { label: string; title: string }) {
  const mark = await markSrc;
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
          background: "#111315",
          color: "#EDE8DF",
          fontFamily: "serif",
        }}
      >
        {brandRow(mark, 34, 72)}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              textTransform: "uppercase",
              letterSpacing: 4,
              color: "#E3B25B",
            }}
          >
            {label}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: title.length > 40 ? 64 : 84,
              fontWeight: 400,
              lineHeight: 1.1,
            }}
          >
            {title}
          </div>
        </div>
        <div style={{ display: "flex", height: 8, width: 160, background: "#E3B25B" }} />
      </div>
    ),
    ogSize
  );
}

// Share image for a post with a cover: the photo full-bleed, with the label
// and title on a solid band so they stay readable on any photo. Falls back to
// the plain card if the photo can't be fetched.
export async function ogPhotoCard({
  label,
  title,
  imageUrl,
}: {
  label: string;
  title: string;
  imageUrl: string;
}) {
  let src: string;
  try {
    const res = await fetch(imageUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get("content-type") ?? "image/jpeg";
    src = `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch (error) {
    console.error("Share image: couldn't load cover", error);
    return ogCard({ label, title });
  }

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by ImageResponse */}
        <img
          src={src}
          alt=""
          width={ogSize.width}
          height={ogSize.height}
          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            padding: "36px 64px 44px",
            background: "rgba(17, 19, 21, 0.88)",
            color: "#EDE8DF",
            fontFamily: "serif",
          }}
        >
          <div style={{ display: "flex", fontSize: 24, textTransform: "uppercase", letterSpacing: 4, color: "#E3B25B" }}>
            {label ? `${label} · ${siteName}` : siteName}
          </div>
          <div style={{ display: "flex", fontSize: title.length > 40 ? 52 : 64, lineHeight: 1.1 }}>{title}</div>
        </div>
      </div>
    ),
    ogSize
  );
}
