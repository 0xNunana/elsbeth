"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/verify-admin";

// Called after an admin writes to Firestore so the public pages rebuild on the
// next request instead of waiting out their revalidate window. Firestore rules
// guard the data itself. Server actions are public HTTP endpoints, so each one
// checks the caller's Firebase ID token before purging the cache.
const postIdPattern = /^[A-Za-z0-9]{1,64}$/;

export async function revalidatePost(idToken: string, postId: string) {
  await assertAdmin(idToken);
  if (typeof postId !== "string" || !postIdPattern.test(postId)) {
    throw new Error("Invalid post id");
  }
  revalidatePath("/");
  revalidatePath(`/posts/${postId}`);
}

export async function revalidateAbout(idToken: string) {
  await assertAdmin(idToken);
  revalidatePath("/about");
}
