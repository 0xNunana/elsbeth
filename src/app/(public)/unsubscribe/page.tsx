import type { Metadata } from "next";
import { Suspense } from "react";
import { EmailLinkAction } from "@/components/email-link-action";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false },
};

export default function UnsubscribePage() {
  return (
    <Suspense>
      <EmailLinkAction
        callable="unsubscribe"
        ready={{
          title: "Unsubscribe?",
          body: "You'll stop getting emails about new posts.",
        }}
        action="Unsubscribe"
        done={{
          title: "You're unsubscribed",
          body: "You won't get any more emails about new posts.",
        }}
        error={{
          title: "Something went wrong",
          body: "This unsubscribe link didn't work. Please try again later.",
        }}
      />
    </Suspense>
  );
}
