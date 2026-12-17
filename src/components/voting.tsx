"use client";

import { useEffect, useState } from "react";
import { FirebaseError } from "firebase/app";
import { Button } from "@/components/ui/button";
import { ThumbsDown, ThumbsUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { castVote, getMyVote, type Vote } from "@/lib/posts";
import { ensureVoter, useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

type VotingProps = {
  postId: string;
  initialLikes: number;
  initialDislikes: number;
};

export function Voting({ postId, initialLikes, initialDislikes }: VotingProps) {
  const { user } = useAuth();
  const [likes, setLikes] = useState(initialLikes);
  const [dislikes, setDislikes] = useState(initialDislikes);
  const [voted, setVoted] = useState<Vote | null>(null);
  const [busy, setBusy] = useState(false);

  // Show this visitor's earlier vote, if they have one. Visitors who never
  // voted have no account, so nothing is created just by reading a post.
  const uid = user?.uid;
  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    getMyVote(postId, uid)
      .then((vote) => !cancelled && setVoted(vote))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [postId, uid]);

  const handleVote = async (choice: Vote) => {
    setBusy(true);
    try {
      const voter = await ensureVoter();
      const result = await castVote(postId, voter.uid, choice);
      setVoted(result.vote);
      setLikes((n) => n + result.likesDelta);
      setDislikes((n) => n + result.dislikesDelta);
      if (result.vote) toast.success("Thank you for your feedback!");
    } catch (error) {
      console.error("Failed to update votes", error);
      toast.error(
        error instanceof FirebaseError && error.code === "auth/operation-not-allowed"
          ? "Voting isn't available right now."
          : "Could not save vote. Please try again."
      );
    } finally {
      setBusy(false);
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
          disabled={busy}
          className={cn(voted === "like" && "bg-accent text-accent-foreground")}
          aria-pressed={voted === "like"}
          aria-label={`Like (${likes})`}
        >
          <ThumbsUp className="h-4 w-4 mr-2" aria-hidden />
          {likes}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleVote("dislike")}
          disabled={busy}
          className={cn(voted === "dislike" && "bg-accent text-accent-foreground")}
          aria-pressed={voted === "dislike"}
          aria-label={`Dislike (${dislikes})`}
        >
          <ThumbsDown className="h-4 w-4 mr-2" aria-hidden />
          {dislikes}
        </Button>
      </div>
    </div>
  );
}
