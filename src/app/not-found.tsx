import type { Metadata } from "next";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { SkipLink } from "@/components/layout/skip-link";
import { NotFoundMessage } from "@/components/not-found-message";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

// Unknown URLs: rendered outside the (public) layout, so it brings its own chrome.
export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <SkipLink />
      <PublicHeader />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <NotFoundMessage />
      </main>
      <PublicFooter />
    </div>
  );
}
