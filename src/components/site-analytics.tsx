"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

// Pages that are private, or whose links carry a private token (the
// subscriber id in confirm/unsubscribe emails), are never counted.
const PRIVATE_PATHS = /^\/(admin|login|unsubscribe|subscribe)(\/|$)/;

function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url);
  if (PRIVATE_PATHS.test(url.pathname)) return null;
  // No page on the site needs its query string counted, and some carry ids.
  url.search = "";
  url.hash = "";
  return { ...event, url: url.toString() };
}

// Vercel Web Analytics: page views only, no cookies. Enable it under the
// project's Analytics tab in Vercel; until then the script just stays idle.
export function SiteAnalytics() {
  return <Analytics beforeSend={beforeSend} />;
}
