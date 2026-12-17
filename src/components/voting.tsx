"use client";

import { useEffect, useState } from "react";
import { FirebaseError } from "firebase/app";
import { Button } from "@/components/ui/button";
import { Heart, HeartCrack } from "lucide-react";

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
    <div className="flex flex-wrap items-center justify-between gap-5 rounded border bg-card p-8 md:p-10">
      <div className="flex flex-col gap-1">
        <p className="font-display text-3xl">Did this one stay with you?</p>
        <p className="font-ui text-[13px] text-muted-foreground">One vote per reader.</p>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Button
          size="lg"
          variant={voted === "like" ? "default" : "outline"}
          onClick={() => handleVote("like")}
          disabled={busy}
          className={cn(voted !== "like" && "border-primary/70")}
          aria-pressed={voted === "like"}
          aria-label={`Loved it (${likes})`}
          title="Loved it"
        >
          <Heart className={cn(voted === "like" && "fill-current")} aria-hidden />
          {likes}
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => handleVote("dislike")}
          disabled={busy}
          className={cn(
            voted === "dislike" &&
              "border-foreground bg-foreground text-background hover:bg-foreground/90 hover:text-background"
          )}
          aria-pressed={voted === "dislike"}
          aria-label={`Not for me (${dislikes})`}
          title="Not for me"
        >
          <HeartCrack aria-hidden />
          {dislikes}
        </Button>
      </div>
    </div>
  );
}
