import Link from "next/link";
import { Button } from "@/components/ui/button";

export function NotFoundMessage() {
  return (
    <div className="container max-w-xl mx-auto py-20 text-center">
      <p className="text-sm uppercase tracking-widest text-muted-foreground mb-2">
        404
      </p>
      <h1 className="font-headline text-4xl font-bold mb-4">
        This page wandered off
      </h1>
      <p className="text-muted-foreground mb-8">
        The piece you&apos;re looking for may have been moved or taken down.
      </p>
      <Button asChild>
        <Link href="/">Browse all writing</Link>
      </Button>
    </div>
  );
}
