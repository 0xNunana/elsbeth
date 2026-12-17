import type { Metadata } from "next";
import { Suspense } from "react";
import { EmailLinkAction } from "@/components/email-link-action";

export const metadata: Metadata = {
  title: "Confirm subscription",
  robots: { index: false },
};

export default function ConfirmSubscriptionPage() {
  return (
    <Suspense>
      <EmailLinkAction
        callable="confirmSubscription"
        ready={{
          title: "Confirm your subscription",
          body: "Get an email whenever a new poem, story or post is published.",
        }}
        action="Confirm subscription"
        done={{
          title: "You're subscribed",
          body: "Thank you! You'll hear from us when something new is published.",
        }}
        error={{
          title: "Something went wrong",
          body: "This confirmation link didn't work or has expired. Please sign up again.",
        }}
      />
    </Suspense>
  );
}
