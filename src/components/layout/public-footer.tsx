import Link from "next/link";
import { EmailSignupForm } from "@/components/email-signup-form";
import { subscriptionsEnabled } from "@/lib/site";

export function PublicFooter() {
  return (
    <footer className={subscriptionsEnabled ? "w-full" : "mt-24 w-full md:mt-32"}>
      {subscriptionsEnabled && (
        <section
          id="subscribe"
          aria-labelledby="subscribe-heading"
          className="container flex max-w-[1200px] scroll-mt-24 flex-col items-center gap-5 py-24 text-center md:py-32"
        >
          <h2
            id="subscribe-heading"
            className="font-display text-5xl leading-none md:text-[64px]"
          >
            Let the next one{" "}
            <span className="italic text-highlight">find you.</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            One quiet email whenever something new is published.
          </p>
          <div className="mt-3 flex w-full justify-center">
            <EmailSignupForm />
          </div>
        </section>
      )}
      <div className="container max-w-[1200px]">
        <div className="flex flex-wrap justify-between gap-4 border-t pb-12 pt-7 font-ui text-[13px] text-muted-foreground">
          <span>&copy; {new Date().getFullYear()} Elsbeth&apos;s Quill</span>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-highlight">
              Privacy
            </Link>
            <a href="/feed.xml" className="hover:text-highlight">
              RSS feed
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
