import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { PostList } from "@/components/post-list";
import { Button } from "@/components/ui/button";
import { getPosts } from "@/lib/posts";
import { previewLines } from "@/lib/excerpt";
import { feedAlternates, authorName } from "@/lib/site";

// Re-render at most once a minute so new posts and vote counts show up without a redeploy.
export const revalidate = 60;

export const metadata: Metadata = {
  alternates: { ...feedAlternates, canonical: "/" },
};

const typeLabel = { poem: "Poem", story: "Story", blog: "Blog" } as const;
const readLabel = { poem: "Read the poem", story: "Read the story", blog: "Read the post" } as const;

export default async function HomePage() {
  const [latest, ...rest] = await getPosts();
  // Poems preview a few lines; prose previews the opening paragraph instead.
  const preview = latest
    ? latest.type === "poem"
      ? previewLines(latest.content, 4).join("\n")
      : previewLines(latest.content, 1)[0]
    : "";

  return (
    <div className="container max-w-[1200px]">
      <section className="flex flex-col gap-7 pb-20 pt-16 md:pb-28 md:pt-24">
        <p className="font-ui text-[13px] uppercase tracking-[0.2em] text-muted-foreground">
          Poems, stories &amp; reflections by {authorName}
        </p>
        <h1 className="max-w-[1000px] font-display text-6xl leading-[0.95] tracking-[-0.02em] sm:text-7xl lg:text-[112px]">
          Words for the{" "}
          <span className="italic text-highlight">quiet hours.</span>
        </h1>
      </section>

      {latest ? (
        <section
          aria-labelledby="latest-heading"
          className="flex flex-wrap gap-10 rounded border bg-card p-8 md:gap-16 md:p-[72px]"
        >
          <div className="flex min-w-0 flex-[1_1_300px] flex-col justify-between gap-8">
            <div className="flex flex-col gap-[18px]">
              <span className="font-ui text-xs uppercase tracking-[0.18em] text-highlight">
                Latest · {typeLabel[latest.type]}
              </span>
              <h2
                id="latest-heading"
                className="font-display text-5xl leading-none md:text-7xl"
              >
                {latest.title}
              </h2>
              <p className="text-[19px] italic leading-relaxed text-muted-foreground">
                {latest.excerpt}
              </p>
            </div>
            <Button asChild size="lg" className="self-start">
              <Link href={`/posts/${latest.id}`}>
                {readLabel[latest.type]}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
          {latest.cover ? (
            <div className="min-w-0 flex-[1_1_420px] self-center">
              <Image
                src={latest.cover.url}
                alt={latest.cover.alt}
                width={latest.cover.width}
                height={latest.cover.height}
                sizes="(min-width: 1024px) 520px, 100vw"
                preload
                className="aspect-[4/3] w-full rounded border object-cover"
              />
            </div>
          ) : preview && (
            <blockquote className="min-w-0 flex-[1_1_420px] self-center whitespace-pre-line border-l pl-6 font-display text-[28px] italic leading-snug md:pl-10 md:text-[34px]">
              {preview}
            </blockquote>
          )}
        </section>
      ) : (
        <p className="pb-16 text-center text-lg text-muted-foreground">
          The first piece is on its way.
        </p>
      )}

      {rest.length > 0 && <PostList posts={rest} />}
    </div>
  );
}
