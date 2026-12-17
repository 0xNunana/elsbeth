import { ogCard, ogSize } from "@/lib/og-card";
import { authorName } from "@/lib/site";

export const alt = `About ${authorName}`;
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ label: "About the author", title: authorName });
}
