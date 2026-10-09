"use server";

import { revalidatePath } from "next/cache";

// Called after an admin writes to Firestore so the public pages rebuild on the
// next request instead of waiting out their revalidate window. Firestore rules
// guard the data itself; this only refreshes cached HTML.
export async function revalidatePost(postId: string) {
  revalidatePath("/");
  revalidatePath(`/posts/${postId}`);
}

export async function revalidateAbout() {
  revalidatePath("/about");
}
