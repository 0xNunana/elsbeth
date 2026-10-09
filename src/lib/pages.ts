import { db } from "@/lib/firebase";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";

// Editable site pages (currently just "about"), stored as Markdown.
export async function getPageContent(slug: string): Promise<string> {
  const pageDoc = await getDoc(doc(db, "pages", slug));
  return (pageDoc.data()?.content as string | undefined) ?? "";
}

export async function savePageContent(
  slug: string,
  content: string
): Promise<void> {
  await setDoc(doc(db, "pages", slug), {
    content,
    updatedAt: serverTimestamp(),
  });
}
