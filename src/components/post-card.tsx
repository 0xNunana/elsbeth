import Link from "next/link";
import Image from "next/image";
import { Heart, HeartCrack } from "lucide-react";
import type { Post } from "@/types";

type PostCardProps = {
  post: Post;
};

export function PostCard({ post }: PostCardProps) {
  return (
    <Link
      href={`/posts/${post.id}`}
      className="group flex min-h-[280px] flex-col overflow-hidden rounded border bg-card transition-colors hover:border-highlight/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {post.cover && (
        <Image
          src={post.cover.url}
          alt={post.cover.alt}
          width={post.cover.width}
          height={post.cover.height}
          sizes="(min-width: 768px) 560px, 100vw"
          className="aspect-[16/9] w-full border-b object-cover"
        />
      )}
      <div className="flex flex-grow flex-col gap-[18px] p-8 md:p-10">
        <span className="font-ui text-xs uppercase tracking-[0.18em] text-highlight">
          {post.type}
        </span>
        <h3 className="font-display text-4xl leading-[1.05] transition-colors group-hover:text-highlight md:text-[46px]">
          {post.title}
        </h3>
        <p className="flex-grow text-[19px] italic leading-relaxed text-muted-foreground">
          {post.excerpt}
        </p>
        <span className="flex items-center gap-5 font-ui text-[13px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Heart className="h-4 w-4" aria-hidden />
            {post.likes}
            <span className="sr-only"> likes</span>
          </span>
          <span className="flex items-center gap-1.5">
            <HeartCrack className="h-4 w-4" aria-hidden />
            {post.dislikes}
            <span className="sr-only"> dislikes</span>
          </span>
        </span>
      </div>
    </Link>
  );
}
