"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ThumbsDown, ThumbsUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { applyVote } from "@/lib/posts";
import { toast } from "sonner";

type Vote = "like" | "dislike";

const storageKey = (postId: string) => `vote:${postId}`;

type VotingProps = {
  postId: string;
  initialLikes: number;
  initialDislikes: number;
};

export function Voting({ postId, initialLikes, initialDislikes }: VotingProps) {
  const [likes, setLikes] = useState(initialLikes);
  const [dislikes, setDislikes] = useState(initialDislikes);
  const [voted, setVoted] = useState<Vote | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey(postId));
      if (stored === "like" || stored === "dislike") setVoted(stored);
    } catch {
      // Storage unavailable (e.g. private mode); fall back to no remembered vote.
    }
  }, [postId]);

  const rememberVote = (vote: Vote | null) => {
    try {
      if (vote) localStorage.setItem(storageKey(postId), vote);
      else localStorage.removeItem(storageKey(postId));
    } catch {}
  };

  const handleVote = async (type: Vote) => {
    // Clicking the active vote removes it; otherwise switch to the new one.
    const nextVote = voted === type ? null : type;
    const likesDelta = (nextVote === "like" ? 1 : 0) - (voted === "like" ? 1 : 0);
    const dislikesDelta =
      (nextVote === "dislike" ? 1 : 0) - (voted === "dislike" ? 1 : 0);

    setVoted(nextVote);
    setLikes(likes + likesDelta);
    setDislikes(dislikes + dislikesDelta);

    try {
      await applyVote(postId, likesDelta, dislikesDelta);
      rememberVote(nextVote);
      toast.success("Thank you for your feedback!");
    } catch (e) {
      console.error("Failed to update votes", e);
      // revert state
      setLikes(likes);
      setDislikes(dislikes);
      setVoted(voted);
      toast.error("Could not save vote. Please try again.");
    }
  };

  return (
    <div className="flex items-center gap-4">
      <p className="text-sm font-medium text-muted-foreground">
        Did you enjoy this piece?
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleVote("like")}
          className={cn(
            voted === "like" ? "bg-accent text-accent-foreground" : ""
          )}
          aria-pressed={voted === "like"}
        >
          <ThumbsUp className="h-4 w-4 mr-2" />
          {likes}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleVote("dislike")}
          className={cn(
            voted === "dislike" ? "bg-accent text-accent-foreground" : ""
          )}
          aria-pressed={voted === "dislike"}
        >
          <ThumbsDown className="h-4 w-4 mr-2" />
          {dislikes}
        </Button>
      </div>
    </div>
  );
}
