import { db } from "@/lib/firebase";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";

// Editable site pages (currently just "about"), stored as Markdown.
// A missing or unreadable page renders as empty rather than breaking the site.
export async function getPageContent(slug: string): Promise<string> {
  try {
    const pageDoc = await getDoc(doc(db, "pages", slug));
    return (pageDoc.data()?.content as string | undefined) ?? "";
  } catch (error) {
    console.error(`Failed to load page "${slug}"`, error);
    return "";
  }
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
