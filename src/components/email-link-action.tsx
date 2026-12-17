"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { getFunctions, httpsCallable } from "firebase/functions";
import { Loader2 } from "lucide-react";
import { app } from "@/lib/firebase";
import { Button } from "@/components/ui/button";

type State = "ready" | "working" | "done" | "error";

type Copy = { title: string; body: string };

// Landing page for a link in one of our emails (confirm, unsubscribe). It acts
// only when the reader clicks the button: mail security scanners open every
// link in a message, and must not be able to confirm or unsubscribe anyone.
export function EmailLinkAction({
  callable,
  ready,
  action,
  done,
  error,
}: {
  callable: "confirmSubscription" | "unsubscribe";
  ready: Copy;
  action: string;
  done: Copy;
  error: Copy;
}) {
  const id = useSearchParams().get("id");
  const [state, setState] = useState<State>(id ? "ready" : "error");

  const run = async () => {
    setState("working");
    try {
      await httpsCallable(getFunctions(app), callable)({ id });
      setState("done");
    } catch (err) {
      console.error(err);
      setState("error");
    }
  };

  const copy = state === "done" ? done : state === "error" ? error : ready;

  return (
    <div className="container max-w-xl mx-auto py-20 text-center">
      <h1 className="font-headline text-3xl font-bold mb-4">{copy.title}</h1>
      <p className="text-muted-foreground">{copy.body}</p>
      {(state === "ready" || state === "working") && (
        <Button className="mt-8" onClick={run} disabled={state === "working"}>
          {state === "working" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {action}
        </Button>
      )}
    </div>
  );
}
