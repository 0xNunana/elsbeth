"use client";

import { useState } from "react";
import { PostCard } from "@/components/post-card";
import { cn } from "@/lib/utils";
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
    <section aria-labelledby="more-heading" className="pt-24 md:pt-32">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-6">
        <h2 id="more-heading" className="font-display text-5xl">
          More writing
        </h2>
        <div
          className="flex flex-wrap gap-2.5 font-ui"
          role="group"
          aria-label="Filter by type"
        >
          {filters.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                "h-11 rounded-full border px-5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                filter === value
                  ? "border-foreground bg-foreground text-background"
                  : "border-input text-foreground hover:border-highlight hover:text-highlight"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="text-muted-foreground">Nothing here yet. Check back soon.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {visible.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </section>
  );
}
