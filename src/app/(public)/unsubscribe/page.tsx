"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getFunctions, httpsCallable } from "firebase/functions";
import { Loader2 } from "lucide-react";
import { app } from "@/lib/firebase";

type State = "working" | "done" | "error";

function Unsubscribe() {
  const id = useSearchParams().get("id");
  const [state, setState] = useState<State>(id ? "working" : "error");

  useEffect(() => {
    if (!id) return;
    const unsubscribe = httpsCallable(getFunctions(app), "unsubscribe");
    unsubscribe({ id })
      .then(() => setState("done"))
      .catch((error) => {
        console.error(error);
        setState("error");
      });
  }, [id]);

  return (
    <div className="container max-w-xl mx-auto py-20 text-center">
      {state === "working" && (
        <Loader2 className="mx-auto h-8 w-8 animate-spin" />
      )}
      {state === "done" && (
        <>
          <h1 className="font-headline text-3xl font-bold mb-4">
            You&apos;re unsubscribed
          </h1>
          <p className="text-muted-foreground">
            You won&apos;t get any more emails about new posts.
          </p>
        </>
      )}
      {state === "error" && (
        <>
          <h1 className="font-headline text-3xl font-bold mb-4">
            Something went wrong
          </h1>
          <p className="text-muted-foreground">
            This unsubscribe link didn&apos;t work. Please try again later.
          </p>
        </>
      )}
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense>
      <Unsubscribe />
    </Suspense>
  );
}
