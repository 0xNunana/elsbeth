import { PostContent } from "@/components/post-content";
import { getPageContent } from "@/lib/pages";

export const revalidate = 60;

export const metadata = {
  title: "About | Elsbeth's Quill",
  description: "About Dagna Corona Holdbrook, the writer behind Elsbeth's Quill.",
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
          Dagna Corona Holdbrook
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
