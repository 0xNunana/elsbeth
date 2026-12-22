// Public base URL, used for absolute links in the sitemap, RSS feed and
// metadata. Set NEXT_PUBLIC_SITE_URL in production.
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");

export const siteName = "Elsbeth's Quill";

// The subscribe form only shows once the email Cloud Functions are deployed
// (see README, "New-post emails"); until then it would promise emails that
// never arrive. Set NEXT_PUBLIC_SUBSCRIPTIONS_ENABLED=true to turn it on.
// Shown on the privacy policy as the address for data requests.
export const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";

export const subscriptionsEnabled =
  process.env.NEXT_PUBLIC_SUBSCRIPTIONS_ENABLED === "true";
export const authorName = "Elsbeth Dawson";
export const siteDescription = `The creative space of ${authorName}, a writer of poems, stories, and thoughts.`;

// Pages that set their own `alternates` (for a canonical URL) replace the
// root's, so they spread this in to keep the RSS link.
export const feedAlternates = {
  types: { "application/rss+xml": [{ url: "/feed.xml", title: siteName }] },
};

if (
  process.env.NODE_ENV === "production" &&
  !process.env.NEXT_PUBLIC_SITE_URL &&
  !process.env.VERCEL_PROJECT_PRODUCTION_URL
) {
  console.warn(
    `NEXT_PUBLIC_SITE_URL is not set: the sitemap, RSS feed and share links will point at ${siteUrl}.`
  );
}
