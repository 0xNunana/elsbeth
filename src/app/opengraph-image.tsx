import { ogCard, ogSize } from "@/lib/og-card";
import { authorName, siteName } from "@/lib/site";

export const alt = siteName;
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ label: `Poems, stories & reflections by ${authorName}`, title: siteName });
}
