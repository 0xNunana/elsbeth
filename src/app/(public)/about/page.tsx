import type { Metadata } from "next";
import { PostContent } from "@/components/post-content";
import { getPageContent } from "@/lib/pages";
import { feedAlternates, authorName, siteName } from "@/lib/site";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "About",
  description: `About ${authorName}, the writer behind ${siteName}.`,
  alternates: { ...feedAlternates, canonical: "/about" },
  openGraph: {
    type: "profile",
    siteName,
    title: `About ${authorName}`,
    description: `About ${authorName}, the writer behind ${siteName}.`,
    url: "/about",
  },
};

export default async function AboutPage() {
  const content = await getPageContent("about");

  return (
    <div className="container max-w-[1200px]">
      <div className="mx-auto max-w-[680px] pb-8 pt-16 md:pt-28">
        <header className="mb-14 flex flex-col gap-5">
          <p className="font-ui text-xs uppercase tracking-[0.2em] text-highlight">
            About the author
          </p>
          <h1 className="font-display text-6xl leading-[0.95] tracking-[-0.02em] md:text-[96px]">
            {authorName}
          </h1>
        </header>

        {content ? (
          <PostContent content={content} />
        ) : (
          <p className="text-xl italic text-muted-foreground">
            More about the author is coming soon.
          </p>
        )}
      </div>
    </div>
  );
}
