import type { Metadata } from "next";
import { PostList } from "@/components/post-list";
import { getPosts } from "@/lib/posts";
import { feedAlternates, authorName } from "@/lib/site";

// Re-render at most once a minute so new posts and vote counts show up without a redeploy.
export const revalidate = 60;

export const metadata: Metadata = {
  alternates: { ...feedAlternates, canonical: "/" },
};

export default async function HomePage() {
  const posts = await getPosts();

  return (
    <div className="container py-8 md:py-12">
      <section className="text-center mb-12 animate-in fade-in slide-in-from-top-4 duration-500">
        <h1 className="font-headline text-4xl md:text-6xl font-bold tracking-tighter mb-4">
          Elsbeth&apos;s Quill
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
          A tranquil corner of the internet for poems, stories, and reflections
          by {authorName}.
        </p>
      </section>

      <PostList posts={posts} />
    </div>
  );
}
