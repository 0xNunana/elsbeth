import { cache } from "react";
import { db } from "@/lib/firebase";
import type { Cover, Post } from "@/types";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
  increment,
  writeBatch,
  runTransaction,
  Timestamp,
  type DocumentSnapshot,
} from "firebase/firestore";

const postsCollection = collection(db, "posts");
// Unpublished work lives in its own admin-only collection, so public queries
// on posts never need to filter drafts out.
const draftsCollection = collection(db, "drafts");

export type PostInput = Pick<Post, "title" | "content" | "excerpt" | "type" | "cover">;

function coverFromData(value: unknown): Cover | null {
  const c = value as Partial<Cover> | null | undefined;
  if (!c || typeof c.url !== "string") return null;
  return {
    url: c.url,
    pathname: String(c.pathname ?? ""),
    alt: String(c.alt ?? ""),
    width: Number(c.width) || 1200,
    height: Number(c.height) || 800,
  };
}

function postFromDoc(doc: DocumentSnapshot): Post {
  const data = doc.data() ?? {};
  // createdAt is null until a pending serverTimestamp() resolves.
  const createdAt = (data.createdAt as Timestamp | null)?.toDate() ?? new Date();
  return {
    id: doc.id,
    title: data.title,
    content: data.content,
    excerpt: data.excerpt,
    type: data.type,
    createdAt: createdAt.toISOString(),
    likes: data.likes ?? 0,
    dislikes: data.dislikes ?? 0,
    cover: coverFromData(data.cover),
  };
}

export async function getPosts(): Promise<Post[]> {
  const q = query(postsCollection, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(postFromDoc);
}

// Wrapped in cache() so generateMetadata and the page share one read per request.
export const getPost = cache(async (id: string): Promise<Post | null> => {
  const postDoc = await getDoc(doc(postsCollection, id));
  if (!postDoc.exists()) {
    return null;
  }
  return postFromDoc(postDoc);
});

export async function createPost(post: PostInput): Promise<string> {
  const newPost = {
    ...post,
    createdAt: serverTimestamp(),
    likes: 0,
    dislikes: 0,
  };
  const docRef = await addDoc(postsCollection, newPost);
  return docRef.id;
}

export async function updatePost(
  id: string,
  post: Partial<PostInput>
): Promise<void> {
  await updateDoc(doc(postsCollection, id), post);
}

export async function deletePost(id: string): Promise<void> {
  await deleteDoc(doc(postsCollection, id));
}

export type Vote = "like" | "dislike";

const voteDoc = (postId: string, uid: string) =>
  doc(db, "posts", postId, "votes", uid);

export async function getMyVote(postId: string, uid: string): Promise<Vote | null> {
  const snapshot = await getDoc(voteDoc(postId, uid));
  const value = snapshot.get("value");
  return value === "like" || value === "dislike" ? value : null;
}

// Records this visitor's vote and moves the post's counters by exactly the
// difference, in one transaction. firestore.rules rejects any counter change
// that doesn't match the visitor's own vote doc, so each visitor counts once.
// Returns the vote now stored and the counter changes that were applied.
export async function castVote(
  postId: string,
  uid: string,
  choice: Vote
): Promise<{ vote: Vote | null; likesDelta: number; dislikesDelta: number }> {
  return runTransaction(db, async (tx) => {
    const ref = voteDoc(postId, uid);
    const current = (await tx.get(ref)).get("value") as Vote | undefined;
    // Clicking the active vote removes it; otherwise switch to the new one.
    const next = current === choice ? null : choice;
    const likesDelta = Number(next === "like") - Number(current === "like");
    const dislikesDelta = Number(next === "dislike") - Number(current === "dislike");

    if (next) tx.set(ref, { value: next });
    else tx.delete(ref);

    const changes: Record<string, ReturnType<typeof increment>> = {};
    if (likesDelta) changes.likes = increment(likesDelta);
    if (dislikesDelta) changes.dislikes = increment(dislikesDelta);
    if (Object.keys(changes).length) tx.update(doc(postsCollection, postId), changes);

    return { vote: next, likesDelta, dislikesDelta };
  });
}

export async function getDrafts(): Promise<Post[]> {
  const q = query(draftsCollection, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(postFromDoc);
}

export async function getDraft(id: string): Promise<Post | null> {
  const draftDoc = await getDoc(doc(draftsCollection, id));
  return draftDoc.exists() ? postFromDoc(draftDoc) : null;
}

export async function createDraft(draft: PostInput): Promise<string> {
  const docRef = await addDoc(draftsCollection, {
    ...draft,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateDraft(
  id: string,
  draft: Partial<PostInput>
): Promise<void> {
  await updateDoc(doc(draftsCollection, id), draft);
}

export async function deleteDraft(id: string): Promise<void> {
  await deleteDoc(doc(draftsCollection, id));
}

// Moves a draft into posts under the same id, in one atomic write.
export async function publishDraft(id: string, post: PostInput): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(postsCollection, id), {
    ...post,
    createdAt: serverTimestamp(),
    likes: 0,
    dislikes: 0,
  });
  batch.delete(doc(draftsCollection, id));
  await batch.commit();
}
