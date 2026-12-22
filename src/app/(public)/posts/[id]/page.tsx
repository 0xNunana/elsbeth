import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Voting } from "@/components/voting";
import { PostContent } from "@/components/post-content";
import { ShareButton } from "@/components/share-button";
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
  const [post, posts] = await Promise.all([getPost(id), getPosts()]);

  if (!post) {
    notFound();
  }

  const shareText = `${post.title}, a ${post.type} by ${authorName}`;

  // The next-older piece, then the newest other one, so every post links on.
  const index = posts.findIndex((p) => p.id === post.id);
  const others = posts.filter((p) => p.id !== post.id);
  const next = posts[index + 1] ?? others[0];
  const also = others.find((p) => p.id !== next?.id);
  const moreLinks = [
    next && { label: "Next", post: next },
    also && { label: "Also read", post: also },
  ].filter((link) => !!link);

  return (
    <div className="container max-w-[1200px]">
      <article className="mx-auto max-w-[680px] pt-16 md:pt-28">
        <header className="mb-16 flex flex-col gap-5 md:mb-[88px]">
          <Link
            href="/"
            className="self-start font-ui text-xs uppercase tracking-[0.2em] text-highlight hover:underline"
          >
            {post.type}
          </Link>
          <h1 className="font-display text-6xl leading-[0.95] tracking-[-0.02em] md:text-[120px]">
            {post.title}
          </h1>
          <p className="text-xl italic leading-relaxed text-muted-foreground">
            {post.excerpt}
          </p>
          <ShareButton
            path={`/posts/${post.id}`}
            title={post.title}
            text={shareText}
            className="mt-2"
          />
        </header>

        {post.cover && (
          <figure className="-mt-4 mb-16 md:mb-20">
            <Image
              src={post.cover.url}
              alt={post.cover.alt}
              width={post.cover.width}
              height={post.cover.height}
              sizes="(min-width: 768px) 680px, 100vw"
              preload
              className="w-full rounded border"
            />
          </figure>
        )}

        <PostContent content={post.content} />

        <p
          aria-hidden
          className="mt-10 font-display text-5xl tracking-[0.3em] text-highlight"
        >
          · · ·
        </p>

        <footer className="mt-14 flex flex-col gap-6">
          <Voting
            postId={post.id}
            initialLikes={post.likes}
            initialDislikes={post.dislikes}
          />
          <div className="flex flex-wrap items-center justify-between gap-5 rounded border bg-card p-8 md:p-10">
            <p className="font-display text-3xl">Know someone who&apos;d love this?</p>
            <ShareButton path={`/posts/${post.id}`} title={post.title} text={shareText} />
          </div>
        </footer>
      </article>

      {moreLinks.length > 0 && (
        <nav
          aria-label="More writing"
          className="mt-24 grid grid-cols-1 gap-6 md:mt-32 md:grid-cols-2"
        >
          {moreLinks.map(({ label, post: other }) => (
            <Link
              key={other.id}
              href={`/posts/${other.id}`}
              className="group flex flex-col gap-3 rounded border bg-card p-8 transition-colors hover:border-highlight/60 md:p-10"
            >
              <span className="font-ui text-xs uppercase tracking-[0.18em] text-muted-foreground">
                {label} · {other.type}
              </span>
              <span className="font-display text-4xl leading-[1.05] transition-colors group-hover:text-highlight md:text-[44px]">
                {other.title}
              </span>
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.map((post) => ({
    id: post.id,
  }));
}
