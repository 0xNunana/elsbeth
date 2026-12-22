import type { Metadata } from "next";
import Link from "next/link";
import {
  authorName,
  contactEmail,
  feedAlternates,
  siteName,
  subscriptionsEnabled,
} from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `How ${siteName} handles your information.`,
  alternates: { ...feedAlternates, canonical: "/privacy" },
};

const updated = "22 December 2026";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-display text-3xl md:text-4xl">{title}</h2>
      {children}
    </section>
  );
}

// Plain-language policy, written from what the site's code actually does.
// Keep it in step with the app: new data, new providers or analytics need a line here.
export default function PrivacyPage() {
  return (
    <div className="container max-w-[1200px]">
      <article className="mx-auto flex max-w-[680px] flex-col gap-12 pb-8 pt-16 text-lg leading-relaxed md:pt-28 [&_a]:text-highlight [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">
        <header className="flex flex-col gap-5">
          <p className="font-ui text-xs uppercase tracking-[0.2em] text-highlight">
            Last updated {updated}
          </p>
          <h1 className="font-display text-6xl leading-[0.95] tracking-[-0.02em] md:text-[96px]">
            Privacy policy
          </h1>
          <p className="text-xl italic text-muted-foreground">
            {siteName} is a personal site where {authorName} publishes poems,
            stories and reflections. It collects as little as it can, and never
            sells or shares your information for advertising.
          </p>
        </header>

        <Section title="Reading">
          <p>
            You don&apos;t need an account to read anything here. The site has
            no advertising and sets no tracking cookies.
          </p>
          <p>
            To see which pieces are being read, the site counts visits with{" "}
            <a href="https://vercel.com/docs/analytics/privacy-policy">
              Vercel Web Analytics
            </a>
            . It uses no cookies and doesn&apos;t identify you: it records the
            page you viewed, the site that sent you here, and your country,
            browser and type of device, and those are only ever shown as totals.
            The admin and sign-in pages, and links from our emails, are never
            counted.
          </p>
          <p>
            If you switch between the light and dark theme, your choice is saved
            in your browser&apos;s local storage so the site remembers it. It
            never leaves your device.
          </p>
        </Section>

        <Section title="Liking or disliking a piece">
          <p>
            The first time you vote, the site signs you in anonymously with
            Firebase Authentication (a Google service). That creates a random ID,
            kept in your browser, with no name, email or other personal details
            attached. Your vote is stored against that ID so each reader counts
            once, and so you can change or take back your vote.
          </p>
          <p>
            Only the like and dislike totals are shown publicly. Clearing your
            browser data removes the ID from your device.
          </p>
        </Section>

        {subscriptionsEnabled && (
          <Section title="Email updates">
            <p>If you subscribe, the site stores:</p>
            <ul>
              <li>your email address,</li>
              <li>when you signed up, and</li>
              <li>whether you confirmed your subscription.</li>
            </ul>
            <p>
              It is used only to send a confirmation email and then one email
              whenever something new is published, through the email service{" "}
              <a href="https://resend.com/legal/privacy-policy">Resend</a>.
              Nothing is sent until you confirm. Unconfirmed sign-ups are deleted
              after 7 days. Every email has an unsubscribe link, which deletes
              your address straight away.
            </p>
          </Section>
        )}

        <Section title="Signing in (site administrators only)">
          <p>
            Readers never sign in. The author and site administrators sign in
            with Google or with an email and password, through Firebase
            Authentication. When signing in with Google, Google shares the
            account&apos;s name, email address and profile picture with the
            site. They are used only to check that the person may manage the
            site and to show who is signed in. The admin dashboard also saves
            whether its sidebar is open in a small cookie.
          </p>
        </Section>

        <Section title="Where your information is kept">
          <p>The site relies on these services to run:</p>
          <ul>
            <li>
              <a href="https://vercel.com/legal/privacy-policy">Vercel</a>{" "}
              hosts the website and its images, and counts visits.
            </li>
            <li>
              <a href="https://firebase.google.com/support/privacy">
                Google Firebase
              </a>{" "}
              stores the posts, votes and any subscriber addresses, and handles
              sign-in.
            </li>
            {subscriptionsEnabled && (
              <li>
                <a href="https://resend.com/legal/privacy-policy">Resend</a>{" "}
                sends the emails.
              </li>
            )}
          </ul>
          <p>
            Like most websites, these providers may keep short-lived technical
            logs, such as IP addresses and browser types, to keep their services
            secure and working. The fonts are served from this site, so reading
            a page makes no request to Google Fonts.
          </p>
        </Section>

        <Section title="Your choices">
          <p>
            You can ask for any information the site holds about you to be
            deleted
            {contactEmail ? (
              <>
                {" "}
                by emailing <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
              </>
            ) : (
              "."
            )}{" "}
            Clearing your browser&apos;s data for this site removes the theme
            choice and the anonymous voting ID from your device.
          </p>
        </Section>

        <Section title="Changes">
          <p>
            If this policy changes, the new version will be posted on this page
            with a new date at the top. Questions?{" "}
            {contactEmail ? (
              <a href={`mailto:${contactEmail}`}>Get in touch</a>
            ) : (
              <Link href="/about">Read more about the author</Link>
            )}
            .
          </p>
        </Section>
      </article>
    </div>
  );
}
