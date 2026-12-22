import { ogCard, ogPhotoCard, ogSize } from "@/lib/og-card";
import { getPost } from "@/lib/posts";
import { siteName } from "@/lib/site";

export const alt = siteName;
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getPost(id);
  if (post?.cover) {
    return ogPhotoCard({ label: post.type, title: post.title, imageUrl: post.cover.url });
  }
  return ogCard({
    label: post?.type ?? "",
    title: post?.title ?? siteName,
  });
}
