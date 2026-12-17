import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Voting } from "@/components/voting";
import { PostContent } from "@/components/post-content";
import { Separator } from "@/components/ui/separator";
import { getPost, getPosts } from "@/lib/posts";
import { feedAlternates, authorName, siteName } from "@/lib/site";

type PostPageProps = {
  params: Promise<{ id: string }>;
};

export const revalidate = 60;

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const { id } = await params;
  const post = await getPost(id);
  if (!post) return { title: "Page not found", robots: { index: false } };
  // Excerpts are written for cards and may contain line breaks.
  const description = post.excerpt.replace(/\s+/g, " ").trim();
  return {
    title: post.title,
    description,
    alternates: { ...feedAlternates, canonical: `/posts/${post.id}` },
    openGraph: {
      title: post.title,
      description,
      type: "article",
      siteName,
      url: `/posts/${post.id}`,
      publishedTime: post.createdAt,
      authors: [authorName],
    },
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { id } = await params;
  const post = await getPost(id);

  if (!post) {
    notFound();
  }

  return (
    <article className="container max-w-3xl mx-auto py-8 md:py-16">
      <header className="text-center mb-8">
        <Badge variant="secondary" className="mb-4 capitalize">
          {post.type}
        </Badge>
        <h1 className="font-headline text-4xl md:text-5xl font-bold tracking-tighter mb-2">
          {post.title}
        </h1>
        <p className="text-muted-foreground text-sm">
          Published on{" "}
          {new Date(post.createdAt).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </header>

      <PostContent content={post.content} className="mx-auto" />

      <Separator className="my-12" />

      <footer className="flex flex-col items-center gap-8">
        <Voting
          postId={post.id}
          initialLikes={post.likes}
          initialDislikes={post.dislikes}
        />
      </footer>
    </article>
  );
}

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.map((post) => ({
    id: post.id,
  }));
}
