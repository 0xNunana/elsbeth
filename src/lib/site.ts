// Public base URL, used for absolute links in the sitemap, RSS feed and
// metadata. Set NEXT_PUBLIC_SITE_URL in production.
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");

export const siteName = "Elsbeth's Quill";
export const siteDescription =
  "The creative space of Dagna Corona Holdbrook, a writer of poems, stories, and thoughts.";
