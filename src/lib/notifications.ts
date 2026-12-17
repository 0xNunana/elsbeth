import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

const notificationsCollection = collection(db, "notifications");

// Signups start unconfirmed. A Cloud Function emails a confirmation link, and
// only confirmed addresses get new-post emails (double opt-in).
export async function createNotification({ email }: { email: string }): Promise<void> {
  await addDoc(notificationsCollection, {
    email: email.trim().toLowerCase(),
    createdAt: serverTimestamp(),
    confirmed: false,
  });
}
