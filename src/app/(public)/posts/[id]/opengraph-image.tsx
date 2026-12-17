import { ogCard, ogSize } from "@/lib/og-card";
import { getPost } from "@/lib/posts";
import { siteName } from "@/lib/site";

export const alt = siteName;
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getPost(id);
  return ogCard({
    label: post?.type ?? "",
    title: post?.title ?? siteName,
  });
}
