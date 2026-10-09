"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { PostForm } from "@/components/admin/post-form";
import { getDraft, getPost } from "@/lib/posts";
import type { Post } from "@/types";

type Loaded =
  | { state: "loading" }
  | { state: "missing" }
  | { state: "ready"; post: Post; status: "draft" | "published" };

// Loaded in the browser because drafts are only readable with the admin's
// credentials, which the server doesn't have.
export default function EditPostPage() {
  const { id } = useParams<{ id: string }>();
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const post = await getPost(id);
      const draft = post ? null : await getDraft(id);
      if (cancelled) return;
      if (post) setLoaded({ state: "ready", post, status: "published" });
      else if (draft) setLoaded({ state: "ready", post: draft, status: "draft" });
      else setLoaded({ state: "missing" });
    })().catch((error) => {
      console.error(error);
      if (!cancelled) setLoaded({ state: "missing" });
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loaded.state === "loading") {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (loaded.state === "missing") {
    return <p className="text-muted-foreground">This post no longer exists.</p>;
  }

  return <PostForm post={loaded.post} status={loaded.status} />;
}
