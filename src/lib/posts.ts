import { cache } from "react";
import { db } from "@/lib/firebase";
import type { Post } from "@/types";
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
  Timestamp,
  type DocumentSnapshot,
} from "firebase/firestore";

const postsCollection = collection(db, "posts");

type PostInput = Pick<Post, "title" | "content" | "excerpt" | "type">;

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

// Applies relative changes atomically so concurrent voters don't overwrite each other.
export async function applyVote(
  id: string,
  likesDelta: number,
  dislikesDelta: number
): Promise<void> {
  const changes: Record<string, ReturnType<typeof increment>> = {};
  if (likesDelta) changes.likes = increment(likesDelta);
  if (dislikesDelta) changes.dislikes = increment(dislikesDelta);
  if (Object.keys(changes).length === 0) return;
  await updateDoc(doc(postsCollection, id), changes);
}
