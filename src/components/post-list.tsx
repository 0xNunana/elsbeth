"use client";

import { useState } from "react";
import { PostCard } from "@/components/post-card";
import { Button } from "@/components/ui/button";
import type { Post } from "@/types";

const filters = [
  { value: "all", label: "All" },
  { value: "poem", label: "Poems" },
  { value: "story", label: "Stories" },
  { value: "blog", label: "Blog" },
] as const;

type Filter = (typeof filters)[number]["value"];

export function PostList({ posts }: { posts: Post[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const visible =
    filter === "all" ? posts : posts.filter((post) => post.type === filter);

  return (
    <>
      <div
        className="mb-8 flex flex-wrap justify-center gap-2"
        role="group"
        aria-label="Filter by type"
      >
        {filters.map(({ value, label }) => (
          <Button
            key={value}
            size="sm"
            variant={filter === value ? "default" : "outline"}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
          </Button>
        ))}
      </div>

      {visible.length === 0 && (
        <p className="text-center text-muted-foreground">
          Nothing here yet. Check back soon.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {visible.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    </>
  );
}
