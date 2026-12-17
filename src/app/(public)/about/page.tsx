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
    <div className="container max-w-3xl mx-auto py-12 md:py-20">
      <header className="text-center mb-12">
        <h1 className="font-headline text-4xl md:text-5xl font-bold tracking-tighter">
          About the Author
        </h1>
        <h2 className="font-headline text-2xl text-muted-foreground mt-4">
          {authorName}
        </h2>
      </header>

      {content ? (
        <PostContent content={content} />
      ) : (
        <p className="text-center text-muted-foreground">
          More about the author is coming soon.
        </p>
      )}
    </div>
  );
}
