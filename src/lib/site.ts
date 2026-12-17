// Public base URL, used for absolute links in the sitemap, RSS feed and
// metadata. Set NEXT_PUBLIC_SITE_URL in production.
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");

export const siteName = "Elsbeth's Quill";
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
