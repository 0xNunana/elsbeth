import type { MetadataRoute } from "next";
import { siteDescription, siteName } from "@/lib/site";

// Lets readers add the site to a phone's home screen with the proper icon.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteName,
    short_name: "Quill",
    description: siteDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#111315",
    theme_color: "#111315",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
